// Coach stand-in: turns gate results and the reconciled ledger into plain Bahasa (or English).
// Templated text only, citing gates that exist; swap for a grounded Claude call later.
import { partnerActivity, type Partner } from "./partners.ts";
import { addMonths, type Answers, type Readiness, type GateResult } from "./gates.ts";
import type { Flag, Reconciliation } from "./reconcile.ts";
import type { BankLine, LedgerRow } from "./read.ts";
import type { T } from "../i18n.ts";
import { kbliSuggest } from "./kbli.ts";

// answer: a Check answer the link sets when tapped ("Mark that you have an NIB"); the page applies it.
export type Link = { href: string; label: string; answer?: Partial<Answers> };
export type Step = { gate: GateResult; urgent: boolean; when: string | null; todo: Item[]; link?: Link };

// Blockers before cautions; within each, ones the owner can act on today come first.
export function actionPlan(r: Readiness, ctx?: PlanContext): Step[] {
  const rank = (g: GateResult) => (g.status === "blokir" ? 0 : 2) + (g.readyDate ? 1 : 0);
  return r.gates
    .filter((g) => g.status !== "lulus")
    .sort((a, b) => rank(a) - rank(b))
    .map((gate) => ({ gate, urgent: gate.status === "blokir", when: gate.readyDate, ...(ctx ? todo(gate, ctx) : { todo: [] }) }));
}

// Everything the plan knows about this owner. Only what they told us or uploaded; nothing guessed.
export type PlanContext = {
  answers: Omit<Answers, "reconciledMonths" | "openFlags">;
  business: { name: string; type: string; records: "excel" | "buku" | "keduanya"; partners: Partner[] };
  bank: BankLine[] | null; // null until a statement is imported
  rows: LedgerRow[];
  rec: Reconciliation | null; // null until the Excel columns are confirmed
  openFlags: Flag[]; // differences the owner has not fixed or explained yet
  today: string;
  t: T;
  day: (iso: string) => string; // "12 Okt"
  month: (iso: string) => string; // "Oktober 2026"
};

const rp = (n: number) => "Rp" + Math.round(n).toLocaleString("id-ID");
const list = (xs: string[]) => xs.length < 3 ? xs.join(" & ") : xs.slice(0, -1).join(", ") + " & " + xs.at(-1);
const months = (dates: string[]) => [...new Set(dates.map((d) => d.slice(0, 7)))].sort();

// The KBLI code OSS asks for, by business type. Owners pick from a long list and often pick wrong.

// Online lenders and paylater brands as they appear on Indonesian bank statements.
// ponytail: fixed brand list; add names as owners' statements show new ones.
const PINJOL = /\b(KREDIVO|AKULAKU|S ?PAY ?LATER|SHOPEE ?PAYLATER|GOPAY ?LATER|KREDIT ?PINTAR|EASYCASH|ADAKAMI|INDODANA|HOME ?CREDIT|JULO|ATOME|TUNAIKU|RUPIAH ?CEPAT|DANA ?CICIL|SPINJAM)\b/i;

// A line in a step: an action the owner can tick off (has id), or a fact about their situation.
export type Item = { text: string; id?: string };
type Todo = { todo: Item[]; link?: Link };

