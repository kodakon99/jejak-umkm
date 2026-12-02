"use client";
// Landing: the page asks first. Three statements the owner confirms with a tap, then the CTA answers them.
// Taps only steer the copy; they are never saved and never block the way in.
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useStore } from "@/lib/store";
import { Icon, LANGS } from "./ui";

// Demo month for "contoh · Warung Bu Rina", Oct 2026 (the 1st is a Thursday).
const SELISIH = [10, 27];
const CEK = [18];
const DOW: [string, string][] = [["Kam", "Thu"], ["Jum", "Fri"], ["Sab", "Sat"], ["Min", "Sun"], ["Sen", "Mon"], ["Sel", "Tue"], ["Rab", "Wed"]];
// Month names for the 6-month tracks, starting this month (Desember 2026 in the example).
const MONTHS: [string, string][] = [["Des", "Dec"], ["Jan", "Jan"], ["Feb", "Feb"], ["Mar", "Mar"], ["Apr", "Apr"], ["Mei", "May"], ["Jun", "Jun"]];

export default function Landing() {
  const { t, lang, setLang } = useStore();
  const [yes, setYes] = useState([false, false, false]);
  const [fixed, setFixed] = useState(false); // the demo day card's one-tap fix; never saved
  const n = yes.filter(Boolean).length;
  const mon = (i: number) => t(...MONTHS[i]);
  // The month tracks fill in once when the band scrolls into view. They render filled by default;
  // only a motion-OK browser with the band still off-screen arms the start state.
  const tracks = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<"" | "armed" | "played">("");
  useEffect(() => {
    const el = tracks.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    if (el.getBoundingClientRect().top < innerHeight) return; // already on screen: leave it static
    setPhase("armed");
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setPhase("played");
      io.disconnect();
    }, { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const at = (i: number) => ({ "--i": i }) as CSSProperties;
  const rows = [
    t("Aku mau ajukan KUR, tapi nggak tahu syarat mana yang belum kupenuhi", "I want a loan, but I don't know what's blocking my approval"),
    t("Rekap Excel-ku sering nggak cocok sama mutasi rekening", "My Excel recap often doesn't match my bank statement"),
    t("Proses KUR itu ribet. Aku butuh yang menuntun dari awal sampai siap ke bank", "The loan process is confusing. I need someone to guide me from start to bank-ready"),
  ];
  // What Jejak gives for each pain, shown under a row once it is tapped.
  const answers = [
    t("Jejak cek syarat satu per satu dan bilang mana yang menghalangi.", "Jejak checks each requirement and tells you which one is blocking you."),
    t("Jejak tunjukkan sel Excel dan baris mutasi yang beda, plus saran angkanya.", "Jejak shows the Excel cell and statement line that differ, plus the right figure."),
    t("Jejak menuntunmu dari cek syarat, rencana bertanggal, sampai paket bukti siap dibawa ke bank, tanpa bolak-balik dan tanpa menebak. Bingung di tengah jalan? Tanya Jejak kapan saja.",
      "Jejak guides you from the requirement check, to a dated plan, to an evidence pack ready for the bank, with no back-and-forth and no guessing. Stuck along the way? Ask Jejak any time."),
  ];
  const saves = [
    [t("Mencocokkan Excel dengan mutasi baris per baris, sendiri", "Matching your Excel against the statement line by line, alone"),
      t("Jejak mencocokkan semua hari sekaligus; kamu cek yang beda saja", "Jejak matches every day at once; you only check what differs")],
    [t("Baru tahu ada syarat yang kurang setelah ke bank", "Finding out a requirement is missing only at the bank"),
      t("Tahu syarat yang kurang dari HP, sebelum berangkat", "Knowing what's missing from your phone, before you go")],
    [t("Ditolak, lalu menunggu 6 bulan", "Getting rejected, then waiting 6 months"),
      t("Bereskan dulu, ajukan saat siap", "Fixing it first, applying when you're ready")],
    [t("Petugas mengecek buktimu satu per satu", "The officer checking your proof item by item"),
      t("Tiap angka di paket bukti ada sumbernya, jadi petugas bisa mengecek dalam hitungan menit", "Every figure in the pack shows its source, so the officer can check it in minutes")],
  ];
  const nudge = [
    t("Ketuk yang cocok denganmu.", "Tap the ones that fit you."),
    t("Dua lagi, lalu kita mulai.", "Two more, then we start."),
    t("Satu lagi, lalu kita mulai.", "One more, then we start."),
    t("Jejak dibuat untuk kamu.", "Jejak was made for you."),
  ][n];
  const cta = (
    <Link className="landing-go" href="/kenalan">
      {t("Cek kesiapan KUR-ku", "Check my loan readiness")} <Icon name="arrow" />
    </Link>
  );

  return (
    <div className="landing">
      <header className="landing-top">
        <span className="landing-mark">Jejak</span>
        <span className="landing-count">{t(`${n} dari 3 terjawab`, `${n} of 3 answered`)}</span>
        <div className="lang" role="group" aria-label={t("Bahasa", "Language")}>
          {LANGS.map(([code, short, name]) => (
            <button key={code} type="button" lang={code} aria-label={name} aria-pressed={lang === code} onClick={() => setLang(code)}>{short}</button>
          ))}
        </div>
      </header>

      <main>
        <section className="landing-hero">
          <h1>{t("Ini kamu, kan?", "Is this you?")}</h1>
          <p className="landing-lede">{t("Ketuk yang kamu alami. Kalau ada yang iya, Jejak dibuat untuk kamu.",
            "Tap what you've been through. If any of it is you, Jejak was made for you.")}</p>
          <ol className="landing-ask">
            {rows.map((r, i) => (
              <li key={i}>
                <button type="button" aria-pressed={yes[i]} onClick={() => setYes(yes.map((v, j) => (j === i ? !v : v)))}>
                  <span className="n">0{i + 1}</span>
                  <span className="s">{r}</span>
                  <span className="yes">{t("Iya", "Yes")}{yes[i] && <Icon name="check" />}</span>
                </button>
                {yes[i] && <p className="landing-answer">{answers[i]}</p>}
              </li>
            ))}
          </ol>
          <p className="landing-warn">{t("Ditolak bank artinya menunggu 6 bulan. Cek dulu di sini.", "A loan rejection means waiting 6 months. Check here first.")}</p>
          {/* Sticky to the bottom while the hero is on screen, then leaves with it. */}
          <div className={`landing-cta${n === 3 ? " done" : ""}`}>
            <p aria-live="polite" key={n === 3 ? "done" : "ask"}>{nudge}</p>
            {cta}
          </div>
        </section>

        <section className="landing-why">
          <div className="landing-why-head">
            <h2>{t("Kenapa cek dulu?", "Why check first?")}</h2>
            <p className="landing-big">{t("6 bulan", "6 months")}<span>{t("menunggu kalau pengajuanmu ditolak.", "of waiting if your application is rejected.")}</span></p>
          </div>
          <div>
            <p className="copy">{t("Jejak memeriksa syarat KUR satu per satu, seperti cara bank menyaringnya. Kalau ada yang belum lolos, kamu tahu syarat mana, apa langkahnya, dan kapan bisa siap, sebelum datang ke bank.",
              "Jejak checks the loan requirements one by one, the way the bank screens them. If one isn't met yet, you learn which one, what to do, and when you can be ready, before you go to the bank.")}</p>
          </div>
          <div className={`landing-tracks ${phase}`} ref={tracks}>
            <div>
              <h3>{t("Tanpa cek dulu", "Without checking first")}</h3>
              <ol className="landing-months">
                <li className="no" style={at(0)}>{mon(0)}<b>{t("Ditolak", "Rejected")}</b></li>
                {[1, 2, 3, 4, 5].map((m) => <li key={m} className="wait" style={at(m)}>{mon(m)}<b aria-hidden="true">–</b></li>)}
                <li className="wait" style={at(6)}>{mon(6)}<b>{t("Ajukan lagi", "Apply again")}</b></li>
              </ol>
            </div>
            <div>
              <h3>{t("Dengan Jejak", "With Jejak")}</h3>
              <ol className="landing-months later">
                <li className="fix" style={at(0)}>{mon(0)}<b>{t("Cek & bereskan", "Check & fix")}</b></li>
                <li className="go" style={at(1)}>{mon(0)}<b>{t("Ajukan", "Apply")}</b></li>
                {[1, 2, 3, 4, 5].map((m) => <li key={m} className="free" style={at(3)}>{mon(m)}</li>)}
              </ol>
            </div>
            <p className="landing-note">{t("Contoh. ", "Example. ")}<b>{t("Enam bulan usahamu tetap jalan", "Six months your business keeps moving")}</b>{t(", bukan menunggu.", ", not waiting.")}</p>
          </div>
        </section>

        <section className="landing-save">
          <h2>{t("Hemat waktu, hemat tenaga", "Save time and effort")}</h2>
          <div className="landing-panels">
            <div className="landing-panel without">
              <h3>{t("Tanpa Jejak", "Without Jejak")}</h3>
              <ul>{saves.map(([without], i) => <li key={i}><i className="ic"><Icon name="x" /></i><span>{without}</span></li>)}</ul>
            </div>
            <div className="landing-panel with">
              <h3>{t("Dengan Jejak", "With Jejak")}</h3>
              <ul>{saves.map(([, withJ], i) => <li key={i}><i className="ic"><Icon name="check" /></i><span>{withJ}</span></li>)}</ul>
            </div>
          </div>
        </section>

        <section className="landing-how">
          <h2>{t("Cara kerjanya", "How it works")}</h2>
          <p className="landing-sublede">{t("Empat langkah, satu jejak. Jejak menuntunmu dari cek syarat sampai paket bukti di tangan.",
            "Four steps, one trail. Jejak guides you from the requirement check to an evidence pack in hand.")}</p>
          <ol className="landing-chapters">
            <li>
              <span className="landing-dot">1</span>
              <div className="landing-chapter">
                <div>
                  <h3>{t("Cek syarat KUR", "Check the loan requirements")}</h3>
                  <p>{t("Jawab beberapa pertanyaan soal usahamu. Tiap syarat lolos atau belum, lengkap dengan sumber aturannya.",
                    "Answer a few questions about your business. Each requirement passes or doesn't yet, with the rule it comes from.")}</p>
                </div>
                <div className="landing-vis">
                  <span className="landing-tag">{t("Contoh hasil cek", "Example check")}</span>
                  <ul className="landing-gates">
                    {([["SLIK (kamu)", "SLIK (you)", true], ["Pinjol & paylater", "Online loans & paylater", true], ["Legalitas usaha (NIB)", "Business licence (NIB)", false], ["Lama usaha", "Time in business", true]] as const).map(([id, en, ok]) => (
                      <li key={id} className={ok ? "ok" : "no"}><i className="mark" />{t(id, en)}<b>{ok ? t("Lolos", "Passes") : t("Belum", "Not yet")}</b></li>
                    ))}
                  </ul>
                </div>
              </div>
            </li>
            <li>
              <span className="landing-dot">2</span>
              <div className="landing-chapter">
                <div>
                  <h3>{t("Dapat rencana dengan tanggal", "Get a plan with dates")}</h3>
                  <p>{t("Kalau ada syarat yang belum lolos, Jejak menyusun langkahnya satu per satu, lengkap dengan tanggal paling cepat kamu bisa mengajukan. Bisa ditambah ke kalender HP.",
                    "If a requirement isn't met yet, Jejak lays out the steps one by one, with the earliest date you can apply. You can add them to your phone's calendar.")}</p>
                </div>
                <div className="landing-vis">
                  <span className="landing-tag">{t("Contoh rencana", "Example plan")}</span>
                  <div className="next">
                    <div className="when">{t("Mulai hari ini", "Start today")}</div>
                    <h4>{t("Legalitas usaha (NIB)", "Business licence (NIB)")}</h4>
                    <p>{t("Belum punya NIB. Daftar NIB gratis di oss.go.id. Biasanya selesai dalam sehari.",
                      "You don't have an NIB yet. Register for an NIB for free at oss.go.id. It usually takes a day.")}</p>
                    <p className="landing-apply"><Icon name="clock" />{t("Ajukan KUR · paling cepat 2 Desember 2026", "Apply for the loan · earliest 2 December 2026")}</p>
                  </div>
                </div>
              </div>
            </li>
            <li>
              <span className="landing-dot">3</span>
              <div className="landing-chapter wide">
                <div>
                  <h3>{t("Cocokkan Excel dengan mutasi bank", "Match your Excel with your bank statement")}</h3>
                  <p>{t("Jejak mencocokkan tiap hari. Kalau ada yang beda, kamu lihat persis sel Excel dan baris mutasi mana, dan dapat saran angka yang benar dari data bank.",
                    "Jejak matches every day. When something differs, you see exactly which Excel cell and statement line, and get the right figure suggested from the bank's data.")}</p>
                </div>
                <div className="landing-vis landing-match">
                  <span className="landing-tag">{t("Contoh · Warung Bu Rina, Oktober 2026", "Example · Warung Bu Rina, October 2026")}</span>
                  <figure className="landing-month">
                    <figcaption><b>{fixed ? 29 : 28}/31</b> {t("hari cocok dengan bank", "days match the bank")}</figcaption>
                    <div className="month" aria-hidden="true">
                      {DOW.map(([id, en]) => <span className="dow" key={id}>{t(id, en)}</span>)}
                      {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => {
                        const state = d === 10 ? (fixed ? "cocok" : "selisih") : SELISIH.includes(d) ? "selisih" : CEK.includes(d) ? "cek" : "cocok";
                        return <span key={d} className={`cell ${state}${d === 10 ? " picked" : ""}`}>{d}</span>;
                      })}
                    </div>
                  </figure>
                  <article className="day landing-day" aria-live="polite">
                    <div className="day-head">
                      <h4>{t("Sabtu, 10 Oktober", "Saturday, 10 October")}</h4>
                      <span className="small">{fixed ? t("cocok dengan bank", "matches the bank") : t("ada selisih", "has a difference")}</span>
                    </div>
                    <div className={`flag ${fixed ? "done" : "selisih"}`}>
                      <h5><Icon name={fixed ? "check" : "alert"} />{fixed
                        ? t("Sudah dibetulkan: C13 jadi Rp175.000", "Fixed: C13 is now Rp175.000")
                        : t("QRIS 10 Okt beda dengan bank", "QRIS for 10 Oct differs from the bank")}</h5>
                      <p>{fixed
                        ? t("Excel sekarang Rp175.000, sama dengan yang dicairkan bank sebelum potongan 0,7%.", "Excel now says Rp175.000, the same as the bank's payout before the 0.7% fee.")
                        : t("Di Excel Rp125.000, bank mencairkan Rp173.775 (setara Rp175.000 sebelum potongan 0,7%).",
                          "Excel says Rp125.000; the bank paid out Rp173.775 (Rp175.000 before the 0.7% fee).")}</p>
                      <div className="src">
                        <span><Icon name="file" />{t("Penjualan Harian C13", "Daily Sales C13")}</span>
                        <span><Icon name="bank" />{t("Mutasi baris 13", "Statement line 13")}</span>
                      </div>
                      {fixed ? (
                        <p className="small" style={{ marginTop: 12 }}>
                          {t("Hari ini sekarang terisi cokelat. ", "This day is now filled brown. ")}
                          <button type="button" className="linkish" onClick={() => setFixed(false)}>{t("Ulangi contoh", "Replay the example")}</button>
                        </p>
                      ) : (
                        <div className="suggest">
                          <b>{t("Saran: ubah Penjualan Harian C13 dari Rp125.000 jadi Rp175.000.", "Suggestion: change Daily Sales C13 from Rp125.000 to Rp175.000.")}</b>
                          <p className="small">{t("Dari mutasi baris 13: bank mencairkan Rp173.775, ditambah potongan QRIS 0,7%.", "From statement line 13: the bank paid out Rp173.775, plus the 0.7% QRIS fee.")}</p>
                          <div className="btn-row">
                            <button type="button" className="btn" onClick={() => setFixed(true)}>{t("Terapkan", "Apply")}</button>
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                </div>
              </div>
            </li>
            <li>
              <span className="landing-dot">4</span>
              <div className="landing-chapter">
                <div>
                  <h3>{t("Bawa paket bukti ke bank", "Take the evidence pack to the bank")}</h3>
                  <p>{t("Tiap angka menunjuk sel Excel atau baris mutasinya, jadi petugas bisa memeriksa dalam hitungan menit.",
                    "Every figure points to its Excel cell or statement line, so an officer can check it in minutes.")}</p>
                </div>
                <div className="landing-vis">
                  <span className="landing-tag">{t("Contoh paket bukti", "Example evidence pack")}</span>
                  <div className="landing-sheet">
                    <h4>{t("Paket bukti penjualan", "Sales evidence pack")}</h4>
                    <p className="meta">{t("Warung Bu Rina · Oktober 2026", "Warung Bu Rina · October 2026")}</p>
                    <ul>
                      <li>{t("Sab 10 Okt · QRIS", "Sat 10 Oct · QRIS")}<b>Rp175.000</b><span>C13 · {t("baris", "line")} 13</span></li>
                      <li>{t("Sen 12 Okt · QRIS", "Mon 12 Oct · QRIS")}<b>Rp212.000</b><span>C15 · {t("baris", "line")} 14</span></li>
                      <li>{t("Minggu 5–11 Okt · tunai", "Week 5–11 Oct · cash")}<b>Rp6.840.000</b><span>D5–D11 · {t("baris", "line")} 15</span></li>
                    </ul>
                    <span className="landing-stamp">{t("29/31 hari cocok dengan bank", "29/31 days match the bank")}</span>
                  </div>
                </div>
              </div>
            </li>
          </ol>
        </section>

        <section className="landing-promise">
          <h2>{t("Yang perlu kamu tahu", "What you should know")}</h2>
          <ul className="landing-rows">
            <li><Icon name="bank" /><h3>{t("Keputusan tetap di bank", "The bank decides")}</h3>
              <p>{t("Jejak membantu kamu bersiap. Tidak ada jaminan disetujui.", "Jejak helps you prepare. Approval is never guaranteed.")}</p></li>
            <li><Icon name="phone" /><h3>{t("Datamu di HP ini", "Your data stays on this phone")}</h3>
              <p>{t("Tidak dikirim ke bank. Pengecualian hanya saat kamu memakai peta alamat atau Tanya Jejak.", "It isn't sent to a bank. The only exceptions are when you use the address map or Tanya Jejak.")}</p></li>
            <li><Icon name="info" /><h3>{t("Purwarupa capstone", "A capstone prototype")}</h3>
              <p>{t("Proyek capstone Columbia, bukan bank dan bukan layanan resmi.", "A Columbia capstone project, not a bank and not an official service.")} <Link href="/syarat">{t("Syarat & privasi", "Terms & privacy")}</Link></p></li>
          </ul>
        </section>

        <section className="landing-close">
          <h2>{t("Siap cek?", "Ready to check?")}</h2>
          <p>{t("Sekitar lima menit untuk tahu posisimu, dan berhari-hari lebih sedikit mencocokkan sendiri.", "About five minutes to know where you stand, and days less matching by hand.")}</p>
          {cta}
        </section>
      </main>

    </div>
  );
}
