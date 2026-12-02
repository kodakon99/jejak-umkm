"use client";
// First visit: a welcome with what Jejak does, then the terms (what Jejak is, that it never promises
// a loan, where the owner's data goes, the owner's side of the deal) agreed before Start.
// Terms changed since the owner agreed: just the terms again. Also readable any time from the footer.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { TERMS_VERSION, useStore } from "@/lib/store";
import { RULES_VERSION } from "@/lib/engine/gates";
import { Icon } from "./ui";

const CONTACT = "riskifebiansyah8@gmail.com";

export function Terms() {
  const { t } = useStore();
  return (
    <>
      <div className="section">
        <h2>{t("Jejak untuk apa?", "What is Jejak for?")}</h2>
        <p>{t("Jejak membantu pemilik usaha kecil bersiap mengajukan KUR (Kredit Usaha Rakyat):",
          "Jejak helps small business owners get ready to apply for a government-backed small business loan:")}</p>
        <ul className="bullets">
          <li>{t("Cek apakah kamu sudah memenuhi syarat KUR dan praktik umum bank.", "Check whether you meet the loan requirements and common bank practice.")}</li>
          <li>{t("Dapat rencana langkah demi langkah untuk syarat yang belum terpenuhi.", "Get a step-by-step plan for the requirements you don't meet yet.")}</li>
          <li>{t("Cocokkan catatan penjualan di Excel dengan mutasi rekening bank.", "Match the sales records in your Excel with your bank statement.")}</li>
          <li>{t("Buat paket bukti penjualan untuk dibawa ke bank.", "Make a sales evidence pack to take to the bank.")}</li>
        </ul>
      </div>

      <div className="section">
        <h2>{t("Jejak tidak menjamin pinjaman kamu disetujui", "Jejak does not guarantee your loan will be approved")}</h2>
        <ul className="bullets">
          <li>{t("Keputusan selalu ada di bank. \"Siap\" di Jejak berarti persiapanmu lengkap, bukan berarti pasti disetujui.",
            "The decision is always the bank's. \"Ready\" in Jejak means your preparation is complete, not that you will be approved.")}</li>
          <li>{t("Jejak bukan bank, tidak bekerja sama dengan bank atau pemerintah mana pun, dan tidak mengirim pengajuan atas namamu.",
            "Jejak is not a bank, is not affiliated with any bank or government agency, and does not apply on your behalf.")}</li>
          <li>{t(`Syarat di Jejak diambil dari aturan KUR yang berlaku umum dan praktik bank yang paling ketat (versi aturan ${RULES_VERSION}). Aturan bisa berubah dan tiap bank bisa berbeda.`,
            `The requirements in Jejak come from the public government loan rules and the strictest common bank practice (rules version ${RULES_VERSION}). Rules can change and banks differ.`)}</li>
          <li>{t("Jejak bukan nasihat keuangan atau hukum. Jejak masih purwarupa dan bisa keliru: cek ulang hal penting dengan petugas bank.",
            "Jejak is not financial or legal advice. It is a prototype and can make mistakes: check anything important with a bank officer.")}</li>
        </ul>
      </div>

      <div className="section">
        <h2>{t("Data kamu", "Your data")}</h2>
        <ul className="bullets">
          <li>{t("Semua yang kamu isi dan unggah (profil, jawaban, file Excel, mutasi bank) dibaca dan disimpan di browser HP ini saja. Jejak tidak punya server yang menyimpannya.",
            "Everything you enter and upload (profile, answers, Excel file, bank statement) is read and stored in this phone's browser only. Jejak has no server that keeps it.")}</li>
          <li>{t("Data kamu tidak dikirim ke bank. Paket bukti hanya keluar kalau kamu sendiri mencetak atau membagikannya. Hanya ada dua pengecualian, keduanya hanya saat kamu memakainya:",
            "Your data is not sent to a bank. The evidence pack only leaves when you print or share it yourself. There are only two exceptions, both only when you use them:")}</li>
          <li>{t("Peta: kalau kamu membuka peta untuk alamat supplier atau pembeli, titik pin dan alamat yang kamu ketik dikirim ke Google Maps untuk mencari lokasinya. Kebijakan privasi Google berlaku untuk itu.",
            "The map: if you open the map for a supplier's or buyer's address, the pin and the address you type are sent to Google Maps to find the location. Google's privacy policy applies to that.")}</li>
          <li>{t("Tanya Jejak: kalau kamu mengetik pertanyaan sendiri di chat, pertanyaan itu dan ringkasan rencanamu dikirim ke Anthropic (pembuat AI Claude) untuk dijawab. Ringkasannya tanpa nama, nomor HP, alamat, atau baris mutasi bank, dan nomor pribadi di pertanyaanmu dihapus otomatis. Jejak tidak menyimpan chat. Maksimal 4 pertanyaan sehari. Jawaban siap pakai di chat tidak dikirim ke mana pun. Berlaku ",
            "Tanya Jejak: if you type your own question in the chat, that question and a summary of your plan are sent to Anthropic (the company behind the Claude AI) to answer. The summary has no names, phone numbers, addresses or bank-statement lines, and personal numbers in your question are removed automatically. Jejak doesn't store chats. Up to 4 questions a day. The ready-made answers in the chat aren't sent anywhere. Anthropic's ")}
            <a href="https://www.anthropic.com/legal/commercial-terms" target="_blank" rel="noreferrer">{t("syarat komersial", "commercial terms")}</a>{t(" dan ", " and ")}
            <a href="https://www.anthropic.com/legal/privacy" target="_blank" rel="noreferrer">{t("kebijakan privasi", "privacy policy")}</a>{t(" Anthropic.", " apply.")}</li>
          <li>{t("Siapa pun yang memakai HP ini bisa melihat datamu. Data hilang kalau kamu menghapus data browser atau ganti HP. Kamu bisa menghapusnya kapan saja dari halaman Syarat & privasi.",
            "Anyone using this phone can see your data. It is lost if you clear the browser's data or change phones. You can delete it any time from the Terms & privacy page.")}</li>
        </ul>
      </div>

      <div className="section">
        <h2>{t("Yang kamu setujui", "What you agree to")}</h2>
        <ul className="bullets">
          <li>{t("Mengisi informasi yang benar. Hasil Jejak hanya sebaik data yang kamu masukkan.", "To enter true information. Jejak's results are only as good as what you put in.")}</li>
          <li>{t("Tidak mengubah catatan untuk menyesatkan bank. Setiap perubahan di Excel dicatat di paket bukti.",
            "Not to change your records to mislead the bank. Every change to the Excel is listed in the evidence pack.")}</li>
          <li>{t("Minta izin dulu sebelum memasukkan nama dan nomor HP supplier, pembeli, atau data SLIK pasangan.",
            "To ask permission before entering a supplier's or buyer's name and phone number, or your spouse's SLIK details.")}</li>
          <li>{t("Jejak diberikan apa adanya. Tim proyek Jejak tidak bertanggung jawab atas keputusan bank atau kerugian dari memakai Jejak.",
            "Jejak is provided as is. The Jejak project team is not responsible for a bank's decision or for losses from using Jejak.")}</li>
          <li>{t("Syarat ini bisa berubah. Kalau berubah, kami minta persetujuanmu lagi.", "These terms can change. If they do, we'll ask you to agree again.")}</li>
        </ul>
      </div>

      <div className="section">
        <h2>{t("Siapa pembuat Jejak", "Who makes Jejak")}</h2>
        <ul className="bullets">
          <li>{t("Jejak adalah proyek capstone Columbia. Jejak bukan layanan resmi Columbia University.",
            "Jejak is a Columbia capstone project. It is not an official Columbia University service.")}</li>
          <li>{t("Pertanyaan atau permintaan soal datamu:", "Questions or requests about your data:")} <a href={`mailto:${CONTACT}`}>{CONTACT}</a></li>
        </ul>
      </div>
    </>
  );
}

