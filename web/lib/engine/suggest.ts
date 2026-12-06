// Suggestions on the match page: a ready-made Excel fix where the bank statement settles the number,
// and a hint (never a fix) where it can't. The bank sees what reached the account, not what was sold:
// QRIS payouts and supplier payments are exact, but cash arrives in weekly lumps, so a cash figure
// from the deposit is only an estimate and must come from the owner's own book.
import type { Fix } from "./fix.ts";
import { BOOK_EXPENSES, type LedgerRow, type SheetMapping } from "./read.ts";
import { QRIS_FEE, type Flag, type Reconciliation } from "./reconcile.ts";
import type { T } from "../i18n.ts";

type DistributiveOmit<X, K extends PropertyKey> = X extends unknown ? Omit<X, K> : never;
export type FixInput = DistributiveOmit<Fix, "at">;
export type Suggestion = { fixes: FixInput[]; change: string; why: string };

const rp = (n: number) => "Rp" + Math.round(n).toLocaleString("id-ID");

export function suggestFix(flag: Flag, rows: LedgerRow[], mappings: SheetMapping[], t: T, day: (iso: string) => string = (d) => d): Suggestion | null {
  const b = flag.bank;
  const at = (cell?: string) => rows.find((r) => r.source.sheet === flag.excel[0]?.sheet && r.source.cell === cell);
  const set = (to: number): Suggestion["fixes"] => {
    const s = flag.excel[0];
    return [{ flag: flag.id, sheet: s.sheet!, suggested: true, set: { cell: s.cell!, from: at(s.cell)?.amount ?? null, to } }];
  };
  // A book import's figures live on photo pages ("p1"), not sheets: say "line Q9 on page 1".
  const isBook = mappings.includes(BOOK_EXPENSES);
  const change = (cell: { sheet?: string; cell?: string }, from: string, to: number) => isBook
    ? t(`Ubah baris ${cell.cell} halaman ${cell.sheet!.slice(1)} dari ${from} jadi ${rp(to)}.`, `Change line ${cell.cell} on page ${cell.sheet!.slice(1)} from ${from} to ${rp(to)}.`)
    : t(`Ubah ${cell.sheet} ${cell.cell} dari ${from} jadi ${rp(to)}.`, `Change cell ${cell.cell} on sheet "${cell.sheet}" from ${from} to ${rp(to)}.`);

  if (flag.kind === "duplicate") {
    const [keep, ...extra] = [...new Set(flag.excel.map((s) => Number(s.cell!.replace(/\D/g, ""))))].sort((x, y) => x - y);
    return {
      // bottom row first, so the other row numbers don't move
      fixes: extra.reverse().map((r) => ({ flag: flag.id, sheet: flag.excel[0].sheet!, suggested: true, dropRow: r })),
      change: t(`Hapus baris ${extra.join(", ")}, simpan baris ${keep}.`, `Delete row ${extra.join(", ")} and keep row ${keep}.`),
      why: t("Isi barisnya sama persis. Kalau dihitung sekali, angkanya cocok dengan bank.", "The rows are identical. Counted once, the numbers match the bank."),
    };
  }

  // One QRIS cell per payout: the bank's payout plus the fee is the day's QRIS sales.
  // A payout covering several days can't say which day is wrong, so the owner fixes it by hand.
  if (flag.kind === "qris_mismatch" && b && flag.excel.length === 1) {
    const to = Math.round(b.amount / (1 - QRIS_FEE));
    const cell = flag.excel[0];
    return {
      fixes: set(to),
      change: change(cell, at(cell.cell)?.amount == null ? t("kosong", "blank") : rp(at(cell.cell)!.amount!), to),
      why: t(`Dari mutasi baris ${b.line}: bank mencairkan ${rp(b.amount)}, ditambah potongan QRIS ${(QRIS_FEE * 100).toLocaleString("id-ID")}%. Angka bank tidak bisa salah ketik.`,
        `From statement line ${b.line}: the bank paid out ${rp(b.amount)}, plus the ${(QRIS_FEE * 100).toLocaleString("en")}% QRIS fee. The bank's figure can't be a typo.`),
    };
  }

  if (flag.kind === "supplier_unmatched" && b) {
    const why = t(`Dari mutasi baris ${b.line}: ${b.desc} ${rp(b.amount)}.`, `From statement line ${b.line}: ${b.desc} ${rp(b.amount)}.`);
    if (flag.excel.length === 1) { // a nearby expense row that is probably a typo of this payment
      const cell = flag.excel[0];
      return { fixes: set(b.amount), why,
        change: change(cell, rp(at(cell.cell)?.amount ?? 0), b.amount) };
    }
    const book = mappings.find((m) => m.kind === "expense") ?? mappings.find((m) => m.kind === "kas");
    const amt = book && (book.columns.amount ?? book.columns.out);
    if (!book || !amt || !book.columns.date) return null;
    return {
      fixes: [{ flag: flag.id, sheet: book.sheet, suggested: true, addRow: {
        label: `${day(b.date)} · ${b.desc} · ${rp(b.amount)}`,
        cols: { [book.columns.date.col]: b.date, ...(book.columns.desc && { [book.columns.desc.col]: b.desc }), [amt.col]: b.amount },
      } }],
      change: isBook ? t(`Tambah pengeluaran: ${b.desc}, ${rp(b.amount)}.`, `Add an expense: ${b.desc}, ${rp(b.amount)}.`)
        : t(`Tambah baris di sheet "${book.sheet}": ${b.desc}, ${rp(b.amount)}.`, `Add a row to the "${book.sheet}" sheet: ${b.desc}, ${rp(b.amount)}.`),
      why,
    };
  }
  return null;
}

