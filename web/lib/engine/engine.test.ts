// Run: npm test. Uses the synthetic sample files in the project root.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { applyBookFixes, BOOK_EXPENSES, isSale, readBookPages, readExcel, readBankCsv, readBankPdf, type PdfText } from "./read.ts";
import { reconcile } from "./reconcile.ts";
import { evaluate, type Answers } from "./gates.ts";
import { actionPlan, daysToCheck, timeline, visitPrep, type PlanContext } from "./coach.ts";
import { cashHint, suggestFix } from "./suggest.ts";
import { toIcs } from "./calendar.ts";
import { kbliFits, kbliLine, kbliSuggest } from "./kbli.ts";
import { chatContext, countQuestion, questionsLeft, quickAnswers, redactPersonal, trimToSentence } from "./chat.ts";
import { mentions, partnerActivity } from "./partners.ts";
import { applyFixes, shiftFormula, writeWorkbook, type Fix } from "./fix.ts";
import * as XLSX from "xlsx";

const root = new URL("../../../", import.meta.url);
const file = (f: string) => readFileSync(new URL(f, root));
const bank = readBankCsv("bank_statement_sample.csv", file("bank_statement_sample.csv").toString("utf8"));
const A = readExcel("owner_recap_templateA.xlsx", file("owner_recap_templateA.xlsx"));
const B = readExcel("owner_recap_templateB.xlsx", file("owner_recap_templateB.xlsx"));

test("template A: finds exactly the three planted errors", () => {
  const rec = reconcile(A.rows, bank);
  const selisih = rec.flags.filter((f) => f.severity === "selisih").map((f) => `${f.kind}@${f.dates.join(",")}`).sort();
  assert.deepEqual(selisih, ["blank@2026-10-19", "duplicate@2026-10-23", "qris_mismatch@2026-10-12"]);
  const cash = rec.flags.filter((f) => f.kind === "cash_week");
  assert.equal(cash.length, 1);
  assert.ok(cash[0].dates.includes("2026-10-19") && cash[0].dates.includes("2026-10-25"));
  const qris = rec.flags.find((f) => f.kind === "qris_mismatch")!;
  assert.equal(qris.excel[0].cell, "C13");
  assert.equal(qris.bank?.line, 13);
});

test("template B: clean control raises no flags", () => {
  const rec = reconcile(B.rows, bank);
  assert.deepEqual(rec.flags, []);
  assert.deepEqual(rec.pending, ["2026-10-30", "2026-10-31"]);
});

test("template B: extracted daily sales match the ground truth exactly", () => {
  const truth = file("ground_truth_ledger.csv").toString("utf8").trim().split("\n").slice(1).map((l) => l.split(","));
  let hit = 0;
  for (const [date, channel, amount] of truth) {
    const got = B.rows.filter((r) => r.date === date && r.channel === channel).reduce((s, r) => s + (r.amount ?? 0), 0);
    if (got === Number(amount)) hit++;
  }
  assert.equal(hit, truth.length, `accuracy ${hit}/${truth.length}`);
});

test("bank: personal, family, fee and interest lines are excluded from business", () => {
  const rec = reconcile(B.rows, bank);
  assert.deepEqual(rec.excluded.map((b) => b.kind).sort(), ["fee", "interest", "personal", "personal"]);
});

// ---------- one test per gate ----------
const TODAY = "2026-10-30";
const clean: Answers = {
  slikOwner: "bersih", hasSpouse: true, slikSpouse: "bersih", onlineLoans: "tidak_ada", productiveLoans: "tidak_ada",
  dhn: false, sipp: false, nib: true, monthsOperating: 24, statementMonths: 6, loanAmount: 25_000_000,
  hasFixedAsset: false, reconciledMonths: 3, openFlags: 0,
};
const gate = (over: Partial<Answers>, id: string) => evaluate({ ...clean, ...over }, TODAY).gates.find((g) => g.id === id)!;

test("all clean → siap", () => assert.equal(evaluate(clean, TODAY).overall, "siap"));

test("gate slik_owner", () => {
  const g = gate({ slikOwner: "kol2", slikOwnerBadUntil: "2026-08-15" }, "slik_owner");
  assert.equal(g.status, "blokir");
  assert.equal(g.readyDate, "2027-02-15");
  assert.equal(gate({ slikOwner: "kol2", slikOwnerBadUntil: "2026-03-01" }, "slik_owner").status, "lulus");
  assert.equal(gate({ slikOwner: "belum_cek" }, "slik_owner").status, "hati");
  assert.ok(!gate({ slikOwner: "belum_cek" }, "slik_owner").advice.includes("Lunasi"), "unchecked SLIK must not assume arrears");
});
test("gate slik_spouse", () => {
  assert.equal(gate({ slikSpouse: "kol2", slikSpouseBadUntil: "2026-10-01" }, "slik_spouse").status, "blokir");
  assert.equal(gate({ slikSpouse: "belum_cek" }, "slik_spouse").status, "hati");
  assert.equal(gate({ hasSpouse: false, slikSpouse: "kol2" }, "slik_spouse").status, "lulus");
});
test("gate online_loans", () => {
  assert.equal(gate({ onlineLoans: "telat" }, "online_loans").status, "blokir");
  assert.equal(gate({ onlineLoans: "lancar" }, "online_loans").status, "hati");
});
test("gate productive_loans", () => {
  assert.equal(gate({ productiveLoans: "aktif_bank" }, "productive_loans").status, "blokir");
  assert.equal(gate({ productiveLoans: "beberapa_kecil" }, "productive_loans").status, "hati");
});
test("gate dhn", () => assert.equal(gate({ dhn: true }, "dhn").status, "blokir"));
test("gate sipp", () => assert.equal(gate({ sipp: true }, "sipp").status, "blokir"));
test("gate nib", () => assert.equal(gate({ nib: false }, "nib").status, "blokir"));
test("gate operating", () => {
  const g = gate({ monthsOperating: 4 }, "operating");
  assert.equal(g.status, "blokir");
  assert.equal(g.readyDate, "2026-12-30");
  assert.equal(gate({ monthsOperating: 8 }, "operating").status, "hati");
});
test("gate statements", () => assert.equal(gate({ statementMonths: 1 }, "statements").status, "blokir"));
test("gate sales_evidence", () => {
  assert.equal(gate({ reconciledMonths: 1 }, "sales_evidence").status, "hati");
  assert.equal(gate({ openFlags: 2 }, "sales_evidence").status, "hati");
});
test("gate collateral (provisional caution, never a block)", () => {
  assert.equal(gate({ loanAmount: 150_000_000 }, "collateral").status, "hati");
  assert.equal(gate({ loanAmount: 150_000_000, hasFixedAsset: true }, "collateral").status, "lulus");
});

