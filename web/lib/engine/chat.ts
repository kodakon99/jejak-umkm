// Tanya Jejak: topics, ready-made answers (free, no AI), the plan summary sent with a question,
// personal-data removal, and the daily question limit. Pure functions; the UI and route use them.
import { actionPlan, daysToCheck, dueDate, KUR_DOCUMENTS, SITE_VISIT, timeline, type PlanContext, type Step } from "./coach.ts";
import type { Readiness } from "./gates.ts";
import type { T } from "../i18n.ts";

export const DAILY_LIMIT = 4;
export const MAX_QUESTION = 300;
export const MAX_CONTEXT = 6000;

export type Topic = "hasil" | "langkah" | "selisih" | "paket" | "aplikasi";
export const TOPICS: Topic[] = ["hasil", "langkah", "selisih", "paket", "aplikasi"];

export const topicLabel = (t: T, topic: Topic) => ({
  hasil: t("Hasil cek kesiapanku", "My readiness result"),
  langkah: t("Satu langkah di rencanaku", "A step in my plan"),
  selisih: t("Selisih catatan dan bank", "Differences with the bank"),
  paket: t("Paket bukti dan kunjungan bank", "Evidence pack and the bank visit"),
  aplikasi: t("Cara pakai Jejak", "Using Jejak"),
})[topic];

// Where an answer about this topic can be acted on.
export const topicLink = (t: T, topic: Topic): { href: string; label: string } | null => ({
  hasil: { href: "/cek", label: t("Buka Cek", "Open Check") },
  langkah: { href: "/rencana", label: t("Buka Rencana", "Open Plan") },
  selisih: { href: "/cocokkan", label: t("Buka Cocokkan", "Open Match") },
  paket: { href: "/paket", label: t("Buka Paket", "Open Pack") },
  aplikasi: null,
})[topic];

export type ChatInput = { readiness: Readiness; ctx: PlanContext; long: (iso: string) => string };

// The plan with nothing that names a person or business: the business name is blanked and partners
// are dropped, so no step text can quote them. Everything the chat reads or sends goes through this.
const anonymous = (c: PlanContext): PlanContext => ({ ...c, business: { ...c.business, name: "", partners: [] } });
export const chatSteps = (i: ChatInput): Step[] => actionPlan(i.readiness, anonymous(i.ctx));

const bullets = (xs: string[]) => xs.map((x) => `• ${x}`).join("\n");