function todo(g: GateResult, c: PlanContext): Todo {
  const { t, answers: a } = c;
  const name = c.business.name.trim() || t("usahamu", "your business");
  // Ids are stable per gate and action, so a tick survives language switches and new imports.
  const act = (key: string, text: string): Item => ({ id: `${g.id}:${key}`, text });
  const fact = (text: string): Item => ({ text });
  switch (g.id) {
    case "slik_owner":
    case "slik_spouse": {
      const spouse = g.id === "slik_spouse";
      const status = spouse ? a.slikSpouse : a.slikOwner;
      const badUntil = spouse ? a.slikSpouseBadUntil : a.slikOwnerBadUntil;
      if (status === "belum_cek") return {
        todo: [
          act("register", spouse ? t("Pasangan daftar sendiri di idebku.ojk.go.id dengan KTP dan NIK miliknya.", "Your spouse registers at idebku.ojk.go.id with their own KTP and NIK.")
            : t("Buka idebku.ojk.go.id, daftar dengan NIK KTP dan email.", "Go to idebku.ojk.go.id and register with your KTP number (NIK) and email.")),
          fact(t("Gratis. Laporannya dikirim ke email.", "It's free. The report is sent to your email.")),
          act("read", t("Lihat kolom \"Kualitas\" tiap pinjaman: 1 berarti lancar, 2 ke atas berarti pernah telat. Isi hasilnya di langkah Cek.", "Look at the \"Kualitas\" (quality) column for each loan: 1 means on time, 2 or higher means late. Enter the result on the Check step.")),
        ],
        link: { href: "/cek", label: t("Isi hasil SLIK", "Enter the SLIK result") },
      };
      if (!badUntil) return {
        todo: [act("month", t("Isi bulan terakhir ada telat bayar di langkah Cek, supaya kami bisa hitung kapan SLIK-nya bersih.", "Enter the month of the last late payment on the Check step so we can work out when the SLIK is clean."))],
        link: { href: "/cek", label: t("Isi bulannya", "Enter the month") },
      };
      const clean = c.month(addMonths(badUntil, 6));
      return {
        todo: [
          fact(t(`Telat bayar terakhir di ${c.month(badUntil)}. Kalau semua cicilan dibayar tepat waktu mulai sekarang, 6 bulan bersih tercapai ${clean}.`,
            `The last late payment was in ${c.month(badUntil)}. If every instalment is paid on time from now, 6 clean months are reached in ${clean}.`)),
          act("remind", t("Satu kali telat lagi akan mengulang hitungan 6 bulan dari awal. Pasang pengingat sebelum tanggal jatuh tempo.", "One more late payment restarts the 6-month count. Set a reminder before each due date.")),
          act("recheck", t(`Unduh ulang SLIK di iDebKu setelah ${clean} untuk memastikan sebelum mengajukan.`, `Download SLIK again from iDebKu after ${clean} to confirm before you apply.`)),
        ],
      };
    }
    case "online_loans": {
      const seen = c.bank?.filter((b) => b.dir === "DB" && PINJOL.test(b.desc)) ?? [];
      const brands = [...new Set(seen.map((b) => b.desc.match(PINJOL)![1].toUpperCase().replace(/\s+/g, " ")))];
      const found = brands.length
        ? [fact(t(`Di mutasi kamu ada pembayaran ke ${list(brands)} (${seen.length} kali, terakhir ${c.day(seen.at(-1)!.date)}). Bank juga akan melihatnya.`,
            `Your statement shows payments to ${list(brands)} (${seen.length} ${seen.length === 1 ? "time" : "times"}, last on ${c.day(seen.at(-1)!.date)}). The bank will see these too.`))]
        : [];
      return a.onlineLoans === "telat"
        ? { todo: [...found,
            act("list", t("Buka setiap aplikasi pinjol dan paylater di HP, catat tunggakan masing-masing.", "Open every online loan and paylater app on your phone and note what is overdue in each.")),
            act("pay", t("Bayar tunggakannya dulu sampai lancar, baru cicilan berjalan. Jangan pinjam di aplikasi lain untuk menutupnya.", "Pay the overdue amounts first until they are current, then the regular instalments. Don't borrow from another app to cover it.")),
            act("recheck", t("Sebulan setelah lunas, unduh ulang SLIK di iDebKu dan pastikan statusnya sudah lancar.", "A month after paying, download SLIK again from iDebKu and check it now shows current."))] }
        : { todo: [...found,
            act("payoff", t("Bayar tepat waktu terus sampai pengajuan. Kalau bisa dilunasi sebelum mengajukan, cicilan bulananmu di mata bank jadi lebih ringan.", "Keep paying on time until you apply. If you can pay it off before applying, your monthly repayments look lighter to the bank."))] };
    }
    case "productive_loans":
      return a.productiveLoans === "aktif_bank"
        ? { todo: [
            act("ask", t("Minta rincian sisa pinjaman dan biaya pelunasan ke bank pemberi pinjaman.", "Ask the lending bank for the remaining balance and the payoff amount.")),
            act("letter", t("Setelah lunas, minta surat keterangan lunas dan bawa saat mengajukan KUR.", "After paying it off, ask for a payoff letter and bring it when you apply for the loan.")),
          ] }
        : { todo: [act("list", t("Tulis semua pinjaman kecil yang masih jalan beserta cicilan bulanannya. Lunasi yang paling kecil dulu supaya jumlah cicilan berkurang.", "List every small loan still running with its monthly instalment. Pay off the smallest first so you have fewer repayments."))] };
    case "dhn":
      return { todo: [
        act("settle", t("Datangi bank yang menolak cek atau bilyet giro kamu dan lunasi kewajibannya.", "Go to the bank that returned your cheque or giro and settle what is owed.")),
        act("letter", t("Minta surat keterangan pelunasan. Nama kamu dihapus dari DHN setelah bank melaporkannya ke Bank Indonesia.", "Ask for a settlement letter. Your name is removed from DHN after the bank reports it to Bank Indonesia.")),
      ] };
    case "sipp":
      return { todo: [act("ruling", t("Simpan salinan putusan atau penetapan saat perkaranya selesai. Petugas bisa memintanya.", "Keep a copy of the ruling when the case ends. The officer may ask for it."))] };
    case "nib": {
      // KBLI 2025 codes checked on oss.go.id (lib/engine/kbli.ts); a suggestion only, the owner confirms in OSS.
      const ks = kbliSuggest(c.business.type);
      const check = t(" Cek ulang di pencarian OSS sebelum mendaftar.", " Double-check it in the OSS search before registering.");
      const kbliText = ks.length === 1
        ? t(`Untuk ${c.business.type}, pilih KBLI ${ks[0].code}: "${ks[0].title}".`, `For a ${c.business.type}, choose KBLI ${ks[0].code}: "${ks[0].title}".`) + check
        : ks.length > 1
          ? t(`Untuk ${c.business.type}: `, `For a ${c.business.type}: `) + ks.map((k) => t(`KBLI ${k.code} kalau ${k.when![0]}`, `KBLI ${k.code} if ${k.when![1]}`)).join(t("; ", "; ")) + "." + check
          : c.business.type === "Jualan online"
            ? t("Jualan online tidak punya satu kode KBLI: ada puluhan kode menurut jenis barangnya. Cari di OSS barang utama yang kamu jual.", "Online selling has no single KBLI code: there are dozens, by kind of product. Search OSS for the main product you sell.")
            : t("Cari di OSS KBLI yang paling sesuai dengan barang atau jasa utama usahamu.", "Search OSS for the KBLI that best fits your business's main goods or service.");
      return {
        todo: [
          act("register", t("Buka oss.go.id, pilih daftar sebagai Usaha Mikro dan Kecil (UMK) perseorangan dengan NIK KTP.", "Go to oss.go.id and register as an individual micro or small business (UMK) with your KTP number.")),
          act("kbli", kbliText),
          act("address", t(`Isi alamat ${name} sesuai lokasi usaha. NIB terbit langsung dan gratis.`, `Enter ${name}'s address as where the business runs. The NIB is issued straight away, for free.`)),
        ],
        link: { href: "/cek#nib", label: t("Tandai sudah punya NIB", "Mark that you have an NIB"), answer: { nib: true } },
      };
    }
    case "operating":
      return { todo: [
        fact(t(`${name} baru berjalan ${a.monthsOperating} bulan. Sampai ${g.readyDate ? c.month(g.readyDate) : "6 bulan"}, catat penjualan setiap hari, di buku atau Excel.`,
          `${name} has run for ${a.monthsOperating} months. Until ${g.readyDate ? c.month(g.readyDate) : "it reaches 6 months"}, record every day's sales, in a book or in Excel.`)),
        fact(t("Setor ke rekening yang sama setiap minggu, supaya riwayat usahanya terlihat di rekening koran.", "Deposit into the same account every week, so the business history shows on the statement.")),
      ] };
    case "statements": {
      const have = c.bank ? months(c.bank.map((b) => b.date)) : [];
      const last = have.at(-1);
      const out = last
        ? [fact(t(`Mutasi yang kamu unggah mencakup ${c.month(have[0] + "-01")}${have.length > 1 ? ` sampai ${c.month(last + "-01")}` : ""} (${have.length} bulan).`,
            `The statement you uploaded covers ${c.month(have[0] + "-01")}${have.length > 1 ? ` to ${c.month(last + "-01")}` : ""} (${have.length} ${have.length === 1 ? "month" : "months"}).`)),
           act("request", t(`Kalau rekeningnya sudah lebih lama, minta rekening koran mulai ${c.month(addMonths(last + "-01", -5))} di kantor cabang atau unduh dari mobile banking.`,
            `If the account is older than that, ask the branch for statements from ${c.month(addMonths(last + "-01", -5))}, or download them from mobile banking.`))]
        : [act("request", t("Minta rekening koran 6 bulan terakhir di kantor cabang atau unduh dari mobile banking.", "Ask the branch for the last 6 months of statements, or download them from mobile banking."))];
      if (g.readyDate) out.push(fact(t(`Kalau rekeningnya memang baru, terus pakai rekening ini untuk usaha sampai ${c.month(g.readyDate)}.`, `If the account really is new, keep using it for the business until ${c.month(g.readyDate)}.`)));
      return { todo: [...out, ...deposits(c)] };
    }
    case "sales_evidence": {
      if (!c.bank) return {
        todo: [act("import", c.business.records === "buku"
          ? t("Foto halaman rekap harian di bukumu (tanggal, tunai, QRIS, pengeluaran), lalu impor bersama mutasi bank.", "Photograph the daily recap pages in your book (date, cash, QRIS, expenses), then import them with your bank statement.")
          : t("Impor Excel penjualan dan mutasi bank, supaya kami bisa mencocokkan per hari.", "Import your sales Excel and bank statement so we can match them day by day."))],
        link: { href: "/impor", label: t("Impor sekarang", "Import now") },
      };
      if (!c.rec) return { todo: [act("confirm", t("Periksa hasil bacaan di langkah Impor supaya pencocokan bisa dimulai.", "Check what Jejak read on the Import step so matching can start."))], link: { href: "/impor", label: t("Lanjutkan impor", "Continue importing") } };
      const out: Item[] = [];
      const matched = months(c.rec.days.filter((d) => d.status === "cocok").map((d) => d.date));
      if (matched.length < 3) {
        const first = (matched[0] ?? c.today.slice(0, 7)) + "-01";
        const need = Array.from({ length: 3 - matched.length }, (_, i) => c.month(addMonths(first, -(i + 1)))).reverse();
        out.push(matched.length
          ? act("months", t(`Baru ${list(matched.map((m) => c.month(m + "-01")))} yang cocok dengan bank. Impor juga ${list(need)}, catatan penjualan dan mutasinya.`,
              `Only ${list(matched.map((m) => c.month(m + "-01")))} ${matched.length === 1 ? "matches" : "match"} the bank so far. Also import ${list(need)}, both your sales records and the statement.`))
          : fact(t("Belum ada bulan yang cocok penuh dengan bank. Mulai dari selisih di bawah.", "No month fully matches the bank yet. Start with the differences below.")));
      }
      // The days themselves are listed in "Days to check" on the match page; they leave it once fixed or explained.
      const days = daysToCheck(c.openFlags).length;
      if (days) out.push(fact(t(`${c.openFlags.length} selisih di ${days} hari. Halaman Cocokkan menunjukkan hari mana yang perlu dibuka.`,
        `${c.openFlags.length} ${c.openFlags.length === 1 ? "difference" : "differences"} on ${days} ${days === 1 ? "day" : "days"}. The Match page shows which days to open.`)));
      return { todo: [...out, ...deposits(c)], link: c.openFlags.length ? { href: "/cocokkan", label: t(`Bereskan ${c.openFlags.length} selisih`, `Fix ${c.openFlags.length} ${c.openFlags.length === 1 ? "difference" : "differences"}`) } : undefined };
    }
    case "collateral":
      return { todo: [
        fact(t(`Kamu ingin pinjam ${rp(a.loanAmount)}. Sampai Rp100 juta, aturan KUR melarang bank meminta agunan tambahan.`, `You want to borrow ${rp(a.loanAmount)}. Up to Rp100 million, the loan rules bar the bank from asking for extra collateral.`)),
        act("decide", t("Pilihannya: turunkan ke Rp100 juta atau kurang, atau siapkan sertifikat tanah/bangunan (SHM) atau BPKB kendaraan atas nama kamu atau pasangan.", "Your options: lower it to Rp100 million or less, or prepare a land/building certificate (SHM) or vehicle ownership book (BPKB) in your or your spouse's name.")),
      ] };
  }
  return { todo: [] };
}