test("overall: latest dated blocker sets the ready date; plan puts fix-now blockers first", () => {
  const r = evaluate({ ...clean, monthsOperating: 4, slikOwner: "kol2", slikOwnerBadUntil: "2026-09-01", nib: false, onlineLoans: "lancar" }, TODAY);
  assert.equal(r.overall, "belum_siap");
  assert.equal(r.readyDate, "2027-03-01");
  assert.equal(r.undatedBlockers, 1);
  assert.deepEqual(actionPlan(r).map((s) => s.gate.id), ["nib", "slik_owner", "operating", "online_loans"]);
});

test("progress: percent counts passed gates but never overrides a blocker", () => {
  const all = evaluate(clean, TODAY);
  assert.deepEqual([all.passed, all.percent], [11, 100]);
  const r = evaluate({ ...clean, nib: false }, TODAY);
  assert.deepEqual([r.passed, r.percent, r.overall], [10, 91, "belum_siap"]);
});

test("wording guardrail: no gate ever says approved", () => {
  const text = JSON.stringify(evaluate({ ...clean, slikOwner: "kol2" }, TODAY)).toLowerCase();
  for (const banned of ["disetujui", "eligible", "approved", "dijamin lolos"]) assert.ok(!text.includes(banned), banned);
});

// ---------- QA regressions (qa/Jejak_API_QA_Assessment_v0_1.md) ----------
const book = (aoa: unknown[][]) => {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), "Penjualan");
  return XLSX.write(wb, { type: "array", bookType: "xlsx" });
};

test("BUG-01: unreadable dates are skipped and reported, never crash reconcile", () => {
  const x = readExcel("x.xlsx", book([["Tanggal", "Tunai", "QRIS"], ["10/31/2026", 1000, 1000], ["13/13/2026", 1, 1], ["31/02/2026", 1, 1], ["TOTAL", 3, 3]]));
  assert.equal(x.rows.length, 0);
  assert.deepEqual(x.skipped.map((s) => s.cell), ["A2", "A3", "A4"]);
  assert.doesNotThrow(() => reconcile(x.rows, bank));
});

test("BUG-02: a statement with no deposits confirms no cash day", () => {
  const rows = B.rows.filter((r) => r.channel === "cash");
  const rec = reconcile(rows, bank.filter((b) => b.kind !== "cash_deposit"));
  assert.equal(rec.days.filter((d) => d.status === "cocok").length, 0);
});

test("BUG-03: semicolon CSV reads the same as the comma sample", () => {
  const head = file("bank_statement_sample.csv").toString("utf8").split("\n").slice(0, 4);
  const semi = head.map((l) => l.replace(/"([^"]*)"/g, (_, v) => v.replace(/,/g, "")).replace(/,/g, ";")).join("\n");
  const pick = (b: typeof bank) => b.map((l) => [l.kind, l.amount, l.dir]);
  assert.deepEqual(pick(readBankCsv("s.csv", semi)), pick(bank.slice(0, 3)));
});

test("BUG-04: text in a sales cell is a blank, not Rp0", () => {
  const x = readExcel("x.xlsx", book([["Tanggal", "Tunai", "QRIS"], ["01/10/2026", "libur", 5000]]));
  assert.equal(x.rows.find((r) => r.channel === "cash")!.amount, null);
  assert.ok(reconcile(x.rows, bank).flags.some((f) => f.kind === "blank" && f.dates.includes("2026-10-01")));
});

// ---------- language switch: English changes words, never results ----------
test("English output keeps every status, date and flag id, and never promises approval", () => {
  const answers = { ...clean, monthsOperating: 4, nib: false, onlineLoans: "lancar" as const, slikOwner: "kol2" as const };
  const strip = (r: ReturnType<typeof evaluate>) => r.gates.map((g) => [g.id, g.status, g.readyDate]);
  const id = evaluate(answers, TODAY), en = evaluate(answers, TODAY, "en");
  assert.deepEqual(strip(en), strip(id));
  assert.equal(en.overall, id.overall);
  assert.notEqual(en.gates[0].reason, id.gates[0].reason);
  const recId = reconcile(A.rows, bank), recEn = reconcile(A.rows, bank, "en");
  assert.deepEqual(recEn.flags.map((f) => f.id), recId.flags.map((f) => f.id));
  assert.deepEqual(recEn.days.map((d) => d.status), recId.days.map((d) => d.status));
  const text = JSON.stringify([en, recEn.flags]).toLowerCase();
  for (const banned of ["approved", "eligible", "guaranteed"]) assert.ok(!text.includes(banned), banned);
});

