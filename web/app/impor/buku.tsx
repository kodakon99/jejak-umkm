"use client";
// Book photos: the owner picks photos of their daily recap, agrees to send them, then checks every row Claude read
// against the photo before anything is used. Photos stay in this tab only; the store keeps just the confirmed rows.
import { useEffect, useState, type ReactNode } from "react";
import { readBankCsv, type BankLine, type BookDay, type BookExpense, type BookPage } from "@/lib/engine/read";
import { useStore } from "@/lib/store";
import { Icon, Req } from "../ui";

type Bank = { name: string; lines: BankLine[] };
type Draft = BookPage & { url: string };
const MAX_PHOTOS = 5;

// Phone photos are 3–12 MB; 1600px on the long side keeps handwriting legible at a fraction of the size.
async function shrink(file: File): Promise<string> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.85).split(",")[1];
}

const digits = (s: string) => (s.replace(/\D/g, "") ? Number(s.replace(/\D/g, "")) : null);
const money = (n: number | null) => (n == null ? "" : n.toLocaleString("id-ID"));

export function BookImport({ bankSlot, getBank, onDone, done }: {
  bankSlot: ReactNode;
  getBank: () => Promise<Bank | null>;
  onDone: (pages: BookPage[], bank: Bank) => void;
  done: string | null; // name of the confirmed import, if any
}) {
  const { t, lang } = useStore();
  const why = (r: BookDay | BookExpense) => (lang === "en" && r.unsure_why_en) || r.unsure_why;
  const [photos, setPhotos] = useState<{ file: File; url: string }[]>([]);
  const [draft, setDraft] = useState<Draft[] | null>(null);
  const [at, setAt] = useState(0);
  const [sending, setSending] = useState<number | null>(null); // page being read
  const [error, setError] = useState("");
  const [sampleBank, setSampleBank] = useState<Bank | null>(null);

  // Demo: the owner's real November recap, already read by /api/baca-buku, with one of two statements. No API call.
  async function loadSample(kind: "cocok" | "selisih") {
    setError("");
    const file = `bank_statement_buku_${kind}.csv`;
    const [book, csv] = await Promise.all([fetch("/samples/buku_contoh.json"), fetch(`/samples/${file}`)]);
    if (!book.ok || !csv.ok) { setError(t("Data contoh tidak ditemukan.", "Sample data not found.")); return; }
    const { pages } = await book.json() as { pages: (BookPage & { photo: string })[] };
    setPhotos([]);
    setSampleBank({ name: file, lines: readBankCsv(file, await csv.text()) });
    setDraft(pages.map(({ photo, ...p }) => ({ ...p, url: photo })));
    setAt(0);
  }

  useEffect(() => () => photos.forEach((p) => URL.revokeObjectURL(p.url)), [photos]);

  const ERR: Record<string, string> = {
    unavailable: t("Pembaca foto sedang tidak tersedia. Coba lagi nanti, atau pakai rekap Excel.", "The photo reader isn't available right now. Try again later, or use an Excel recap."),
    busy: t("Pembaca foto sedang sibuk. Tunggu sebentar lalu coba lagi.", "The photo reader is busy. Wait a moment and try again."),
    limit: t("Batas foto hari ini sudah habis. Coba lagi besok.", "Today's photo limit is used up. Try again tomorrow."),
    unreadable: t("Halaman ini tidak terbaca. Foto ulang di tempat terang, seluruh halaman terlihat dan tidak miring.", "This page couldn't be read. Retake it in good light, with the whole page in view and straight."),
    empty: t("Tidak ada penjualan atau pengeluaran yang terbaca di foto ini. Pastikan ini halaman rekap harian.", "No sales or expenses were found in this photo. Make sure it's a daily recap page."),
    too_long: t("Halaman ini terlalu panjang untuk dibaca sekaligus. Foto setengah halaman dulu.", "This page is too long to read at once. Photograph half a page at a time."),
    invalid: t("Foto ini tidak bisa dikirim. Pakai foto JPG atau PNG.", "This photo can't be sent. Use a JPG or PNG photo."),
  };

  async function send() {
    setError("");
    const bank = await getBank().catch((e: Error) => { setError(e.message); return null; });
    if (!bank) { setError((e) => e || t("Pilih mutasi rekening dulu.", "Choose the bank statement first.")); return; }
    const pages: Draft[] = [];
    try {
      for (const [i, p] of photos.entries()) {
        setSending(i);
        const res = await fetch("/api/baca-buku", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ image: await shrink(p.file), type: "image/jpeg", year: new Date().getFullYear(), lang }),
        });
        const body = await res.json().catch(() => ({ error: "unavailable" }));
        if (!res.ok) throw new Error(t(`Foto ${i + 1}: `, `Photo ${i + 1}: `) + (ERR[body.error] ?? ERR.unavailable));
        pages.push({ name: p.file.name, page: i + 1, url: p.url, days: body.page.days, expenses: body.page.expenses });
      }
      setDraft(pages);
      setAt(0);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSending(null);
    }
  }

  const unsure = draft?.reduce((n, p) => n + [...p.days, ...p.expenses].filter((r) => r.unsure).length, 0) ?? 0;
  const edit = <K extends "days" | "expenses">(k: K, i: number, patch: Partial<BookDay & BookExpense>) =>
    setDraft((d) => d!.map((p, j) => (j !== at ? p : { ...p, [k]: p[k].map((r, n) => (n === i ? { ...r, ...patch, unsure: false } : r)) })));

  async function confirm() {
    const bank = sampleBank ?? await getBank().catch(() => null);
    if (!draft || !bank) { setError(t("Pilih mutasi rekening dulu.", "Choose the bank statement first.")); return; }
    onDone(draft.map((p) => ({ name: p.name, page: p.page, days: p.days, expenses: p.expenses })), bank); // the photo stays behind
    setDraft(null);
    setPhotos([]);
    setSampleBank(null);
  }

  const reading = sending != null;
  const page = draft?.[at];
  return (
    <>
      <div className="import-slots">
        <label className={`slot${done && !photos.length ? " read" : photos.length ? " picked" : ""}${reading ? " busy" : ""}`}>
          <input type="file" accept="image/*" multiple disabled={reading} onChange={(e) => {
            const files = [...(e.target.files ?? [])].slice(0, MAX_PHOTOS);
            setPhotos(files.map((file) => ({ file, url: URL.createObjectURL(file) })));
            setDraft(null);
            setSampleBank(null);
            setError(files.length < (e.target.files?.length ?? 0) ? t(`Maksimal ${MAX_PHOTOS} foto sekali kirim.`, `Up to ${MAX_PHOTOS} photos at a time.`) : "");
          }} />
          <span className="slot-icon" aria-hidden>{done && !photos.length ? <Icon name="check" /> : <Icon name="file" />}</span>
          <span className="slot-body">
            <b>{t("Foto buku catatan", "Book photos")}</b> <Req />
            <span className="slot-file">{reading ? t(`Membaca foto ${sending! + 1} dari ${photos.length}…`, `Reading photo ${sending! + 1} of ${photos.length}…`)
              : photos.length ? t(`${photos.length} foto dipilih`, `${photos.length} ${photos.length === 1 ? "photo" : "photos"} chosen`)
              : done ?? t("Ambil foto atau pilih dari galeri", "Take photos or pick from the gallery")}</span>
          </span>
          <span className="slot-act" aria-hidden>{photos.length || done ? t("Ganti", "Replace") : t("Pilih foto", "Choose photos")}</span>
          {reading && <span className="slot-bar" aria-hidden />}
        </label>
        <span className="slot-plus" aria-hidden>+</span>
        {bankSlot}
      </div>

      {!photos.length && !draft && (
        <p className="small import-samples">{t("Coba contoh: rekap buku November (2 foto) dengan mutasi yang", "Try the sample: a November recap book (2 photos) with a statement that")}{" "}
          <button type="button" className="linkish" onClick={() => loadSample("cocok")} disabled={reading}>{t("cocok semua", "matches")}</button>{" · "}
          <button type="button" className="linkish" onClick={() => loadSample("selisih")} disabled={reading}>{t("ada selisih", "has differences")}</button></p>
      )}
      {photos.length > 0 && !draft && (
        <section className="book-send" aria-label={t("Kirim foto", "Send photos")}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a local photo the owner just picked, never served */}
          <ul className="book-thumbs">{photos.map((p, i) => <li key={p.url}><img src={p.url} alt={t(`Foto ${i + 1}`, `Photo ${i + 1}`)} /></li>)}</ul>
          <p className="small">{t(
            "Foto dikirim ke Claude, AI buatan Anthropic, untuk dibaca. Jejak tidak menyimpan fotonya. Hasilnya kamu periksa dulu sebelum dipakai.",
            "The photos are sent to Claude, an AI made by Anthropic, to be read. Jejak doesn't keep the photos. You check the result before it's used.")}</p>
          <button type="button" className="btn" onClick={send} disabled={reading}>
            <Icon name="upload" />{reading ? t("Membaca…", "Reading…") : t("Kirim untuk dibaca", "Send to be read")}</button>
        </section>
      )}
      {error && <p className="error" role="alert">{error}</p>}

      {draft && page && (
        <section className="book-review" aria-labelledby="book-review-title">
          <h2 id="book-review-title">{t("Periksa hasil bacaan", "Check what we read")}</h2>
          <p className="small">{t("Bandingkan dengan fotonya. Ketuk angka untuk membetulkan. Baris bertanda ! belum yakin, jadi perlu kamu cek.",
            "Compare with the photo. Tap a number to correct it. Rows marked ! are uncertain and need your check.")}</p>
          {draft.length > 1 && (
            <div className="choice book-pages" role="tablist">{draft.map((p, i) => (
              <button key={p.page} type="button" role="tab" aria-selected={i === at} className={i === at ? "on" : undefined} onClick={() => setAt(i)}>
                {t(`Foto ${p.page}`, `Photo ${p.page}`)}
                {[...p.days, ...p.expenses].some((r) => r.unsure) && <span className="tab-flag" aria-label={t(", ada yang perlu dicek", ", needs a check")}>!</span>}</button>))}</div>
          )}
          <div className="book-split">
            {/* eslint-disable-next-line @next/next/no-img-element -- a local photo the owner just picked, never served */}
            <a className="book-photo" href={page.url} target="_blank" rel="noreferrer"><img src={page.url} alt={t(`Foto halaman ${page.page}`, `Photo of page ${page.page}`)} /><span className="small">{t("Ketuk untuk perbesar", "Tap to enlarge")}</span></a>
            <div className="book-rows">
              <h3>{t("Penjualan harian", "Daily sales")}</h3>
              <div className="tbl-wrap"><table className="tbl book-tbl">
                <thead><tr><th>{t("Tanggal", "Date")}</th><th className="num">{t("Tunai", "Cash")}</th><th className="num">QRIS</th></tr></thead>
                <tbody>{page.days.map((d, i) => (
                  <Row key={i} unsure={d.unsure} why={why(d)} onOk={() => edit("days", i, {})} cols={3}>
                    <td><input className="input" value={d.date} aria-label={t("Tanggal", "Date")} onChange={(e) => edit("days", i, { date: e.target.value })} /></td>
                    <td className="num"><input className="input" inputMode="numeric" value={money(d.cash)} aria-label={t("Tunai", "Cash")} onChange={(e) => edit("days", i, { cash: digits(e.target.value) })} /></td>
                    <td className="num"><input className="input" inputMode="numeric" value={money(d.qris)} aria-label="QRIS" onChange={(e) => edit("days", i, { qris: digits(e.target.value) })} /></td>
                  </Row>
                ))}</tbody>
              </table></div>
              {page.expenses.length > 0 && <>
                <h3>{t("Pengeluaran", "Expenses")}</h3>
                <div className="tbl-wrap"><table className="tbl book-tbl">
                  <thead><tr><th>{t("Tanggal", "Date")}</th><th>{t("Keterangan", "For")}</th><th className="num">{t("Jumlah", "Amount")}</th></tr></thead>
                  <tbody>{page.expenses.map((x, i) => (
                    <Row key={i} unsure={x.unsure} why={why(x)} onOk={() => edit("expenses", i, {})} cols={3}>
                      <td><input className="input" value={x.date} aria-label={t("Tanggal", "Date")} onChange={(e) => edit("expenses", i, { date: e.target.value })} /></td>
                      <td><input className="input" value={x.note} aria-label={t("Keterangan", "For")} onChange={(e) => edit("expenses", i, { note: e.target.value })} /></td>
                      <td className="num"><input className="input" inputMode="numeric" value={money(x.amount)} aria-label={t("Jumlah", "Amount")} onChange={(e) => edit("expenses", i, { amount: digits(e.target.value) })} /></td>
                    </Row>
                  ))}</tbody>
                </table></div>
              </>}
            </div>
          </div>
          <div className="btn-row">
            <button type="button" className="btn" disabled={unsure > 0} onClick={confirm}>{t("Benar, pakai ini", "Looks right, use this")} <Icon name="arrow" /></button>
            <button type="button" className="btn ghost" onClick={() => { setDraft(null); setSampleBank(null); }}>{t("Batal", "Cancel")}</button>
          </div>
          {unsure > 0 && <p className="small read-why">{t(`${unsure} baris masih bertanda !. Betulkan angkanya atau ketuk “Sudah benar”.`, `${unsure} ${unsure === 1 ? "row is" : "rows are"} still marked !. Correct it or tap “It's right”.`)}</p>}
        </section>
      )}
    </>
  );
}

function Row({ unsure, why, onOk, cols, children }: { unsure: boolean; why: string; onOk: () => void; cols: number; children: ReactNode }) {
  const { t } = useStore();
  return (
    <>
      <tr className={unsure ? "unsure" : undefined}>{children}</tr>
      {unsure && (
        <tr className="unsure-why"><td colSpan={cols}>
          <span className="mark" aria-hidden>!</span> {why || t("Belum yakin dengan baris ini.", "Not sure about this row.")}
          <button type="button" className="linkish" onClick={onOk}>{t("Sudah benar", "It's right")}</button>
        </td></tr>
      )}
    </>
  );
}