// Ready-made answers built from what the app already knows. Free and instant; no AI involved.
export function quickAnswers(i: ChatInput, topic: Topic, stepId?: string): { q: string; a: string }[] {
  const { t } = i.ctx;
  const r = i.readiness;
  if (topic === "langkah") {
    const s = chatSteps(i).find((x) => x.gate.id === stepId);
    if (!s) return [];
    const due = dueDate(s, anonymous(i.ctx));
    const todo = s.todo.map((x) => x.text);
    return [
      { q: t("Apa yang harus kulakukan?", "What exactly do I do?"), a: todo.length ? bullets(todo) : s.gate.advice },
      { q: t("Kenapa ini penting?", "Why does this matter?"), a: `${s.gate.reason} ${s.gate.advice}\n${t("Dasar aturan", "Based on")}: ${s.gate.source}.` },
      { q: t("Kapan targetnya?", "When should it be done?"), a: s.when
        ? t(`Paling cepat ${i.long(s.when)}. Itu tanggal dari aturannya, bukan perkiraan.`, `${i.long(s.when)} at the earliest. That date comes from the rule, not an estimate.`)
        : due ? t(`Targetkan selesai ${i.long(due)}. Itu perkiraan dari waktu yang biasa dibutuhkan.`, `Aim to finish by ${i.long(due)}. That's an estimate from the usual time it takes.`)
        : t("Belum ada tanggal pasti, karena tergantung hal yang tidak bisa kami lihat. Kerjakan secepatnya.", "No fixed date: it depends on things we can't see. Start as soon as you can.") },
    ];
  }
  if (topic === "hasil") {
    const open = r.gates.filter((g) => g.status !== "lulus");
    const apply = timeline(chatSteps(i), anonymous(i.ctx)).applyFrom;
    return [
      { q: t("Kenapa hasilku seperti ini?", "Why is my result like this?"), a: open.length
        ? t(`${r.passed} dari ${r.gates.length} syarat lolos. Yang belum:`, `${r.passed} of ${r.gates.length} requirements pass. Not yet:`) + "\n" + bullets(open.map((g) => `${g.label}: ${g.reason}`))
        : t("Semua syarat lolos. Siapkan dokumen dan paket bukti, lalu ajukan.", "Every requirement passes. Prepare your documents and evidence pack, then apply.") },
      { q: t("Kapan aku bisa mengajukan?", "When can I apply?"), a: !open.length
        ? t("Sekarang, setelah dokumen dan paket bukti siap.", "Now, once your documents and evidence pack are ready.")
        : apply ? t(`Paling cepat ${i.long(apply)}, kalau semua langkah selesai sesuai rencana. Cek lagi di tanggal itu.`, `${i.long(apply)} at the earliest, if every step goes to plan. Check again on that date.`)
        : t("Belum bisa diperkirakan, karena ada syarat yang tanggalnya tergantung hal di luar aplikasi.", "Can't be estimated yet: a requirement depends on something outside the app.") },
      { q: t("Apakah ini berarti pinjamanku disetujui?", "Does this mean my loan is approved?"),
        a: t("Tidak. Jejak hanya mengecek kesiapanmu. Keputusan selalu ada di bank.", "No. Jejak only checks how prepared you are. The decision is always the bank's.") },
    ];
  }
  if (topic === "selisih") {
    const days = daysToCheck(i.ctx.openFlags);
    return [
      { q: t("Hari mana yang perlu kubuka?", "Which days do I need to open?"), a: days.length
        ? t("Buka hari ini di halaman Cocokkan:", "Open these days on the Match page:") + "\n" + bullets(days.map((d) => `${i.long(d.date)}: ${d.flags.length === 1 ? d.flags[0].title : t(`${d.flags.length} hal`, `${d.flags.length} things`)}`))
        : t("Tidak ada hari yang perlu dicek saat ini.", "No days need checking right now.") },
      { q: t("Kenapa tunai hanya dicek per minggu?", "Why is cash only checked by week?"),
        a: t("Uang tunai biasanya disetor ke bank seminggu sekali, jadi satu setoran mencakup penjualan beberapa hari. Karena itu tunai dicocokkan per minggu, bukan per hari.", "Cash is usually deposited once a week, so one deposit covers several days of sales. That's why cash is matched by week, not by day.") },
      { q: t("Apa bedanya Betulkan dan Jelaskan?", "What's the difference between Fix and Explain?"),
        a: t("Betulkan kalau catatanmu salah tulis: Jejak mengubah salinan Excel-mu, atau angka buku yang sudah kamu periksa (buku dan fotonya tidak berubah). Jelaskan kalau angkanya memang benar, misalnya QRIS masuk ke rekening lain. Semuanya tercatat di paket bukti.", "Fix when your records have a mistake: Jejak changes a copy of your Excel, or the book figures you checked (the book and its photos don't change). Explain when the figure is right, for example a QRIS payment went to another account. Both are recorded in the evidence pack.") },
    ];
  }
  if (topic === "paket") return [
    { q: t("Dokumen apa yang dibawa ke bank?", "Which documents do I bring to the bank?"), a: bullets(KUR_DOCUMENTS(t)) },
    { q: t("Apa yang dicek petugas saat datang?", "What does the officer check on a visit?"), a: bullets(SITE_VISIT(t)) },
  ];
  return [
    { q: t("Apakah dataku dikirim ke bank?", "Is my data sent to the bank?"),
      a: t("Tidak. Datamu tersimpan di HP ini. Paket bukti hanya keluar kalau kamu sendiri mencetak atau membagikannya. Kalau kamu mengetik pertanyaan sendiri di sini, pertanyaan itu dan ringkasan rencana tanpa nama dikirim ke penyedia AI kami untuk dijawab, bukan ke bank.",
        "No. Your data stays on this phone. The evidence pack only leaves when you print or share it yourself. If you type your own question here, it and a plan summary without names go to our AI provider to answer, not to a bank.") },
    { q: t("Bagaimana mengubah jawabanku?", "How do I change my answers?"),
      a: t("Buka langkah Cek di bagian atas dan ubah jawabannya. Rencanamu langsung menyesuaikan.", "Open the Check step at the top and change the answer. Your plan updates straight away.") },
    { q: t("Bagaimana menghapus dataku?", "How do I delete my data?"),
      a: t("Buka Syarat & privasi di bagian bawah halaman, lalu pilih Hapus semua data saya.", "Open Terms & privacy at the bottom of the page, then choose Delete all my data.") },
  ];
}