// Cash sales the week's deposit suggests are missing, from the owner's usual deposit share.
// Shown as a hint only: the real figure must come from the sales book.
export function cashHint(flag: Flag, rec: Reconciliation): { amount: number; from: string; to: string; ratio: number } | null {
  if (!rec.cashRatio || !(flag.kind === "cash_week" || (flag.kind === "blank" && flag.id.endsWith("-cash")))) return null;
  const deposit = flag.kind === "cash_week" ? flag.bank : rec.days.find((d) => d.date === flag.dates[0])?.bank.find((b) => b.kind === "cash_deposit");
  if (!deposit) return null;
  const week = rec.days.filter((d) => d.bank.includes(deposit));
  if (!week.length) return null;
  const amount = deposit.amount / rec.cashRatio - week.reduce((s, d) => s + d.cash, 0);
  // ponytail: rounded to Rp1.000; under Rp10.000 is noise from the ratio, not a missing sale
  return amount < 10_000 ? null : { amount: Math.round(amount / 1000) * 1000, from: week[0].date, to: week.at(-1)!.date, ratio: rec.cashRatio };
}

// One-tap answers for the explain box, by kind of difference. The owner can still edit the text.
export const EXPLAIN = (t: T, book = false): Partial<Record<Flag["kind"], string[]>> => ({
  duplicate: [t("Memang ada dua penjualan yang sama hari itu.", "There really were two identical sales that day.")],
  blank: [t("Toko tutup hari itu.", "The shop was closed that day."), t("Lupa mencatat; angkanya ada di buku penjualan.", "Forgot to record it; the figure is in the sales book.")],
  qris_mismatch: [t("Sebagian QRIS masuk ke rekening lain (misalnya rekening pasangan).", "Some QRIS payments went into another account (e.g. my spouse's).")],
  qris_missing: [t("QRIS hari itu masuk ke rekening lain (misalnya rekening pasangan).", "That day's QRIS went into another account (e.g. my spouse's)."), t("Pembeli membatalkan pembayaran QRIS.", "The customer cancelled the QRIS payment.")],
  cash_week: [
    t("Sebagian uang tunai dipakai langsung untuk belanja stok atau kembalian.", "Some cash was used straight away for stock or change."),
    t("Setoran dua minggu digabung jadi satu.", "Two weeks of cash were deposited together."),
    book ? t("Ada penjualan tunai yang belum dicatat di buku.", "Some cash sales weren't written in the book.")
      : t("Ada penjualan tunai yang belum dicatat di Excel.", "Some cash sales weren't recorded in the Excel."),
  ],
  supplier_unmatched: [t("Ini belanja pribadi, bukan untuk usaha.", "This was a personal purchase, not for the business.")],
  bank_only: [
    book ? t("Penjualan yang belum dicatat di buku.", "Sales not yet written in the book.")
      : t("Penjualan yang belum dicatat di Excel.", "Sales not yet recorded in the Excel."),
    t("Pinjaman dari keluarga.", "A loan from family."),
    t("Uang pribadi atau tabungan untuk modal.", "Personal money or savings put in as capital."),
    t("Transfer dari rekening saya yang lain.", "A transfer from my other account."),
  ],
  bank_duplicate: [t("Bank menagih dua kali; saya sudah minta dibatalkan.", "The bank charged twice; I've asked for a reversal."), t("Memang dibayar dua kali.", "It really was paid twice.")],
  unusual: [t("Pesanan besar dari pelanggan tetap.", "A large order from a regular customer."), t("Belanja stok dalam jumlah besar.", "Bought stock in bulk."), t("Keperluan pribadi.", "A personal expense.")],
});
