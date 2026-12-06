"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { isSale, readBankCsv, readBankPdf, type BankLine } from "@/lib/engine/read";
import { pdfText } from "@/lib/pdf";
import { rp, useStore } from "@/lib/store";
import { Choice, Icon, Req } from "../ui";
import { BookImport } from "./buku";

type Which = "excel" | "bank";
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;

export default function Impor() {
  const { imported, importFiles, importBook, confirmMapping, recError, t, fmtDate } = useStore();
  const [chosen, setMode] = useState<"excel" | "buku" | null>(null);
  const mode = chosen ?? (imported?.pages ? "buku" : "excel");
  const router = useRouter();
  const excelRef = useRef<HTMLInputElement>(null);
  const bankRef = useRef<HTMLInputElement>(null);
  const input = (w: Which) => (w === "excel" ? excelRef : bankRef).current;
  const card = useRef<HTMLElement>(null);
  const justRead = useRef(false);
  const [error, setError] = useState<{ text: string; slot: Which | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<Record<Which, string>>({ excel: "", bank: "" });

  // Move focus to the summary once a read finishes, so it is announced and in view.
  useEffect(() => {
    if (!justRead.current || !imported) return;
    justRead.current = false;
    card.current?.focus();
    card.current?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [imported]);

  const FIELD_LABEL: Record<string, string> = {
    date: t("Tanggal", "Date"), cash: t("Penjualan tunai", "Cash sales"), qris: t("Penjualan QRIS", "QRIS sales"), desc: t("Keterangan", "Description"),
    in: t("Uang masuk", "Money in"), out: t("Uang keluar", "Money out"), amount: t("Jumlah", "Amount"),
  };
  const KIND_LABEL = { sales: t("Penjualan harian", "Daily sales"), kas: t("Buku kas", "Cash book"), expense: t("Pengeluaran", "Expenses") };
  const BANK_LABEL: Record<string, string> = {
    qris: t("Settlement QRIS", "QRIS settlement"), cash_deposit: t("Setoran tunai", "Cash deposit"), supplier: t("Bayar supplier", "Supplier payment"),
    personal: t("Transfer pribadi", "Personal transfer"), fee: t("Biaya admin", "Bank fee"), interest: t("Bunga", "Interest"), other: t("Lainnya", "Other"),
  };

  async function load(get: () => Promise<[{ name: string; data: ArrayBuffer }, { name: string; lines: BankLine[] }]>) {
    setError(null);
    setBusy(true);
    try {
      const [x, b] = await get();
      importFiles(x, b);
      justRead.current = true;
      setPicked({ excel: "", bank: "" });
      for (const el of [excelRef.current, bankRef.current]) if (el) el.value = "";
    } catch (e) {
      const locked = (e as Error).name === "PasswordException";
      const slot = locked ? "bank" : ((e as Error & { slot?: Which }).slot ?? null);
      // Drop the unreadable file so the next pick re-reads with the last good one.
      const bad = slot && input(slot);
      if (bad) bad.value = "";
      const msg = (e as Error).message.replace(/\.+$/, "");
      setError({ slot, text: locked ? t(
        "PDF mutasi ini dikunci kata sandi. Buka di HP atau laptop, simpan ulang tanpa kata sandi (Print > Simpan sebagai PDF), lalu impor lagi.",
        "This statement PDF is password-protected. Open it, save a copy without the password (Print > Save as PDF), then import again.") : t(
        `File tidak bisa dibaca: ${msg}. Pastikan Excel berformat .xlsx dan mutasi bank berformat .csv atau .pdf.`,
        `The file couldn't be read: ${msg}. Make sure the Excel file is .xlsx and the bank statement is .csv or .pdf.`) });
    } finally {
      setBusy(false);
    }
  }

  async function readBank(f: File): Promise<BankLine[]> {
    if (!/\.pdf$/i.test(f.name)) return readBankCsv(f.name, await f.text());
    const lines = readBankPdf(f.name, await pdfText(await f.arrayBuffer()));
    if (!lines.length) throw new Error(t(
      "tidak ada tabel transaksi yang terbaca di PDF ini. Bisa jadi hasil scan/foto atau format banknya belum didukung; coba unduh mutasi dalam CSV",
      "no transaction table was found in this PDF. It may be a scan or photo, or this bank's layout isn't supported yet; try downloading the statement as CSV"));
    return lines;
  }
  const tag = (slot: Which) => (e: Error & { slot?: Which }) => { e.slot ??= slot; throw e; };

  // Reads as soon as both sides have a file: a new pick, or (when replacing one) the file already imported.
  function picked1(which: Which) {
    const name = input(which)?.files?.[0]?.name ?? "";
    setPicked((p) => ({ ...p, [which]: name }));
    if (mode === "buku") return; // photos are read only after the owner agrees to send them
    const x = excelRef.current?.files?.[0];
    const b = bankRef.current?.files?.[0];
    const keepX = !x && imported?.excelData ? { name: imported.excelFile, data: fromB64(imported.excelData) } : null;
    const keepB = !b && imported ? { name: imported.bankFile, lines: imported.bank } : null;
    if ((!x && !keepX) || (!b && !keepB)) return;
    load(async () => [
      x ? { name: x.name, data: await x.arrayBuffer().catch(tag("excel")) } : keepX!,
      b ? { name: b.name, lines: await readBank(b).catch(tag("bank")) } : keepB!,
    ]);
  }

  const fromSample = (template: "A" | "B") =>
    load(async () => {
      const name = `owner_recap_template${template}.xlsx`;
      const [x, b] = await Promise.all([fetch(`/samples/${name}`), fetch("/samples/bank_statement_sample.csv")]);
      if (!x.ok || !b.ok) throw new Error(t("data contoh tidak ditemukan", "sample data not found"));
      return [{ name, data: await x.arrayBuffer() }, { name: "bank_statement_sample.csv", lines: readBankCsv("bank_statement_sample.csv", await b.text()) }];
    });

  // Book mode: the bank file picked here, or the one already imported.
  const getBank = async () => {
    const f = bankRef.current?.files?.[0];
    if (f) return { name: f.name, lines: await readBank(f) };
    return imported ? { name: imported.bankFile, lines: imported.bank } : null;
  };

  const salesRows = imported?.rows.filter(isSale) ?? [];
  const business = imported?.bank.filter((b) => b.business) ?? [];
  const excluded = imported?.bank.filter((b) => !b.business && b.kind !== "opening") ?? [];
  const skipped = imported?.skipped ?? [];
  const book = imported?.pages;
  const readable = !!imported && (!!book || imported.mappings.length > 0);
  const canMatch = readable && salesRows.length > 0 && business.length > 0;
  const cells = (xs: { cell?: string }[]) => xs.slice(0, 3).map((s) => s.cell).filter(Boolean).join(", ") + (xs.length > 3 ? ", …" : "");
  const blank = salesRows.filter((r) => r.amount == null);
  const days = [...new Set(salesRows.map((r) => r.date))].sort();
  const total = salesRows.reduce((a, r) => a + (r.amount ?? 0), 0);
  const period = () => {
    const [a, z] = [days[0], days.at(-1)!];
    const sameMonth = a.slice(0, 7) === z.slice(0, 7);
    return `${fmtDate(a, sameMonth ? { day: "numeric" } : { day: "numeric", month: "short" })}–${fmtDate(z, { day: "numeric", month: "short", year: "numeric" })}`;
  };
  const headers = imported?.mappings.filter((m) => m.kind !== "expense").flatMap((m) => Object.keys(m.columns).map((f) => FIELD_LABEL[f])) ?? [];

  type Check = { tone: "ok" | "warn" | "bad"; text: ReactNode };
  const checks: Check[] = !imported ? [] : [
    book
      ? { tone: "ok", text: t(`Dibaca dari ${book.length} foto buku dan sudah kamu periksa.`, `Read from ${book.length} book ${book.length === 1 ? "photo" : "photos"} and checked by you.`) }
      : imported.mappings.length === 0
      ? { tone: "bad", text: t("Tidak ada sheet dengan kolom Tanggal. Pastikan ada kolom bernama “Tanggal”, lalu impor ulang.", "No sheet has a date column. Make sure one column is named “Tanggal” (date), then import again.") }
      : { tone: "ok", text: <>{t("Kolom terbaca:", "Columns read:")} {headers.join(", ")}</> },
    ...(readable && salesRows.length === 0
      ? [{ tone: "bad" as const, text: t("Tidak ada baris penjualan dengan tanggal yang terbaca.", "No sales rows have a readable date.") }] : []),
    ...(blank.length ? [{ tone: "warn" as const, text: t(`${blank.length} sel penjualan kosong (${cells(blank.map((r) => r.source))}). Kami cek lagi saat pencocokan.`,
      `${blank.length} sales ${blank.length === 1 ? "cell is" : "cells are"} blank (${cells(blank.map((r) => r.source))}). We check them again when matching.`) }] : []),
    ...(skipped.length ? [{ tone: "warn" as const, text: t(`${skipped.length} baris dilewati karena tanggalnya tidak terbaca (${cells(skipped)}). Tulis tanggal sebagai 31/10/2026, lalu impor ulang.`,
      `${skipped.length} ${skipped.length === 1 ? "row was" : "rows were"} skipped because the date couldn't be read (${cells(skipped)}). Write dates as 31/10/2026, then import again.`) }] : []),
    business.length === 0
      ? { tone: "bad", text: t("Tidak ada setoran tunai, settlement QRIS, atau transfer ke supplier di mutasi. Pastikan ini mutasi rekening usaha (CSV atau PDF e-Statement).",
        "No cash deposits, QRIS settlements or supplier transfers in the statement. Make sure it's your business account's statement (CSV or PDF e-Statement).") }
      : { tone: "ok", text: t(`${business.length} transaksi usaha di rekening akan dicocokkan.`, `${business.length} business transactions in the account will be matched.`) },
    ...(excluded.length ? [{ tone: "ok" as const, text: t(`${excluded.length} transaksi bukan usaha disisihkan, misalnya transfer pribadi dan biaya admin.`,
      `${excluded.length} non-business transactions set aside, such as personal transfers and bank fees.`) }] : []),
  ];

  const slot = (which: Which, icon: "file" | "bank", label: string, formats: string, accept: string) => {
    const file = picked[which] || (which === "excel" ? imported?.excelFile : imported?.bankFile) || "";
    const read = !picked[which] && !!file;
    const bad = error?.slot === which;
    return (
      <label className={`slot${read ? " read" : file ? " picked" : ""}${bad ? " bad" : ""}${busy ? " busy" : ""}`}>
        <input ref={which === "excel" ? excelRef : bankRef} type="file" accept={accept} disabled={busy} onChange={() => picked1(which)} />
        <span className="slot-icon" aria-hidden>{read ? <Icon name="check" /> : <Icon name={icon} />}</span>
        <span className="slot-body">
          <b>{label}</b> <Req />
          <span className="slot-file">{busy && file ? t("Membaca…", "Reading…") : file || formats}</span>
        </span>
        <span className="slot-act" aria-hidden>{read ? t("Ganti", "Replace") : file ? t("Ganti", "Replace") : t("Pilih file", "Choose file")}</span>
        {busy && <span className="slot-bar" aria-hidden />}
      </label>
    );
  };
  const waiting = (picked.excel && !picked.bank && !imported) ? t("Sekarang pilih mutasi rekening. Kami langsung membacanya.", "Now choose the bank statement. We'll read both right away.")
    : (picked.bank && !picked.excel && !imported) ? t("Sekarang pilih rekap Excel. Kami langsung membacanya.", "Now choose the Excel recap. We'll read both right away.") : "";

  return (
    <>
      <h1 className="title">{t("Impor catatan kamu", "Import your records")}</h1>
      <p className="sub">{t(
        "Tidak perlu ketik ulang. Pakai rekap Excel atau foto buku catatan harianmu, dan mutasi rekening dari m-banking.",
        "No retyping. Use your Excel recap or photos of your daily recap book, and the statement from your mobile banking app.")}</p>

      <div className="import-mode">
        <Choice name="sumber" value={mode} onChange={setMode} options={[["excel", t("Rekap Excel", "Excel recap")], ["buku", t("Foto buku catatan", "Book photos")]]} />
      </div>

      {mode === "buku" ? (
        <BookImport
          bankSlot={slot("bank", "bank", t("Mutasi rekening", "Bank statement"), "CSV / PDF", ".csv,text/csv,.pdf,application/pdf")}
          getBank={getBank}
          done={book ? t(`${book.length} foto buku`, `${book.length} book ${book.length === 1 ? "photo" : "photos"}`) : null}
          onDone={(pages, bank) => {
            importBook(pages, bank);
            justRead.current = true;
            setPicked({ excel: "", bank: "" });
            if (bankRef.current) bankRef.current.value = "";
          }} />
      ) : <>
      <div className="import-slots">
        {slot("excel", "file", t("Rekap Excel", "Excel recap"), ".xlsx / .xls", ".xlsx,.xls")}
        <span className="slot-plus" aria-hidden>+</span>
        {slot("bank", "bank", t("Mutasi rekening", "Bank statement"), "CSV / PDF", ".csv,text/csv,.pdf,application/pdf")}
      </div>
      <p className="small import-hint" aria-live="polite">{busy ? t("Membaca file kamu…", "Reading your files…") : waiting || (imported
        ? t("Ketuk salah satu untuk mengganti file. Kami langsung membaca ulang.", "Tap either one to replace a file. We read it again right away.")
        : t("Pilih dua file. Kami langsung membacanya, tanpa tombol tambahan.", "Choose both files. We read them right away, no extra button."))}</p>
      {error && <p className="error" role="alert">{error.text}</p>}
      <p className="small import-samples">{t("Belum punya file? Coba data contoh (warung fiktif, Oktober 2026):", "No files yet? Try sample data (a fictional warung, October 2026):")}{" "}
        <button type="button" className="linkish" onClick={() => fromSample("A")} disabled={busy}>{t("dengan 3 kesalahan", "with 3 errors")}</button>{" · "}
        <button type="button" className="linkish" onClick={() => fromSample("B")} disabled={busy}>{t("rapi", "clean")}</button></p>
      </>}

      {recError && <p className="error" role="alert">{t("Pencocokan gagal untuk file ini. Impor ulang file kamu.", "Matching failed for this file. Please import your files again.")}</p>}

      {imported && (
        <section className="read-card" ref={card} tabIndex={-1} key={imported.excelFile + imported.bankFile} aria-labelledby="read-title">
          <h2 id="read-title">{t("Yang kami baca", "What we read")}</h2>
          {days.length > 0 && <>
            <p className="read-period">{period()}</p>
            <p className="read-total"><b>{rp(total)}</b> {t(`penjualan · ${days.length} hari`, `in sales · ${days.length} days`)}</p>
          </>}
          <ul className="read-checks">
            {checks.map((c, k) => (
              <li key={k} className={c.tone}>
                <span className="mark" aria-hidden>{c.tone === "ok" ? <Icon name="check" /> : c.tone === "bad" ? <Icon name="x" /> : "!"}</span>
                <span><span className="sr">{c.tone === "ok" ? t("Beres: ", "OK: ") : c.tone === "bad" ? t("Menghalangi: ", "Blocking: ") : t("Perlu dicek: ", "Check: ")}</span>{c.text}</span>
              </li>
            ))}
          </ul>
          <button type="button" className="btn read-go" disabled={!canMatch} onClick={() => { confirmMapping(); router.push("/cocokkan"); }}>
            {imported.confirmed ? t("Lihat pencocokan", "See the matching") : t("Benar, cocokkan sekarang", "Looks right, match now")} <Icon name="arrow" />
          </button>
          {!canMatch && <p className="small read-why">{t("Bereskan yang bertanda ✕ dulu, lalu impor ulang.", "Fix the items marked ✕ first, then import again.")}</p>}
        </section>
      )}

      {imported && (
        <div className="plan-extra import-more">
          {imported.mappings.length > 0 && (
            <details className="plan-row">
              <summary><span>{t("Cara kami membaca kolom Excel", "How we read your Excel columns")}</span></summary>
              <div>
                <p className="small">{t("Dari", "From")} <b>{imported.excelFile}</b>. {t("Kalau ada kolom yang salah tebak, betulkan judul kolomnya di Excel lalu impor ulang.", "If a column was read wrongly, fix its header in Excel and import again.")}</p>
                {imported.mappings.map((m) => (
                  <div key={m.sheet} className="read-sheet">
                    <b>Sheet &ldquo;{m.sheet}&rdquo;</b> <span className="small">· {KIND_LABEL[m.kind]}, {t(`judul kolom di baris ${m.headerRow}`, `headers on row ${m.headerRow}`)}</span>
                    <div className="tbl-wrap"><table className="tbl">
                      <thead><tr><th>{t("Kolom", "Column")}</th><th>{t("Judul di Excel", "Header in Excel")}</th><th>{t("Dibaca sebagai", "Read as")}</th></tr></thead>
                      <tbody>{Object.entries(m.columns).map(([f, c]) => <tr key={f}><td>{c!.col}</td><td>{c!.header}</td><td>{FIELD_LABEL[f]}</td></tr>)}</tbody>
                    </table></div>
                  </div>
                ))}
              </div>
            </details>
          )}
          {excluded.length > 0 && (
            <details className="plan-row">
              <summary><span>{t(`${excluded.length} transaksi yang disisihkan`, `${excluded.length} transactions set aside`)}</span></summary>
              <div>
                <p className="small">{t("Dari", "From")} <b>{imported.bankFile}</b>. {t("Ini bukan transaksi usaha, jadi tidak ikut dicocokkan.", "These aren't business transactions, so they're left out of the matching.")}</p>
                <div className="tbl-wrap"><table className="tbl">
                  <tbody>{excluded.map((b) => (
                    <tr key={b.line}><td>{b.desc}<br /><span className="small">{BANK_LABEL[b.kind]} · {t("baris", "line")} {b.line}</span></td><td className="num">{b.dir === "DB" ? "−" : ""}{rp(b.amount)}</td></tr>
                  ))}</tbody>
                </table></div>
              </div>
            </details>
          )}
        </div>
      )}
    </>
  );
}