// ---------- PDF e-Statement reads the same as its CSV twin ----------
// The upload test sets live in the local-only "sample document/" folder (gitignored); skip where it's absent, e.g. CI.
const noTestSets = !existsSync(new URL("sample document/Test 2 - Selisih/", root)) && "sample document/ test sets not present";

async function readPdf(path: string) {
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await getDocument({ data: new Uint8Array(file(path)) }).promise;
  const pages: PdfText[][] = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const { items } = await (await doc.getPage(p)).getTextContent();
    pages.push(items.flatMap((i) => ("str" in i ? [{ str: i.str, x: i.transform[4], y: i.transform[5] }] : [])));
  }
  return readBankPdf(path, pages);
}

test("PDF e-Statement: every transaction matches the CSV export", { skip: noTestSets }, async () => {
  const dir = "sample document/Test 2 - Selisih/";
  // CSV reader drops cents (87.61 -> 87); the PDF keeps them, so compare whole rupiah.
  const pick = (b: ReturnType<typeof readBankCsv>) => b.map((l) => [l.date, l.desc, Math.trunc(l.amount), l.dir, l.kind, l.covers]);
  const csv = readBankCsv("m.csv", file(dir + "mutasi_Okt2026_selisih.csv").toString("utf8")).filter((l) => l.kind !== "opening");
  const pdf = await readPdf(dir + "e-Statement_Okt2026_selisih.pdf");
  assert.deepEqual(pick(pdf), pick(csv));
  assert.deepEqual(pdf.map((l) => l.line), csv.map((_, i) => i + 1)); // line = the statement's No column
});

// ---------- upload test sets: Test 1 is clean, Test 2 has every planted case (see KUNCI_JAWABAN.md) ----------
const testSet = async (dir: string, tag: string) =>
  reconcile(readExcel("x.xlsx", file(`sample document/${dir}/Laporan_Keuangan_Warung_Okt2026_${tag}.xlsx`)).rows,
    await readPdf(`sample document/${dir}/e-Statement_Okt2026_${tag}.pdf`));

test("Test 1 - Cocok: Excel and PDF statement agree, no flags", { skip: noTestSets }, async () => {
  assert.deepEqual((await testSet("Test 1 - Cocok", "cocok")).flags, []);
});

test("Test 2 - Selisih: duplicate, blank, unusual, bank-only and Excel-only are all flagged", { skip: noTestSets }, async () => {
  const rec = await testSet("Test 2 - Selisih", "selisih");
  const got = rec.flags.map((f) => `${f.kind}@${f.dates.length > 1 ? f.dates[0] + ".." : f.dates[0]}`).sort();
  assert.deepEqual(got, [
    "bank_duplicate@2026-10-22", // QR payment posted twice
    "bank_only@2026-10-08", // buyer's transfer, noted in Excel but not in sales
    "bank_only@2026-10-17", // Rp15jt in from an unknown sender
    "bank_only@2026-10-29", // buyer's second transfer
    "blank@2026-10-21",
    "cash_week@2026-10-05..", "cash_week@2026-10-19..",
    "duplicate@2026-10-23",
    "qris_mismatch@2026-10-14", // Excel-only: Rp300rb more than the bank
    "qris_missing@2026-10-07", // Excel-only: no settlement at all
    "supplier_unmatched@2026-10-13", "supplier_unmatched@2026-10-20", "supplier_unmatched@2026-10-22",
    "unusual@2026-10-09", "unusual@2026-10-17", "unusual@2026-10-28",
  ]);
  assert.match(rec.flags.find((f) => f.id.startsWith("sup-") && f.dates[0] === "2026-10-13")!.detail, /1\.260\.000/); // points at the typo
});

test("supplier typo hint points at the closest unpaid expense, not the first nearby one", () => {
  const exp = (date: string, item: string, amount: number, cell: string) =>
    ({ date, channel: "expense", amount, item, source: { file: "x.xlsx", sheet: "Pengeluaran", cell }, sig: cell, confidence: 1 }) as const;
  const debit = (line: number, date: string, desc: string, amount: number) =>
    ({ line, date, desc, amount, dir: "DB", kind: "supplier", business: true, source: { file: "s.pdf", line } }) as const;
  const rec = reconcile(
    [exp("2026-10-12", "Ayam", 1_000_000, "C2"), exp("2026-10-14", "Telur", 900_000, "C3"), exp("2026-10-13", "Beras", 1_260_000, "C4")],
    [debit(1, "2026-10-12", "TRF KE PT AYAM JAYA", 1_000_000), debit(2, "2026-10-13", "TRF KE CV BERAS MAKMUR", 1_620_000)],
  );
  const sup = rec.flags.filter((f) => f.kind === "supplier_unmatched");
  assert.deepEqual(sup.map((f) => f.excel.map((s) => s.cell)), [["C4"]]); // Ayam is paid by line 1; Beras is closer than Telur
});