// First visit: what Jejak does, the two points nobody should miss, then the terms before Start.
// review = opened again from the footer after agreeing: terms already ticked, and the button only
// goes back into the app, so the original agreement (time, version) is never re-saved.
export function Welcome({ review = false }: { review?: boolean }) {
  const { t, accept } = useStore();
  const [agreed, setAgreed] = useState(review); // agreed in the panel; saved only when Start is pressed
  const [slide, setSlide] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const slides = SLIDES(t);
  const n = slides.length;
  // Reduced-motion phones: start paused and jump instead of sliding.
  const [calm] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [paused, setPaused] = useState(calm);
  const [hover, setHover] = useState(false); // finger or mouse on the slides
  const [focus, setFocus] = useState(false); // keyboard inside the slides
  const [hidden, setHidden] = useState(false); // browser tab in the background
  // Loops both ways: Next on the last slide is the first again.
  const go = (i: number) => track.current?.scrollTo({ left: ((i + n) % n) * track.current.clientWidth, behavior: calm ? "auto" : "smooth" });

  useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);
  // Every 5 s; the countdown restarts whenever the slide changes, so a manual move gets a full 5 s too.
  useEffect(() => {
    if (paused || hover || focus || hidden) return;
    const id = setTimeout(() => {
      const el = track.current;
      el?.scrollTo({ left: ((slide + 1) % n) * el.clientWidth, behavior: calm ? "auto" : "smooth" });
    }, 5000);
    return () => clearTimeout(id);
  }, [slide, paused, hover, focus, hidden, n, calm]);

  return (
    <>
      <h1 className="welcome-title">Jejak</h1>
      <p className="sub">{t("Siapkan pengajuan KUR dengan catatan yang rapi dan cocok dengan bank.", "Get ready for your loan application with records that add up.")}</p>

      <section className="slides" aria-roledescription="carousel" aria-label={t("Fitur Jejak", "What Jejak does")}
        onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}
        onTouchStart={() => setHover(true)} onTouchEnd={() => setHover(false)}
        onFocus={() => setFocus(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setFocus(false); }}>
        {/* Moves every 5 s, but stops while touched, hovered or focused, and has a pause button (WCAG 2.2.2). */}
        <button type="button" className="slides-pause" aria-label={paused ? t("Putar slide", "Play slides") : t("Jeda slide", "Pause slides")} onClick={() => setPaused(!paused)}>
          <Icon name={paused ? "play" : "pause"} />
        </button>
        <div className="slides-track" ref={track} onScroll={(e) => setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
          {slides.map((s, i) => (
            <div className="slide" key={i} role="group" aria-roledescription="slide" aria-label={`${i + 1} / ${slides.length}`}>
              <s.Art />
              <h2>{s.title}</h2>
              <p>{s.line}</p>
            </div>
          ))}
        </div>
        <div className="slides-nav">
          <button type="button" className="btn quiet" onClick={() => go(slide - 1)}>{t("Kembali", "Back")}</button>
          <span className="dots">
            {slides.map((_, i) => (
              <button type="button" key={i} aria-label={t(`Slide ${i + 1}`, `Slide ${i + 1}`)} aria-current={i === slide ? "step" : undefined} onClick={() => go(i)} />
            ))}
          </span>
          <button type="button" className="btn quiet" onClick={() => go(slide + 1)}>{t("Lanjut", "Next")}</button>
        </div>
      </section>

      <ul className="key-points">
        <li><Icon name="info" />{t("Jejak membantu kamu bersiap; keputusan tetap di bank. Tidak ada jaminan disetujui.", "Jejak helps you prepare; the bank makes the decision. No approval is guaranteed.")}</li>
        <li><Icon name="check" />{t("Data kamu disimpan di HP ini saja dan tidak dikirim ke bank. Kalau kamu bertanya di Tanya Jejak, pertanyaanmu dan ringkasan rencana dikirim ke penyedia AI kami.",
          "Your data stays on this phone and isn't sent to a bank. If you use Tanya Jejak, your question and a plan summary go to our AI provider.")}</li>
      </ul>

      <TermsBox agreed={agreed} onAgree={() => setAgreed(true)} />
      <div className="btn-row">
        {review
          ? <Link className="btn" href="/kenalan">{t("Kembali ke Jejak", "Back to Jejak")} <Icon name="arrow" /></Link>
          : <button type="button" className="btn" disabled={!agreed} onClick={accept}>{t("Mulai", "Start")} <Icon name="arrow" /></button>}
      </div>
    </>
  );
}

