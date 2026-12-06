"use client";
import Link from "next/link";
import { useState } from "react";
import { rp, useStore } from "@/lib/store";
import { isSale } from "@/lib/engine/read";
import { businessProfile, KUR_DOCUMENTS, SITE_VISIT } from "@/lib/engine/coach";
import { partnerActivity } from "@/lib/engine/partners";
import { kbliLine } from "@/lib/engine/kbli";
import { mapsLink } from "../map-pin";
import { businessTypeLabel, fixText, fixOrigin, Icon } from "../ui";

export default function Paket() {
  const { rec, profile, gates, imported, rows, fixes, resolutions, now, t, fmtDate, fmtStamp, done, toggleDone, book } = useStore();
  // Where each figure came from, named for the officer: an Excel cell or a line in the photographed book.
  const W = book
    ? { cells: t("Baris buku", "Book lines"), cell: t("Baris buku", "Book line"), the: t("buku", "the book"), name: t("Buku", "Book") }
    : { cells: t("Sel Excel", "Excel cells"), cell: t("Sel Excel", "Excel cell"), the: t("Excel", "the Excel"), name: "Excel" };
  const [full, setFull] = useState(false);
  const STATUS = { cocok: t("Cocok", "Matches"), selisih: t("Selisih", "Difference"), cek: t("Perlu dicek", "Worth a look"), menunggu: t("Belum bisa dicek", "Can't check yet") };

  if (!rec || !imported) {
    return (
      <>
        <h1 className="title">{t("Paket bukti penjualan", "Sales evidence pack")}</h1>
        <div className="empty-state">
          <b>{t("Paket dibuat dari catatan yang sudah dicocokkan", "The pack is built from matched records")}</b>
          <p>{t(
            "Impor rekap Excel atau foto buku dan mutasi rekening dulu, lalu cek setiap selisih. Paket ini hanya menyusun yang kamu catat, tidak menambah atau mengubah angka.",
            "Import your Excel recap or book photos and your bank statement first, then check every difference. The pack only organises what you recorded; it never adds or changes a number.")}</p>
          <div className="btn-row"><Link className="btn" href="/impor"><Icon name="upload" />{t("Impor sekarang", "Import now")}</Link></div>
        </div>
      </>
    );
  }

  const cash = rec.days.reduce((s, d) => s + d.cash, 0);
  const qris = rec.days.reduce((s, d) => s + d.qris, 0);
  const months = [...new Set(rec.days.map((d) => d.date.slice(0, 7)))].map((m) => {
    const ds = rec.days.filter((d) => d.date.startsWith(m));
    return { m, cash: ds.reduce((s, d) => s + d.cash, 0), qris: ds.reduce((s, d) => s + d.qris, 0), cocok: ds.filter((d) => d.status === "cocok").length, n: ds.length };
  });
  const cellsFor = (date: string) => rows.filter((r) => r.date === date && isSale(r)).map((r) => r.source.cell);
  const open = rec.flags.filter((f) => !resolutions[f.id]).length;
  const synthetic = /owner_recap_template|bank_statement_sample/.test(imported.excelFile + imported.bankFile);
  const name = profile.businessName || t("Usaha", "Business");
  const type = businessTypeLabel(t, profile.businessType);
  const partners = partnerActivity(profile.partners.filter((p) => p.name.trim()), imported.bank, rows);
  const cocok = rec.days.filter((d) => d.status === "cocok").length;
  type Check = { tone: "ok" | "warn"; text: string; href?: string; go?: string };
  const checks: Check[] = [
    { tone: "ok", text: t(`${cocok} dari ${rec.days.length} hari cocok dengan mutasi bank.`, `${cocok} of ${rec.days.length} days match the bank statement.`) },
    open > 0
      ? { tone: "warn", text: t(`${open} selisih belum dijelaskan. Di paket akan tertulis “belum dijelaskan”.`, `${open} ${open === 1 ? "difference is" : "differences are"} not explained. The pack will show “not explained”.`), href: "/cocokkan", go: t("Cek sekarang", "Check now") }
      : { tone: "ok", text: rec.flags.length ? t("Semua selisih sudah dijelaskan.", "Every difference is explained.") : t("Tidak ada selisih.", "No differences.") },
    ...(!profile.businessName.trim() ? [{ tone: "warn" as const, text: t("Nama usaha belum diisi. Paket tertulis “Usaha”.", "Business name is missing. The pack says “Business”."), href: "/kenalan", go: t("Isi di Kenalan", "Fill in on About") }] : []),
    ...(partners.length === 0 ? [{ tone: "warn" as const, text: t("Supplier atau pembeli belum diisi. Petugas biasanya menelepon salah satunya.", "No supplier or buyer yet. Officers usually phone one of them."), href: "/kenalan", go: t("Isi di Kenalan", "Fill in on About") }] : []),
    ...(fixes.length ? [{ tone: "ok" as const, text: t(`${fixes.length} perbaikan ${W.the} tercatat di paket.`, `${fixes.length} ${book ? "book" : "Excel"} ${fixes.length === 1 ? "fix is" : "fixes are"} recorded in the pack.`) }] : []),
    ...(synthetic ? [{ tone: "warn" as const, text: t("Ini data contoh. Impor file kamu sendiri sebelum dibawa ke bank.", "This is sample data. Import your own files before taking it to the bank."), href: "/impor", go: t("Impor", "Import") }] : []),
  ];
  const gaps = checks.filter((c) => c.tone === "warn").length;
  const bring = [
    { id: "pack-doc", title: t("Dokumen yang dibawa", "Documents to bring"), items: KUR_DOCUMENTS(t) },
    { id: "pack-visit", title: t("Siap-siap kunjungan petugas", "Getting ready for the officer's visit"), items: SITE_VISIT(t) },
  ];
  const FOUND = { both: t(`Bank dan ${W.the}`, `Bank and ${W.name}`), bank: t("Hanya di bank", "Bank only"), excel: t(`Hanya di ${W.the}`, `${W.name} only`) };

  return (
    <>
      <div className="no-print">
        <h1 className="title">{t("Paket bukti penjualan", "Sales evidence pack")}</h1>
        <section className="plan-band pack-band" aria-labelledby="pack-ready">
          <p className="plan-eyebrow" id="pack-ready">{t("Siap dibawa ke bank?", "Ready for the bank?")}</p>
          <p className="plan-date">{gaps === 0 ? t("Siap dicetak", "Ready to print")
            : t(`Hampir. ${gaps} hal lagi`, `Almost. ${gaps} ${gaps === 1 ? "thing" : "things"} left`)}</p>
          <ul className="read-checks pack-checks">
            {checks.map((c, k) => (
              <li key={k} className={c.tone}>
                <span className="mark" aria-hidden>{c.tone === "ok" ? <Icon name="check" /> : "!"}</span>
                <span><span className="sr">{c.tone === "ok" ? t("Beres: ", "OK: ") : t("Perlu dicek: ", "Check: ")}</span>{c.text}
                  {c.href && <> <Link href={c.href}>{c.go} <Icon name="arrow" /></Link></>}</span>
              </li>
            ))}
          </ul>
          <div className="plan-cal">
            <button type="button" className="btn on-nila" onClick={() => window.print()}><Icon name="print" />{t("Cetak atau simpan PDF", "Print or save as PDF")}</button>
            <p>{t("Paket hanya keluar dari HP ini kalau kamu sendiri yang menyimpan atau membagikannya.", "The pack only leaves this phone if you save or share it yourself.")}</p>
          </div>
        </section>
        <div className="pack-preview-head">
          <h2>{t("Pratinjau: yang dibaca petugas", "Preview: what the officer reads")}</h2>
          <p className="small">{book ? t("Setiap angka harian menunjuk ke baris di buku dan baris mutasi, jadi petugas bisa mengambil sampel dalam hitungan menit.",
            "Every daily figure points to its line in the book and its statement line, so the officer can sample it in minutes.")
            : t("Setiap angka harian menunjuk ke sel Excel dan baris mutasi, jadi petugas bisa mengambil sampel dalam hitungan menit.",
            "Every daily figure points to its Excel cell and statement line, so the officer can sample it in minutes.")}</p>
        </div>
      </div>

      <div className={`pack-paper${full ? " open" : ""}`} id="pack-paper">
        {synthetic && <span className="pack-stamp no-print" aria-hidden>{t("CONTOH", "SAMPLE")}</span>}
      <article aria-label={t("Isi paket", "Pack contents")}>
        <header className="pack-head">
          <div className="brand-line"><span>Jejak · {t("Paket bukti penjualan", "Sales evidence pack")}</span><span>{fmtDate(rec.days[0].date)}–{fmtDate(rec.days.at(-1)!.date, { day: "numeric", month: "short", year: "numeric" })}</span></div>
          <h2 className="title" style={{ marginTop: 8 }}>{name}</h2>
          <p className="small">{type}{profile.ownerName ? ` · ${t("Pemilik", "Owner")}: ${profile.ownerName}` : ""} · {t(`Berjalan ${profile.monthsOperating} bulan`, `Running for ${profile.monthsOperating} months`)}</p>
          {synthetic && <p className="small" style={{ color: "var(--merah)", fontWeight: 700 }}>{t("Contoh dengan data sintetis, bukan catatan usaha sungguhan.", "A sample with synthetic data, not real business records.")}</p>}
        </header>

        <div className="section">
          <h2>{t("Profil usaha", "Business profile")}</h2>
          <p style={{ maxWidth: "65ch" }}>{businessProfile({ businessType: type, ownerName: profile.ownerName || t("pemilik", "the owner"), monthsOperating: profile.monthsOperating, partners: profile.partners }, rec, t)}</p>
          {gates.nib && <p className="small" style={{ marginTop: 8 }}>{kbliLine(gates.kbli, t)}</p>}
          <div className="totals">
            <div><small>{t("Total penjualan", "Total sales")}</small><b>{rp(cash + qris)}</b></div>
            <div><small>{t("Tunai", "Cash")}</small><b>{rp(cash)}</b></div>
            <div><small>QRIS</small><b>{rp(qris)}</b></div>
          </div>
        </div>

        <div className="section">
          <h2>{t("Total per bulan", "Totals per month")}</h2>
          <table className="tbl">
            <thead><tr><th>{t("Bulan", "Month")}</th><th className="num">{t("Tunai", "Cash")}</th><th className="num">QRIS</th><th className="num">{t("Hari cocok", "Days matched")}</th></tr></thead>
            <tbody>{months.map((x) => (
              <tr key={x.m}><td>{fmtDate(x.m + "-01", { month: "long", year: "numeric" })}</td><td className="num">{rp(x.cash)}</td><td className="num">{rp(x.qris)}</td><td className="num">{x.cocok}/{x.n}</td></tr>
            ))}</tbody>
          </table>
        </div>

        <div className="section">
          <h2>{t("Penjualan harian dan buktinya", "Daily sales and their evidence")}</h2>
          <p className="small" style={{ marginBottom: 8 }}>{t(
            "QRIS cair H+1 kerja (Jumat–Minggu cair Senin) setelah potongan. Tunai disetor mingguan, jadi dicocokkan per minggu.",
            "QRIS is paid out the next working day (Friday–Sunday on Monday), net of the fee. Cash is deposited weekly, so it is matched per week.")}</p>
          <div className="tbl-wrap"><table className="tbl">
            <thead><tr><th>{t("Tanggal", "Date")}</th><th className="num">{t("Tunai", "Cash")}</th><th className="num">QRIS</th><th>{t("Baris mutasi", "Statement lines")}</th><th>{W.cells}</th><th>Status</th></tr></thead>
            <tbody>{rec.days.map((d) => (
              <tr key={d.date}>
                <td>{fmtDate(d.date)}</td>
                <td className="num">{rp(d.cash)}</td>
                <td className="num">{rp(d.qris)}</td>
                <td>{d.bank.map((b) => b.line).join(", ") || "—"}</td>
                <td>{cellsFor(d.date).join(", ")}</td>
                <td className={`st-${d.status}`}>{d.flags.length && d.flags.every((id) => resolutions[id]) ? t("Dijelaskan", "Explained") : STATUS[d.status]}</td>
              </tr>
            ))}</tbody>
          </table></div>
        </div>

        <div className="section">
          <h2>{t("Selisih dan penjelasan pemilik", "Differences and the owner's explanations")}</h2>
          {rec.flags.length === 0 ? <p>{t(`Tidak ada selisih antara ${W.the} dan mutasi rekening.`, `No differences between ${W.the} and the bank statement.`)}</p> : (
            <table className="tbl">
              <tbody>{rec.flags.map((f) => {
                const r = resolutions[f.id];
                return (
                  <tr key={f.id}>
                    <td><b>{f.title}</b><br /><span className="small">{f.detail}</span></td>
                    <td style={{ width: "40%" }}>{r
                      ? <>{r.kind === "betulkan" ? t(`${W.name} akan dibetulkan`, `${W.name} will be fixed`) : t("Penjelasan", "Explanation")}: {r.note || t("(tanpa catatan)", "(no note)")}<br /><span className="small">{t("Dicatat", "Recorded")} {fmtStamp(r.at)}</span></>
                      : <span style={{ color: "var(--merah)", fontWeight: 700 }}>{t("Belum dijelaskan", "Not explained")}</span>}</td>
                  </tr>
                );
              })}</tbody>
            </table>
          )}
        </div>

        {fixes.length > 0 && (
          <div className="section">
            <h2>{t(`Yang dibetulkan pemilik di ${W.the}`, `What the owner corrected in ${W.the}`)}</h2>
            <table className="tbl"><tbody>{fixes.map((f, i) => (
              <tr key={i}><td>{fixText(t, f)}</td><td className="small">{fixOrigin(t, f)}</td><td className="small">{fmtStamp(f.at)}</td></tr>
            ))}</tbody></table>
          </div>
        )}

        <div className="section">
          <h2>{t("Transaksi bukan usaha (disisihkan)", "Non-business transactions (set aside)")}</h2>
          <table className="tbl"><tbody>{rec.excluded.map((b) => (
            <tr key={b.line}><td>{fmtDate(b.date)}</td><td>{b.desc}</td><td className="num">{b.dir === "DB" ? "−" : ""}{rp(b.amount)}</td><td>{t("baris", "line")} {b.line}</td></tr>
          ))}</tbody></table>
        </div>

        <div className="section">
          <h2>{t("Supplier dan pembeli", "Suppliers and buyers")}</h2>
          {partners.length === 0 && <p className="small">{t("Belum diisi. Tambahkan di langkah Kenalan.", "Not filled in yet. Add them on the About step.")}</p>}
          {partners.length > 0 && <p className="small" style={{ marginBottom: 8 }}>{t(
            "Transaksi dengan setiap supplier dan pembeli, dicari dari nama mereka di mutasi rekening dan catatan pengeluaran. Petugas bisa menelepon mereka untuk memastikan.",
            "Transactions with each supplier and buyer, found by their name in the bank statement and the expense records. The officer can phone them to confirm.")}</p>}
          {partners.map(({ partner: p, txns, totalIn, totalOut }, i) => (
            <div className="partner-block" key={i}>
              <h3>{p.name} <span className="small">· {p.role === "supplier" ? "Supplier" : t("Pembeli", "Buyer")}{p.phone ? ` · ${p.phone}` : ""}</span></h3>
              {(p.address || p.lat != null) && <p className="small"><a href={mapsLink(p)} target="_blank" rel="noreferrer">{p.address || t("Lihat lokasi di peta", "See location on map")}</a></p>}
              <p className="small">{txns.length
                ? t(`${txns.length} transaksi`, `${txns.length} ${txns.length === 1 ? "transaction" : "transactions"}`) + (totalOut ? ` · ${t("dibayar", "paid out")} ${rp(totalOut)}` : "") + (totalIn ? ` · ${t("diterima", "received")} ${rp(totalIn)}` : "")
                : t(`Tidak ada transaksi atas nama ini di mutasi atau ${W.the}.`, `No transactions under this name in the statement or ${W.the}.`)}</p>
              {txns.length > 0 && (
                <div className="tbl-wrap"><table className="tbl">
                  <thead><tr><th>{t("Tanggal", "Date")}</th><th>{t("Keterangan", "Description")}</th><th className="num">{t("Nominal", "Amount")}</th><th>{t("Baris mutasi", "Statement line")}</th><th>{W.cell}</th><th>{t("Ditemukan di", "Found in")}</th></tr></thead>
                  <tbody>{txns.map((x, j) => (
                    <tr key={j}>
                      <td>{fmtDate(x.date)}</td>
                      <td>{x.desc}</td>
                      <td className="num">{x.dir === "out" ? "−" : "+"}{rp(x.amount)}</td>
                      <td>{x.bank?.line ?? "—"}</td>
                      <td>{x.excel ? `${x.excel.sheet} ${x.excel.cell}` : "—"}</td>
                      <td className={x.found === "both" ? undefined : "st-cek"}>{FOUND[x.found]}</td>
                    </tr>
                  ))}</tbody>
                </table></div>
              )}
            </div>
          ))}
        </div>

        <p className="small section">{t(
          `Disusun dari ${imported.excelFile} dan ${imported.bankFile}. Jejak hanya menyusun catatan pemilik; angka yang berubah hanya yang dibetulkan pemilik sendiri, tercantum di atas. Dokumen ini bukan penilaian kredit.`,
          `Built from ${imported.excelFile} and ${imported.bankFile}. Jejak only organises the owner's records; the only changed numbers are the owner's own corrections, listed above. This document is not a credit assessment.`)} {now && <>{t("Dicetak", "Printed")} {fmtStamp(now, { dateStyle: "long", timeStyle: "short" })}.</>}</p>
      </article>
        {!full && <div className="pack-fade no-print" aria-hidden />}
      </div>
      <div className="no-print pack-toggle">
        <button type="button" className="btn quiet" aria-expanded={full} aria-controls="pack-paper" onClick={() => setFull(!full)}>
          {full ? t("Ringkas pratinjau", "Collapse the preview") : t("Lihat seluruh paket", "See the whole pack")}
          <span className={`chev${full ? " up" : ""}`} aria-hidden>▾</span></button>
      </div>

      <section className="no-print plan-extra pack-more">
        <h2>{t("Bawa ke bank", "Take to the bank")}</h2>
        {bring.map((g) => {
          const ok = g.items.filter((_, i) => done[`${g.id}:${i}`]).length;
          return (
            <details className="plan-row" key={g.id}>
              <summary><span>{g.title}</span><span className={`tally${ok === g.items.length ? " fin" : ""}`}>{ok}/{g.items.length}</span></summary>
              <div><ul className="todo">{g.items.map((x, i) => {
                const id = `${g.id}:${i}`;
                return <li key={id} className={`check${done[id] ? " done" : ""}`}><label><input type="checkbox" checked={!!done[id]} onChange={() => toggleDone(id)} /> <span>{x}</span></label></li>;
              })}</ul></div>
            </details>
          );
        })}
      </section>
    </>
  );
}