// ---------- suppliers and buyers: who the business traded with, on which day ----------
test("partner names match bank wording, including names the bank cut off", () => {
  assert.ok(mentions("Transfer BI Fast Ke BCA PT SUMBER PANGAN JAY 5270318842", "PT. Sumber Pangan Jaya")); // truncated at 20 chars
  assert.ok(mentions("Transfer BI Fast Ke BCA PT SUMBER PANGAN JAY 5270318842", "sumber pangan jaya")); // no PT, lower case
  assert.ok(!mentions("Transfer BI Fast Ke BCA PT SUMBER REJEKI 111", "PT Sumber Pangan Jaya")); // different company
  assert.ok(!mentions("Biaya transfer BI Fast", "PT")); // a legal form alone is not a name
});

test("Test 2 - Selisih: each supplier's transactions, by day and where they were found", { skip: noTestSets }, async () => {
  const dir = "sample document/Test 2 - Selisih/";
  const x = readExcel("x.xlsx", file(dir + "Laporan_Keuangan_Warung_Okt2026_selisih.xlsx"));
  const bank = await readPdf(dir + "e-Statement_Okt2026_selisih.pdf");
  const [sumber, ayam, grosir, kantor] = partnerActivity([
    { name: "PT Sumber Pangan Jaya", role: "supplier", phone: "" },
    { name: "CV Ayam Segar Makmur", role: "supplier", phone: "" },
    { name: "Toko Grosir Makmur", role: "supplier", phone: "" },
    { name: "PT Kantor Maju Bersama", role: "buyer", phone: "" },
  ], bank, x.rows);
  const view = (a: typeof sumber) => a.txns.map((t) => `${t.date} ${t.dir} ${t.amount} ${t.found}`);
  // Oracle: generate_test_documents.py SUPPLIERS + KUNCI_JAWABAN.md (13 Oct typed 1.260.000; 20 Oct and 22 Oct never recorded).
  assert.deepEqual(view(sumber), [
    "2026-10-06 out 1850000 both",
    "2026-10-13 out 1620000 bank",
    "2026-10-13 out 1260000 excel",
    "2026-10-27 out 1780000 both",
  ]);
  assert.deepEqual(view(ayam), ["2026-10-20 out 2140000 bank"]);
  assert.deepEqual(view(grosir), ["2026-10-22 out 487500 bank", "2026-10-22 out 487500 bank"]); // posted twice by the bank
  assert.equal(sumber.totalOut, 1850000 + 1620000 + 1260000 + 1780000);
  // Oracle: BUYER_ORDERS in the generator; the bank cuts the name to "PT KANTOR MAJU BERSA".
  assert.deepEqual(view(kantor), ["2026-10-08 in 2400000 bank", "2026-10-29 in 1850000 bank"]);
  assert.equal(kantor.totalIn, 2400000 + 1850000);
});

test("a buyer's transfer in is listed as money received", () => {
  const line = { line: 7, date: "2026-10-09", desc: "Transfer BI Fast Dari BCA PT KANTOR MAJU BERSAMA 123", amount: 2_400_000, dir: "CR", kind: "supplier", business: true, source: { file: "s.pdf", line: 7 } } as const;
  const [buyer] = partnerActivity([{ name: "PT Kantor Maju Bersama", role: "buyer", phone: "0812" }], [line], []);
  assert.deepEqual(buyer.txns.map((t) => [t.dir, t.amount, t.found, t.bank?.line]), [["in", 2_400_000, "bank", 7]]);
  assert.equal(buyer.totalIn, 2_400_000);
});

test("a payment is never backed by an Excel row that names another partner", () => {
  const debit = (line: number, date: string, desc: string) => ({ line, date, desc, amount: 500_000, dir: "DB", kind: "supplier", business: true, source: { file: "s.pdf", line } } as const);
  const row = (cell: string, date: string, item: string) => ({ date, channel: "expense", amount: 500_000, item, source: { file: "x.xlsx", sheet: "Okt", cell }, sig: cell, confidence: 1 } as const);
  const partners = [{ name: "Toko Alfa Jaya", role: "supplier", phone: "" }, { name: "Toko Beta Sentosa", role: "supplier", phone: "" }] as const;
  // A's 10 Oct transfer was never typed in Excel; the 11 Oct row is B's, and B has no bank line.
  const [a, b] = partnerActivity([...partners], [debit(1, "2026-10-10", "TRF KE TOKO ALFA JAYA")], [row("E5", "2026-10-11", "Bayar Toko Beta Sentosa")]);
  assert.deepEqual(a.txns.map((t) => t.found), ["bank"]);
  assert.deepEqual(b.txns.map((t) => [t.found, t.excel?.cell]), [["excel", "E5"]]);
  // One unnamed row cannot back two partners' payments.
  const [a2, b2] = partnerActivity([...partners], [debit(1, "2026-10-10", "TRF KE TOKO ALFA JAYA"), debit(2, "2026-10-11", "TRF KE TOKO BETA SENTOSA")], [row("E6", "2026-10-11", "Belanja bahan")]);
  assert.deepEqual([...a2.txns, ...b2.txns].map((t) => t.found), ["both", "bank"]);
});