// Agreed before, but the terms changed since: just the terms again, no slides.
export function TermsUpdated() {
  const { t, accept } = useStore();
  const [agreed, setAgreed] = useState(false);
  return (
    <>
      <h1 className="title">{t("Syarat kami berubah", "Our terms have changed")}</h1>
      <p className="sub">{t("Baca dan setujui versi baru untuk lanjut memakai Jejak. Datamu tetap aman di HP ini.", "Read and agree to the new version to keep using Jejak. Your data is still safe on this phone.")}</p>
      <TermsBox agreed={agreed} onAgree={() => setAgreed(true)} />
      <div className="btn-row">
        <button type="button" className="btn" disabled={!agreed} onClick={accept}>{t("Lanjutkan", "Continue")} <Icon name="arrow" /></button>
      </div>
    </>
  );
}

// The box above Start: opens the full terms; "agree" unlocks at the end of the text,
// or at once when it all fits on screen (big screens, small text).
function TermsBox({ agreed, onAgree }: { agreed: boolean; onAgree: () => void }) {
  const { t } = useStore();
  const dialog = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) setAtEnd(true); }, { root: body.current });
    if (end.current) seen.observe(end.current);
    return () => seen.disconnect();
  }, [open]);
  const close = () => { dialog.current?.close(); setOpen(false); };

  return (
    <div className={`terms-box${agreed ? " ok" : ""}`}>
      <div>
        <b>{agreed ? <><Icon name="check" />{t("Kamu sudah setuju dengan syarat & privasi", "You agreed to the terms & privacy")}</> : t("Syarat & privasi", "Terms & privacy")}</b>
        {!agreed && <p className="small">{t("Baca dan setujui sebelum mulai.", "Read and agree before you start.")}</p>}
      </div>
      <button type="button" className={agreed ? "linkish" : "btn ghost"} onClick={() => { setAtEnd(false); setOpen(true); }}>
        {agreed ? t("Baca lagi", "Read again") : t("Baca", "Read")}
      </button>

      <dialog ref={dialog} className="terms-sheet" onClose={() => setOpen(false)} aria-labelledby="terms-title">
        {open && (
          <>
            <div className="terms-head">
              <h2 id="terms-title">{t("Syarat & privasi", "Terms & privacy")}</h2>
              <button type="button" className="linkish" onClick={close}>{t("Tutup", "Close")}</button>
            </div>
            <div className="terms-body" ref={body}>
              <Terms />
              <p className="small" style={{ marginTop: 16 }}>{t(`Versi syarat ${TERMS_VERSION}`, `Terms version ${TERMS_VERSION}`)}</p>
              <div ref={end} style={{ height: 1 }} />
            </div>
            <div className="terms-foot">
              {!atEnd && <p className="small">{t("Gulir sampai bawah untuk menyetujui.", "Scroll to the end to agree.")}</p>}
              <button type="button" className="btn" disabled={!atEnd} onClick={() => { onAgree(); close(); }}>
                {t("Saya mengerti dan setuju", "I understand and agree")}
              </button>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}

const SLIDES = (t: (id: string, en: string) => string) => [
  { Art: ArtCheck, title: t("Tahu apakah kamu siap KUR", "Know if you're ready for the loan"),
    line: t("Jawab beberapa pertanyaan; kami cek setiap syarat KUR dan praktik umum bank.", "Answer a few questions; we check each loan requirement and common bank practice.") },
  { Art: ArtPlan, title: t("Tahu langkah berikutnya", "Know your next step"),
    line: t("Rencana dari data usahamu sendiri, lengkap dengan tanggal dan pengingat kalender.", "A plan built from your own business, with dates and calendar reminders.") },
  { Art: ArtMatch, title: t("Catatan yang cocok dengan bank", "Records that match the bank"),
    line: t("Kami bandingkan Excel dengan mutasi rekening per hari dan bantu membetulkan selisihnya.", "We compare your Excel with your bank statement day by day and help fix the differences.") },
  { Art: ArtPack, title: t("Bawa bukti yang jelas ke bank", "Bring clear proof to the bank"),
    line: t("Satu paket rapi berisi penjualan, mutasi, dan kontak supplier untuk petugas bank.", "One tidy pack of your sales, statement and supplier contacts for the bank officer.") },
];

// Line drawings in the same hand as the icon set (round strokes, no fill), indigo with one warm accent.
const Art = ({ children }: { children: React.ReactNode }) => (
  <svg className="art" viewBox="0 0 120 96" aria-hidden fill="none" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
);
function ArtCheck() {
  return <Art>
    <g stroke="var(--nila)"><path d="M38 14h44v74H38z" /><path d="M50 10h20v9H50z" /><path d="M58 36h16M58 54h16M58 72h12" /></g>
    <g stroke="var(--soga)"><path d="M45 36l3 3 5-6M45 54l3 3 5-6" /></g>
    <path d="M46 72h4" stroke="var(--kunyit)" />
  </Art>;
}
function ArtPlan() {
  return <Art>
    <g stroke="var(--nila)"><path d="M24 20h72v62H24zM24 34h72M42 14v10M78 14v10" /></g>
    <path d="M36 70c10-2 12-16 24-16s12 10 26-6" stroke="var(--soga)" strokeDasharray="1 6" />
    <g stroke="var(--kunyit)"><path d="M86 48V36M86 36l8 3-8 3" /></g>
  </Art>;
}
function ArtMatch() {
  return <Art>
    <g stroke="var(--nila)"><path d="M14 18h36v56H14zM22 30h20M22 40h20M22 50h14" /><path d="M70 22h36v56H70zM78 34h20M78 44h20M78 54h14" /></g>
    <g stroke="var(--soga)"><circle cx="60" cy="48" r="12" fill="var(--paper)" /><path d="M54 48l4 4 8-8" /></g>
  </Art>;
}
function ArtPack() {
  return <Art>
    <g stroke="var(--nila)"><path d="M18 30h30l6 8h48v44H18z" /><path d="M18 46h84" /></g>
    <g stroke="var(--soga)"><circle cx="78" cy="64" r="9" /><path d="M73 72l-3 12 8-4 8 4-3-12" /></g>
    <path d="M30 60h28M30 68h20" stroke="var(--kunyit)" />
  </Art>;
}