// Differences still open, grouped by the day the match page shows them on (a week's cash flag sits on its first day).
export function daysToCheck(open: Flag[]): { date: string; flags: Flag[] }[] {
  const by = new Map<string, Flag[]>();
  for (const f of open) by.set(f.dates[0], [...(by.get(f.dates[0]) ?? []), f]);
  return [...by].sort(([a], [b]) => a.localeCompare(b)).map(([date, flags]) => ({ date, flags }));
}

// Cash that never reaches the bank is income the officer cannot see. Uses the owner's own deposit habit.
function deposits(c: PlanContext): Item[] {
  if (!c.rec || !c.bank) return [];
  const t = c.t;
  const cash = c.rec.days.reduce((s, d) => s + d.cash, 0);
  const deposited = c.bank.filter((b) => b.kind === "cash_deposit").length;
  if (!cash) return [];
  if (!deposited) return [{ text: t(`Penjualan tunai ${rp(cash)} tidak ada yang disetor ke rekening. Setor minimal seminggu sekali supaya terlihat oleh bank.`,
    `None of your ${rp(cash)} in cash sales was deposited. Deposit at least once a week so the bank can see it.`) }];
  if (c.rec.cashRatio != null && c.rec.cashRatio < 0.5) return [{ text: t(`Kamu biasanya menyetor sekitar ${Math.round(c.rec.cashRatio * 100)}% penjualan tunai. Makin besar yang disetor, makin besar penjualan yang bisa dibuktikan.`,
    `You usually deposit about ${Math.round(c.rec.cashRatio * 100)}% of your cash sales. The more you deposit, the more sales you can prove.`) }];
  return [];
}