test("fixes: correcting template A's three planted errors leaves no flags, and the file re-opens", () => {
  const cash19 = B.rows.find((r) => r.date === "2026-10-19" && r.channel === "cash")!.amount;
  const sheet = "Penjualan Harian", at = "2026-11-17T00:00:00Z";
  const fixes: Fix[] = [
    { flag: "qris-13", sheet, at, set: { cell: "C13", from: 475_000, to: 175_000 } },
    { flag: "blank-2026-10-19-cash", sheet, at, set: { cell: "B20", from: null, to: cash19 } },
    { flag: "dup-2026-10-23", sheet, at, dropRow: 25 },
  ];
  const out = writeWorkbook(applyFixes(file("owner_recap_templateA.xlsx"), fixes));
  const fixed = readExcel("fixed.xlsx", new Uint8Array(out));
  assert.deepEqual(reconcile(fixed.rows, bank).flags, []);
  assert.equal(fixed.rows.filter((r) => r.date === "2026-10-23").length, 2); // one cash + one QRIS row left
});

test("fixes: formulas follow inserted and deleted rows", () => {
  assert.equal(shiftFormula("SUM(F6:F15)", "Pengeluaran", "Pengeluaran", 16, 1), "SUM(F6:F16)"); // insert at the end of the table grows the total
  assert.equal(shiftFormula("Pengeluaran!F16", "Laba Rugi", "Pengeluaran", 16, 1), "Pengeluaran!F17");
  assert.equal(shiftFormula("'Penjualan Harian'!C39", "Laba Rugi", "Penjualan Harian", 30, -1), "'Penjualan Harian'!C38");
  assert.equal(shiftFormula("SUM(C31:D31)", "Penjualan Harian", "Penjualan Harian", 30, -1), "SUM(C30:D30)");
  assert.equal(shiftFormula("B8-B11", "Laba Rugi", "Pengeluaran", 5, 1), "B8-B11"); // other sheet untouched
});

// ---------- personalized plan ----------
test("plan: each step names this owner's own dates, flags, lenders and contacts", () => {
  const rec = reconcile(A.rows, bank);
  const pinjol = { ...bank[1], line: 999, date: "2026-10-15", desc: "TRSF E-BANKING DB KREDIVO", amount: 350_000, dir: "DB" as const, kind: "other" as const };
  const answers = { ...clean, nib: false, slikOwner: "kol2" as const, slikOwnerBadUntil: "2026-09-01", onlineLoans: "telat" as const };
  const ctx: PlanContext = {
    answers, business: { name: "Warung Bu Rina", type: "Warung kelontong", records: "keduanya", partners: [{ name: "Toko Fiktif Makmur", role: "supplier", phone: "" }] },
    bank: [...bank, pinjol], rows: A.rows, rec, openFlags: rec.flags, today: TODAY, t: (_id, en) => en,
    day: (d) => d, month: (d) => d.slice(0, 7),
  };
  const steps = actionPlan(evaluate({ ...answers, reconciledMonths: 1, openFlags: rec.flags.length }, TODAY, "en"), ctx);
  const of = (id: string) => steps.find((s) => s.gate.id === id)!.todo.map((x) => x.text).join(" ");
  assert.match(of("nib"), /KBLI 47112/);
  assert.match(of("slik_owner"), /2026-09.*2027-03/);
  assert.match(of("online_loans"), /KREDIVO \(1 time, last on 2026-10-15\)/);
  const ev = steps.find((s) => s.gate.id === "sales_evidence")!;
  assert.ok(ev.todo.some((x) => /4 differences on 3 days/.test(x.text)));
  assert.deepEqual(daysToCheck(rec.flags).map((d) => [d.date, d.flags.length]), [["2026-10-12", 1], ["2026-10-19", 2], ["2026-10-23", 1]]);
  assert.equal(ev.link?.href, "/cocokkan");
  const visit = visitPrep(ctx).todo.map((x) => x.text).join(" ");
  assert.match(visit, /phone number for Toko Fiktif Makmur/);
  assert.match(visit, /Toko Fiktif Makmur isn't in your statement/);
});

test("plan: before any import, evidence step sends the owner to Import", () => {
  const ctx: PlanContext = {
    answers: clean, business: { name: "", type: "Lainnya", records: "buku", partners: [] }, bank: null, rows: [], rec: null, openFlags: [],
    today: TODAY, t: (_id, en) => en, day: (d) => d, month: (d) => d,
  };
  const ev = actionPlan(evaluate({ ...clean, reconciledMonths: 0 }, TODAY, "en"), ctx).find((s) => s.gate.id === "sales_evidence")!;
  assert.match(ev.todo[0].text, /Photograph the daily recap pages in your book/); // a book owner is no longer sent to Excel
  assert.equal(ev.link?.href, "/impor");
  assert.match(visitPrep(ctx).todo[0].text, /at least one regular supplier/);
});

test("plan: to-do ids stay the same across languages, so a tick survives switching", () => {
  const base = { answers: { ...clean, nib: false }, business: { name: "", type: "Warung makan", records: "excel" as const, partners: [] }, bank: null, rows: [], rec: null, openFlags: [], today: TODAY, day: (d: string) => d, month: (d: string) => d };
  const ids = (lang: "id" | "en") => actionPlan(evaluate({ ...clean, nib: false }, TODAY, lang), { ...base, t: (id, en) => (lang === "id" ? id : en) })
    .flatMap((s) => s.todo.map((x) => x.id)).filter(Boolean);
  assert.deepEqual(ids("id"), ids("en"));
  assert.ok(ids("en").includes("nib:register"));
});

test("timeline: quick fixes this week, rule dates by month, undated blockers hold the apply date", () => {
  const answers = { ...clean, nib: false, monthsOperating: 4, onlineLoans: "telat" as const };
  const ctx: PlanContext = { answers, business: { name: "", type: "Lainnya", records: "excel", partners: [] }, bank: null, rows: [], rec: null, openFlags: [],
    today: TODAY, t: (_id, en) => en, day: (d) => d, month: (d) => d };
  const tl = timeline(actionPlan(evaluate({ ...answers, reconciledMonths: 3, openFlags: 0 }, TODAY, "en"), ctx), ctx);
  const where = (id: string) => tl.phases.find((p) => p.steps.some((s) => s.gate.id === id))!;
  assert.equal(where("nib").kind, "week");
  assert.equal(where("online_loans").kind, "month"); // pay now, re-check SLIK a month later
  assert.deepEqual([where("operating").kind, where("operating").until], ["later", "2026-12-01"]);
  assert.equal(tl.applyFrom, "2026-12-30");
  const held = timeline(actionPlan(evaluate({ ...answers, dhn: true, reconciledMonths: 3, openFlags: 0 }, TODAY, "en"), ctx), ctx);
  assert.equal(held.applyFrom, null);
  assert.equal(held.phases.at(-1)!.kind, "open");
});

test("calendar: valid all-day events, escaped text, long lines folded at 75 bytes", () => {
  const ics = toIcs([{ uid: "nib", date: "2026-11-30", title: "Jejak: NIB, izin usaha", description: "- Daftar di oss.go.id; gratis\n- " + "Rp100.000 – ".repeat(10) }], "2026-11-23T12:50:00.000Z");
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /DTSTART;VALUE=DATE:20261130\r\nDTEND;VALUE=DATE:20261201/);
  assert.match(ics, /UID:nib@jejak/);
  assert.match(ics, /SUMMARY:Jejak: NIB\\, izin usaha/);
  assert.match(ics, /oss\.go\.id\\; gratis\\n- /);
  for (const line of ics.split("\r\n")) assert.ok(new TextEncoder().encode(line).length <= 75, line);
  assert.equal(ics.split("\r\n").filter((l) => l.startsWith(" ")).join("").length > 0, true);
});

