// Baca buku: reads one photographed page of an owner's handwritten daily sales recap with Claude Sonnet 5.5.
// The owner taps "Kirim untuk dibaca" first (nothing is sent before that). The photo goes to Anthropic,
// comes back as rows, and is not stored or logged here. The owner checks every row before it is used.
import Anthropic from "@anthropic-ai/sdk";

const MODEL = "claude-sonnet-5-5";
const MAX_IMAGE = 6_000_000; // base64 characters; the browser downsizes photos to ~1600px first
const TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

// A daily recap, like the Excel template: one row per day (cash, QRIS) plus the expenses.
// "unsure" is how the reader admits doubt; it never guesses silently. The owner settles every unsure cell.
const doubt = {
  line: { type: "integer", description: "1-based position of the written line on the page, top to bottom" },
  unsure: { type: "boolean" },
  unsure_why: { type: "string", description: "Why it is uncertain, short, in the language asked for; empty if sure" },
} as const;
const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["days", "expenses"],
  properties: {
    days: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["line", "date", "cash", "qris", "unsure", "unsure_why"],
        properties: {
          ...doubt,
          date: { type: "string", description: "DD/MM/YYYY" },
          cash: { type: ["integer", "null"], description: "Cash (tunai) sales that day in Rupiah; null if blank or unreadable" },
          qris: { type: ["integer", "null"], description: "QRIS sales that day in Rupiah; null if blank or unreadable" },
        },
      },
    },
    expenses: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["line", "date", "note", "amount", "unsure", "unsure_why"],
        properties: {
          ...doubt,
          date: { type: "string", description: "DD/MM/YYYY" },
          note: { type: "string", description: "What was bought or paid, as written; empty if none" },
          amount: { type: ["integer", "null"], description: "Rupiah; null if unreadable" },
        },
      },
    },
  },
} as const;

const SYSTEM = `You transcribe one photographed page of an Indonesian warung owner's handwritten sales recap. The owner will check every row against the photo, so mark doubt honestly instead of guessing.

The page is a daily recap, not a list of single sales: each day has the cash (tunai) sales and the QRIS sales for that day. Expenses (pengeluaran, belanja, beli, bayar) may be written as a daily amount or listed with what was bought.

A common layout is one row per day with columns like: Date | Keterangan | Pengeluaran | Penjualan Tunai | Penjualan QRIS | Total Penjualan | Total. There, Keterangan says what the day's expense was for and Pengeluaran is its amount; a row with no Pengeluaran has no expense. The photo may be rotated; read it in the direction the writing runs. A table can continue on the next page without its header row.

How to read it:
- days: one entry per day that has sales written. Put the cash figure in cash and the QRIS figure in qris. If a day has only one of them, leave the other null.
- expenses: one entry per expense written, with its date, what it was for (note) and the amount.
- Ignore every total column (Total, Total Penjualan, Jumlah, subtotal, running or cumulative balance, carried forward). Do not use any of them to fill in or correct cash or QRIS, even when they don't add up.
- Dates may be written month first (11/13/26 means 13 November 2026). Work out the order from the sequence of rows (a part above 12 is the day), and always output DD/MM/YYYY with a 4-digit year.
- Amounts are Rupiah. "rb", "k" and "ribu" mean thousands (25rb = 25000, 1,5jt = 1500000); dots separate thousands (150.000 = 150000). Output whole numbers.
- A date written once applies to the lines below it until the next date. Ditto marks (〃 or ") repeat the value above.
- Crossed-out numbers: use the corrected one if clear; if not, set unsure.
- If a digit or a date is unclear, still give your best reading, set unsure: true and say why in unsure_why. If a figure is unreadable, use null.
- Always set unsure when a digit is written over, retraced, smudged, squeezed, or could be read two ways (0/6/8, 1/7, 3/8, 4/9, 5/6). Marking a correct line unsure costs the owner one tap; a wrong figure that isn't marked reaches the bank. When in doubt, mark it.
- Never invent a day or an expense that is not written. Number lines top to bottom in the order written.`;

const PER_IP_DAILY = 40; // pages; ponytail: in-memory per-IP cap, move to Vercel KV if the route gets abused
const hits = new Map<string, { day: string; n: number }>();
const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host")) return fail(403, "forbidden");

  const body = await req.json().catch(() => null) as { image?: string; type?: string; year?: number; lang?: string } | null;
  const lang = body?.lang === "en" ? "English" : "Bahasa Indonesia";
  const image = body?.image ?? "";
  const type = TYPES.find((x) => x === body?.type);
  const year = Number.isInteger(body?.year) ? body!.year! : new Date().getFullYear();
  if (!type || !image || image.length > MAX_IMAGE || !/^[A-Za-z0-9+/=]+$/.test(image)) return fail(400, "invalid");

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const day = new Date().toISOString().slice(0, 10);
  const h = hits.get(ip);
  const n = h?.day === day ? h.n : 0;
  if (n >= PER_IP_DAILY) return fail(429, "limit");
  hits.set(ip, { day, n: n + 1 });

  if (!process.env.ANTHROPIC_API_KEY) return fail(503, "unavailable");
  const client = new Anthropic();
  try {
    const msg = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default", // a safety decline is retried on a fallback model inside the same call
      output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
      system: SYSTEM,
      messages: [{
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: type, data: image } },
          { type: "text", text: `Transcribe this page. If no year is written, assume ${year}. Write unsure_why in ${lang}.` },
        ],
      }],
    });
    if (msg.stop_reason === "refusal") return fail(422, "unreadable");
    const text = msg.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    if (msg.stop_reason === "max_tokens") return fail(422, "too_long");
    const page = JSON.parse(text) as { days: unknown[]; expenses: unknown[] };
    if (!page.days.length && !page.expenses.length) return fail(422, "empty");
    return Response.json({ page, ...(process.env.NODE_ENV !== "production" && { usage: msg.usage }) });
  } catch (e) {
    if (e instanceof Anthropic.BadRequestError) return fail(400, "invalid");
    if (e instanceof Anthropic.RateLimitError) return fail(503, "busy");
    if (e instanceof Anthropic.APIConnectionError) return fail(503, "unavailable");
    if (e instanceof Anthropic.AuthenticationError) return fail(503, "unavailable");
    if (e instanceof Anthropic.APIError) return fail(502, "unavailable");
    if (e instanceof SyntaxError) return fail(502, "unavailable");
    throw e;
  }
}