// Things the officer checks on the visit that no gate covers: someone to phone who knows the business.
export function visitPrep(c: PlanContext): Todo {
  const t = c.t;
  const act = (key: string, text: string): Item => ({ id: `visit:${key}`, text });
  const named = c.business.partners.filter((p) => p.name.trim());
  const out: Item[] = [];
  if (!named.length) out.push(act("add", t("Tambahkan minimal satu supplier atau pembeli tetap yang bisa ditelepon petugas.", "Add at least one regular supplier or buyer the officer can phone.")));
  const noPhone = named.filter((p) => !p.phone.trim()).map((p) => p.name.trim());
  if (noPhone.length) out.push(act("phone", t(`Lengkapi nomor HP ${list(noPhone)}.`, `Add a phone number for ${list(noPhone)}.`)));
  if (c.bank) {
    const missing = partnerActivity(named, c.bank, c.rows).filter((x) => !x.txns.length).map((x) => x.partner.name.trim());
    if (missing.length) out.push(act("spelling", t(`${list(missing)} tidak ditemukan di mutasi atau catatanmu. Cek ejaannya, atau bayar mereka lewat transfer supaya tercatat.`,
      `${list(missing)} ${missing.length === 1 ? "isn't" : "aren't"} in your statement or records. Check the spelling, or pay them by transfer so it is on record.`)));
  }
  if (named.length) out.push(act("tell", t(`Kabari ${list(named.map((p) => p.name.trim()))} bahwa petugas bank mungkin menelepon untuk menanyakan usahamu.`,
    `Let ${list(named.map((p) => p.name.trim()))} know a bank officer may phone to ask about your business.`)));
  return { todo: out, link: !named.length || noPhone.length ? { href: "/kenalan", label: t("Lengkapi kontak", "Complete contacts") } : undefined };
}