test("suggestions: bank-settled numbers become a fix that clears the flag; cash is only a hint", () => {
  const en = (_id: string, e: string) => e;
  const rec = reconcile(A.rows, bank);
  const by = (kind: string) => rec.flags.find((f) => f.kind === kind)!;
  const qris = suggestFix(by("qris_mismatch"), A.rows, A.mappings, en)!;
  assert.match(qris.why, /statement line 13/);
  const dup = suggestFix(by("duplicate"), A.rows, A.mappings, en)!;
  assert.ok(dup.fixes.every((f) => f.suggested));
  // Applying both leaves neither flag behind.
  const fixed = readExcel("A.xlsx", new Uint8Array(writeWorkbook(applyFixes(file("owner_recap_templateA.xlsx"), [...qris.fixes, ...dup.fixes].map((f) => ({ ...f, at: "" } as Fix))))));
  const after = reconcile(fixed.rows, bank).flags.map((f) => f.kind);
  assert.ok(!after.includes("qris_mismatch") && !after.includes("duplicate"), after.join());
  // A blank cash day gets no fix, only an estimate from the owner's usual deposit share.
  const blank = by("blank");
  assert.equal(suggestFix(blank, A.rows, A.mappings, en), null);
  const hint = cashHint(blank, rec)!;
  assert.ok(hint.amount > 0 && hint.amount % 1000 === 0);
  assert.equal(hint.from, "2026-10-19");
  assert.deepEqual(cashHint(by("cash_week"), rec), hint); // the same week, the same estimate
});