// The plan summary sent with an own question. Requirements and action steps only: no names,
// phone numbers, addresses, bank lines or amounts (fact lines, which can quote bank data, are left out).
export function chatContext(i: ChatInput, topic: Topic, stepId?: string): string {
  const { t } = i.ctx;
  const r = i.readiness;
  const c = anonymous(i.ctx);
  const all = chatSteps(i);
  const steps = topic === "langkah" && stepId ? all.filter((s) => s.gate.id === stepId) : all;
  // Words, never internal codes ("belum_siap", "blokir"): the model repeats whatever it is given.
  const verdict = { siap: t("siap", "ready"), siap_dengan_catatan: t("siap, dengan catatan", "ready, with cautions"), belum_siap: t("belum siap", "not ready yet") }[r.overall];
  const status = { lulus: t("lolos", "passes"), hati: t("hati-hati", "caution"), blokir: t("menghalangi", "blocking") };
  const lines = [
    `${t("Jenis usaha", "Business type")}: ${c.business.type}`,
    `${t("Hasil", "Result")}: ${verdict} (${t(`${r.passed} dari ${r.gates.length} syarat lolos`, `${r.passed} of ${r.gates.length} requirements pass`)})${r.readyDate ? `, ${t("siap paling cepat", "ready at the earliest")} ${r.readyDate}` : ""}`,
    t("Syarat:", "Requirements:"),
    ...r.gates.map((g) => `- ${g.label} (${status[g.status]}): ${g.reason}`),
    t("Langkah rencana:", "Plan steps:"),
    ...steps.flatMap((s) => [
      `- ${s.gate.label}${dueDate(s, c) ? ` (${t("target", "due")} ${dueDate(s, c)})` : ""}`,
      ...s.todo.filter((x) => x.id).map((x) => `  * ${x.text}`),
    ]),
  ];
  if (topic === "selisih") {
    const days = daysToCheck(c.openFlags);
    lines.push(t(`Selisih terbuka: ${c.openFlags.length} di ${days.length} hari`, `Open differences: ${c.openFlags.length} on ${days.length} days`),
      // Titles carry the date and what's wrong, never an amount or a name (those are in the flag detail).
      ...c.openFlags.map((f) => `- ${f.title}`));
  }
  if (topic === "paket") lines.push(t("Dokumen untuk dibawa ke bank:", "Documents to bring to the bank:"), ...KUR_DOCUMENTS(t).map((x) => `- ${x}`),
    t("Yang disiapkan untuk kunjungan petugas:", "To have ready for the officer's visit:"), ...SITE_VISIT(t).map((x) => `- ${x}`));
  return lines.join("\n").slice(0, MAX_CONTEXT);
}

// Silently removes what looks like an NIK, a phone number or an email before a question leaves the phone.
// Rupiah amounts ("Rp175.000") and dates don't match: phone numbers here start with 08 or +62/62 8.
export function redactPersonal(s: string): string {
  return s
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[dihapus]")
    .replace(/(?<![\w.])\d{16}(?![\w.])/g, "[dihapus]")
    .replace(/(?<![\w.])(?:\+?62[\s-]?|0)8[\d\s-]{6,13}\d(?![\w.])/g, "[dihapus]");
}

// An answer that hit the token cap: keep only what is complete. Earlier lines are whole (the model
// moved on from them); the last line keeps up to its last . ! ? or ) and is dropped if it has none.
// Empty means nothing complete survived, and the owner gets the "can't answer" reply instead.
export function trimToSentence(text: string): string {
  const lines = text.trimEnd().split("\n");
  const last = lines.pop() ?? "";
  const end = Math.max(...[".", "!", "?", ")"].map((c) => last.lastIndexOf(c)));
  if (end >= 0) lines.push(last.slice(0, end + 1));
  return lines.join("\n").trim();
}

// The hidden daily counter: { date, used } in the browser draft.
export type ChatUsage = { date: string; used: number };
export const questionsLeft = (u: ChatUsage | undefined, today: string) => DAILY_LIMIT - (u?.date === today ? u.used : 0);
export const countQuestion = (u: ChatUsage | undefined, today: string): ChatUsage => ({ date: today, used: (u?.date === today ? u.used : 0) + 1 });