// ---------- timeline ----------

// Typical days to clear a gate the owner fixes by acting (not by waiting for a date).
// null = depends on things we can't see (a payoff, a court case), so we don't guess.
// ponytail: rough single estimates per gate; tune from real owners' completion times.
function typicalDays(g: GateResult, a: PlanContext["answers"]): number | null {
  switch (g.id) {
    case "slik_owner": return a.slikOwner === "belum_cek" ? 7 : null;
    case "slik_spouse": return a.slikSpouse === "belum_cek" ? 7 : null;
    case "online_loans": return a.onlineLoans === "telat" ? 30 : 0; // pay now, re-check SLIK a month later
    case "nib": return 1;
    case "sales_evidence": return 14;
    case "collateral": return 7;
    case "operating": case "statements": return 0; // caution only: nothing to wait for
    default: return null; // productive_loans, dhn, sipp
  }
}

const addDays = (iso: string, n: number) => new Date(Date.parse(iso + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);

// When each step should be done: its rule date if it has one, else today plus the typical time.
export function dueDate(s: Step, c: PlanContext): string | null {
  if (s.when) return s.when;
  const d = typicalDays(s.gate, c.answers);
  return d == null ? null : addDays(c.today, d);
}

export type Phase = { kind: "week" | "month" | "later" | "open"; until: string | null; steps: Step[] };

// Groups steps into: this week, within a month, then month by month, then "no fixed date".
// applyFrom is the earliest the plan says the owner could apply; null while a blocker has no date.
export function timeline(steps: Step[], c: PlanContext): { phases: Phase[]; applyFrom: string | null; estimated: boolean } {
  const week = addDays(c.today, 7), month = addDays(c.today, 31);
  const phases: Phase[] = [];
  const put = (kind: Phase["kind"], until: string | null, s: Step) => {
    const p = phases.find((x) => x.kind === kind && x.until === until);
    if (p) p.steps.push(s); else phases.push({ kind, until, steps: [s] });
  };
  const dated = steps.map((s) => ({ s, due: dueDate(s, c) }));
  for (const { s, due } of [...dated].sort((x, y) => (x.due ?? "9999").localeCompare(y.due ?? "9999"))) {
    if (!due) put("open", null, s);
    else if (due <= week) put("week", week, s);
    else if (due <= month) put("month", month, s);
    else put("later", due.slice(0, 7) + "-01", s);
  }
  const undatedBlocker = dated.some((x) => !x.due && x.s.urgent);
  const dues = dated.map((x) => x.due).filter((d): d is string => !!d).sort();
  return {
    phases,
    applyFrom: undatedBlocker ? null : dues.at(-1) ?? c.today,
    estimated: dated.some((x) => x.due && !x.s.when && x.due > c.today), // includes a typical-time guess, not only rule dates
  };
}

export const IF_REJECTED = (t: T) => [
  t("Keputusan akhir selalu ada di bank. Aplikasi ini hanya membantu kamu bersiap, bukan menjamin persetujuan.",
    "The final decision is always the bank's. This app only helps you prepare; it does not guarantee a yes."),
  t("Tanyakan alasan penolakan ke petugas. Bank wajib memberi tahu, dan alasannya biasanya salah satu syarat di daftar ini.",
    "Ask the officer why. The bank must tell you, and the reason is usually one of the requirements on this list."),
  t("Setelah ditolak, kamu bisa mengajukan lagi minimal 6 bulan kemudian. Pakai waktu itu untuk memperbaiki alasannya.",
    "After a rejection you can apply again after at least 6 months. Use that time to fix the reason."),
];

export const KUR_DOCUMENTS = (t: T) => [
  t("KTP pemohon (dan pasangan, jika menikah)", "ID card (KTP) of the applicant, and spouse if married"),
  t("Kartu Keluarga", "Family card (Kartu Keluarga)"),
  t("NIB dari OSS", "Business licence (NIB) from OSS"),
  t("Rekening koran 6 bulan terakhir", "Bank statements for the last 6 months"),
  t("Paket bukti penjualan dari aplikasi ini", "The sales evidence pack from this app"),
];

export const SITE_VISIT = (t: T) => [
  t("Pemilik ada di tempat saat petugas datang", "The owner is on site when the officer visits"),
  t("Buku catatan penjualan asli disiapkan, sesuai halaman di paket bukti", "The original sales book is ready, matching the pages in the evidence pack"),
  t("Kontak supplier atau pembeli utama yang bisa ditelepon petugas", "A main supplier or buyer the officer can phone"),
  t("Alamat usaha dan rumah sesuai KTP atau bisa dijelaskan", "Business and home address match the KTP, or can be explained"),
];

export type Profile = { businessType: string; ownerName: string; monthsOperating: number; partners: Partner[] };


export function businessProfile(p: Profile, rec: Reconciliation, t: T = (id) => id): string {
  const days = rec.days.length;
  const cash = rec.days.reduce((s, d) => s + d.cash, 0);
  const qris = rec.days.reduce((s, d) => s + d.qris, 0);
  const cocok = rec.days.filter((d) => d.status === "cocok").length;
  const share = Math.round((cash / (cash + qris)) * 100);
  return [
    t(`${p.businessType} milik ${p.ownerName}, berjalan ${p.monthsOperating} bulan.`, `${p.businessType} owned by ${p.ownerName}, running for ${p.monthsOperating} months.`),
    t(`Dalam ${days} hari tercatat penjualan ${rp(cash + qris)}: tunai ${rp(cash)} (${share}%) dan QRIS ${rp(qris)}, rata-rata ${rp((cash + qris) / days)} per hari.`,
      `Over ${days} days, recorded sales were ${rp(cash + qris)}: cash ${rp(cash)} (${share}%) and QRIS ${rp(qris)}, an average of ${rp((cash + qris) / days)} per day.`),
    (t(`${cocok} dari ${days} hari sudah cocok dengan mutasi bank.`, `${cocok} of ${days} days match the bank statement.`) +
      (rec.flags.length ? " " + t(`${rec.flags.length} catatan selisih dicantumkan di lampiran.`, `${rec.flags.length} differences are listed in the appendix.`) : "")),
    ...(["supplier", "buyer"] as const).map((role) => {
      const names = p.partners.filter((x) => x.role === role && x.name.trim()).map((x) => x.name.trim()).join(", ");
      return !names ? "" : role === "supplier" ? t(`Supplier: ${names}.`, `Suppliers: ${names}.`) : t(`Pembeli: ${names}.`, `Buyers: ${names}.`);
    }),
  ].filter(Boolean).join(" ");
}