test("KBLI: verified 2025 codes, mismatch check, and the pack never guesses", () => {
  const en = (_id: string, e: string) => e;
  assert.deepEqual(kbliSuggest("Warung kelontong").map((k) => k.code), ["47112"]);
  assert.deepEqual(kbliSuggest("Warung makan").map((k) => k.code), ["56101", "56102"]); // permanent building vs tent or cart
  assert.deepEqual(kbliSuggest("Jualan online"), []); // 2020 47919 split into 63 codes in 2025
  assert.ok(kbliFits("47112", "Warung kelontong"));
  assert.ok(!kbliFits("56101", "Warung kelontong"));
  assert.ok(kbliFits("99999", "Warung kelontong")); // unknown code: no claim either way
  assert.equal(kbliLine(undefined, en), "KBLI code not entered.");
  assert.match(kbliLine("47112", en), /^KBLI on the owner's NIB: 47112 · .*Selain dengan Sistem Swalayan \(KBLI 2025\)$/);
  assert.equal(kbliLine("99999", en), "KBLI on the owner's NIB: 99999");
  // The plan's NIB step uses the same verified table.
  const ctx: PlanContext = { answers: { ...clean, nib: false }, business: { name: "", type: "Warung makan", records: "excel", partners: [] }, bank: null, rows: [], rec: null, openFlags: [],
    today: TODAY, t: en, day: (d) => d, month: (d) => d };
  const nib = actionPlan(evaluate({ ...clean, nib: false }, TODAY, "en"), ctx).find((s) => s.gate.id === "nib")!;
  assert.match(nib.todo.find((x) => x.id === "nib:kbli")!.text, /KBLI 56101 if in a permanent building; KBLI 56102 if in a tent, cart or food truck/);
});

test("plan: the NIB step's link marks the NIB as done and opens that question", () => {
  const ctx: PlanContext = { answers: { ...clean, nib: false }, business: { name: "", type: "Lainnya", records: "excel", partners: [] }, bank: null, rows: [], rec: null, openFlags: [],
    today: TODAY, t: (_id, en) => en, day: (d) => d, month: (d) => d };
  const nib = actionPlan(evaluate({ ...clean, nib: false }, TODAY, "en"), ctx).find((s) => s.gate.id === "nib")!;
  assert.deepEqual(nib.link, { href: "/cek#nib", label: "Mark that you have an NIB", answer: { nib: true } });
  assert.equal(evaluate({ ...clean, ...nib.link!.answer }, TODAY).gates.find((g) => g.id === "nib")!.status, "lulus");
});

// ---------- Tanya Jejak ----------
test("chat: the plan summary sent to the AI never names the business, partners, phones or bank amounts", () => {
  const rec = reconcile(A.rows, bank);
  const answers = { ...clean, nib: false, onlineLoans: "telat" as const };
  const ctx: PlanContext = {
    answers, business: { name: "Warung Bu Rina", type: "Warung kelontong", records: "keduanya", partners: [{ name: "Toko Fiktif Makmur", role: "supplier", phone: "081234567890" }] },
    bank, rows: A.rows, rec, openFlags: rec.flags, today: TODAY, t: (_id, en) => en, day: (d) => d, month: (d) => d,
  };
  const input = { readiness: evaluate({ ...answers, reconciledMonths: 1, openFlags: rec.flags.length }, TODAY, "en"), ctx, long: (d: string) => d };
  for (const topic of ["hasil", "langkah", "selisih", "paket", "aplikasi"] as const) {
    const sent = chatContext(input, topic, "nib");
    for (const secret of ["Warung Bu Rina", "Toko Fiktif", "081234567890", "Rp", "175.000"]) assert.ok(!sent.includes(secret), `${topic} leaks ${secret}`);
  }
  assert.match(chatContext(input, "selisih"), /Open differences: 4 on 3 days/);
  // Words, not internal codes: the model repeats what it is given.
  for (const topic of ["hasil", "selisih", "paket"] as const)
    assert.ok(!/belum_siap|siap_dengan|\[blokir\]|\[hati\]|\[lulus\]|cash_week|qris_mismatch|duplicate|\bblank\b/.test(chatContext(input, topic)), topic);
  assert.match(chatContext(input, "hasil"), /Result: not ready yet \(\d+ of 11 requirements pass\)/);
  assert.match(chatContext(input, "selisih"), /- Penjualan tunai 19 Okt kosong/); // titles follow the matching language (Bahasa here)
  assert.match(chatContext(input, "paket"), /original sales book is ready/);
  assert.match(chatContext(input, "langkah", "nib"), /Business licence \(NIB\)/);
  // Every requirement's status is sent, but under "Plan steps" only the chosen step and its actions.
  const stepPart = chatContext(input, "langkah", "nib").split("Plan steps:")[1];
  assert.match(stepPart, /Business licence \(NIB\)/);
  assert.ok(!stepPart.includes("Online loans"), "a chosen step sends only that step");
  // Ready-made answers come from the same plan, with no network call.
  assert.match(quickAnswers(input, "langkah", "nib")[0].a, /oss\.go\.id/);
  assert.match(quickAnswers(input, "hasil")[2].a, /^No\. /);
});

test("chat: personal numbers are removed, amounts and dates are kept", () => {
  const out = redactPersonal("NIK 3201234567890123, HP 0812-3456-7890 / +62 812 3456 7890, mail rina@contoh.id. QRIS Rp175.000 tgl 12/10/2026 baris 13");
  assert.ok(!/3201234567890123|0812|812 3456|rina@/.test(out), out);
  assert.match(out, /Rp175\.000 tgl 12\/10\/2026 baris 13/);
});

test("chat: four questions a day, reset on a new date", () => {
  let u = undefined as ReturnType<typeof countQuestion> | undefined;
  for (let i = 0; i < 4; i++) u = countQuestion(u, "2026-11-25");
  assert.equal(questionsLeft(u, "2026-11-25"), 0);
  assert.equal(questionsLeft(u, "2026-11-26"), 4);
  assert.deepEqual(countQuestion(u, "2026-11-26"), { date: "2026-11-26", used: 1 });
});

// ---------- book page photos (a daily recap, read by Claude and confirmed by the owner) ----------
const ok = { unsure: false, unsure_why: "" };

test("book: each day gives a cash and a QRIS row, expenses their own rows, all citing page and line", () => {
  const rows = readBookPages([{ name: "buku.jpg", page: 2, days: [
    { ...ok, line: 1, date: "05/10/2026", cash: 450_000, qris: 120_000 },
    { ...ok, line: 2, date: "06/10/2026", cash: 380_000, qris: null }, // a blank QRIS cell stays blank
    { ...ok, line: 3, date: "??", cash: 1, qris: 1 }, // an unreadable date is dropped, never guessed
  ], expenses: [{ ...ok, line: 5, date: "06/10/2026", note: "es batu", amount: 80_000 }] }]);
  assert.deepEqual(rows.map((r) => [r.channel, r.date, r.amount, `${r.source.sheet} ${r.source.cell}`]), [
    ["cash", "2026-10-05", 450_000, "p2 T1"], ["qris", "2026-10-05", 120_000, "p2 Q1"],
    ["cash", "2026-10-06", 380_000, "p2 T2"], ["qris", "2026-10-06", null, "p2 Q2"],
    ["expense", "2026-10-06", 80_000, "p2 P5"]]);
  assert.equal(rows.filter(isSale).length, 4);
});

// The owner's real November recap (two photos, read by Claude, checked by hand) against the two demo statements.
const sample = (f: string) => readFileSync(new URL(`../../public/samples/${f}`, import.meta.url));
const owner = readBookPages(JSON.parse(sample("buku_contoh.json").toString()).pages);
const bankFor = (f: string) => readBankCsv(f, sample(f).toString("utf8"));

test("book demo: the owner's 30 days and 10 expenses, and a matching statement raises nothing", () => {
  assert.equal(owner.filter(isSale).length, 60);
  assert.equal(owner.filter((r) => r.channel === "expense").length, 10);
  const rec = reconcile(owner, bankFor("bank_statement_buku_cocok.csv"));
  assert.deepEqual(rec.flags, []);
  assert.deepEqual([...new Set(rec.days.map((d) => d.status))].sort(), ["cocok", "menunggu"]); // 30/11 waits for December
});

test("book demo: the mismatch statement raises exactly the five planted problems", () => {
  const rec = reconcile(owner, bankFor("bank_statement_buku_selisih.csv"));
  assert.deepEqual(rec.flags.map((f) => `${f.kind}@${f.dates[0]}`).sort(), [
    "bank_only@2026-11-19", // TRF DARI HENDRA WIJAYA, not in the book
    "cash_week@2026-11-09", // the 16/11 deposit is far below the usual share
    "qris_mismatch@2026-11-18", // book 440.000, bank paid out 340.000 less the fee
    "qris_missing@2026-11-10", // never settled into this account
    "supplier_unmatched@2026-11-20", // TRF KE TOKO MAJU JAYA, no expense written
  ]);
});

test("book demo: every message names the book, never Excel, in both languages", () => {
  for (const lang of ["id", "en"] as const) {
    const text = reconcile(owner, bankFor("bank_statement_buku_selisih.csv"), lang, "buku").flags.flatMap((f) => [f.title, f.detail, f.question]).join(" ");
    assert.ok(!/Excel/.test(text), text);
    assert.match(text, lang === "id" ? /di buku/ : /in your book/);
  }
});

test("book demo: Jejak's suggested fixes apply to the confirmed rows and clear exactly their flags", () => {
  const bank = bankFor("bank_statement_buku_selisih.csv");
  const t = (id: string, en: string) => en;
  const rec = reconcile(owner, bank, "en", "buku");
  const qris = suggestFix(rec.flags.find((f) => f.kind === "qris_mismatch")!, owner, [BOOK_EXPENSES], t)!;
  assert.equal(qris.change, "Change line Q18 on page 1 from Rp440.000 to Rp340.000.");
  const shop = suggestFix(rec.flags.find((f) => f.kind === "supplier_unmatched")!, owner, [BOOK_EXPENSES], t)!;
  assert.equal(shop.change, "Add an expense: TRF KE TOKO MAJU JAYA, Rp450.000.");
  const after = reconcile(applyBookFixes(owner, [...qris.fixes, ...shop.fixes]), bank, "en", "buku");
  assert.deepEqual(after.flags.map((f) => f.kind).sort(), ["bank_only", "cash_week", "qris_missing"]);
  assert.equal(owner.find((r) => r.source.cell === "Q18")!.amount, 440_000, "the confirmed rows themselves are never edited");
});

test("book: a page holding the same numbers as the clean Excel reconciles exactly like it", () => {
  const sales = B.rows.filter(isSale);
  const dates = [...new Set(sales.map((r) => r.date))];
  const amount = (d: string, ch: string) => sales.find((r) => r.date === d && r.channel === ch)?.amount ?? null;
  const iso = (d: string) => d.split("-").reverse().join("/");
  const book = readBookPages([{ name: "buku.jpg", page: 1,
    days: dates.map((d, i) => ({ ...ok, line: i + 1, date: iso(d), cash: amount(d, "cash"), qris: amount(d, "qris") })),
    expenses: B.rows.filter((r) => r.channel === "expense").map((r, i) => ({ ...ok, line: 100 + i, date: iso(r.date), note: r.item, amount: r.amount })) }]);
  const fromBook = reconcile(book, bank), fromExcel = reconcile(B.rows, bank);
  assert.deepEqual(fromBook.flags, fromExcel.flags);
  assert.deepEqual(fromBook.days.map((d) => [d.date, d.cash, d.qris, d.status]), fromExcel.days.map((d) => [d.date, d.cash, d.qris, d.status]));
});

test("chat: an answer cut off by the token cap ends at its last complete sentence", () => {
  assert.equal(trimToSentence("Buka tab Cocokkan. Lalu pilih tanggal 19 Oktober. Untuk selisih yang bisa dicocokkan dengan"),
    "Buka tab Cocokkan. Lalu pilih tanggal 19 Oktober.");
  assert.equal(trimToSentence("Langkahnya:\n• Buka oss.go.id\n• Pilih KBLI 47112 (cek di OSS)\n• Isi alamat usa"),
    "Langkahnya:\n• Buka oss.go.id\n• Pilih KBLI 47112 (cek di OSS)");
  assert.equal(trimToSentence("Jadi kamu perlu"), "");
});
