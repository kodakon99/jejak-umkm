"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import type { Answers, GateResult } from "@/lib/engine/gates";
import { KBLI, kbliFits, kbliSuggest } from "@/lib/engine/kbli";
import { businessTypeLabel, Choice, Icon, Req, VERDICT, YES_NO } from "../ui";

const LONG = { day: "numeric", month: "long", year: "numeric" } as const;

export default function Cek() {
  const { gates: g, setGates, readiness, profile, t, fmtDate, ready } = useStore();
  const yn = (v: boolean) => (v ? "ya" : "tidak");
  const blocked = readiness.gates.filter((x) => x.status === "blokir").length;
  const caution = readiness.gates.filter((x) => x.status === "hati").length;
  const groups = { blokir: readiness.gates.filter((x) => x.status === "blokir"), hati: readiness.gates.filter((x) => x.status === "hati"), lulus: readiness.gates.filter((x) => x.status === "lulus") };
  const STATE_LABEL = { lulus: t("Lulus", "Pass"), hati: t("Hati-hati", "Caution"), blokir: t("Menghalangi", "Blocking") };
  const SLIK: [Answers["slikOwner"], string][] = [["bersih", t("Bersih", "Clean")], ["kol2", t("Pernah telat (kol 2+)", "Paid late (kol 2+)")], ["belum_cek", t("Belum tahu", "Don't know yet")]];
  const yesNo = YES_NO(t);
  const ONLINE: [Answers["onlineLoans"], string][] = [["tidak_ada", t("Tidak ada", "None")], ["lancar", t("Ada, lancar", "Yes, paid on time")], ["telat", t("Ada yang telat", "Yes, some are late")]];
  const PRODUCTIVE: [Answers["productiveLoans"], string][] = [["tidak_ada", t("Tidak ada", "None")], ["beberapa_kecil", t("Beberapa kecil", "A few small ones")], ["aktif_bank", t("Ada di bank", "Yes, at a bank")]];
  const passedLine = t(`${readiness.passed} dari ${readiness.gates.length} syarat lolos`, `${readiness.passed} of ${readiness.gates.length} requirements passed`);

  // The questions come first, one category at a time; the result sits below and updates live.
  const [step, setStep] = useState(1);
  const result = useRef<HTMLElement>(null);
  useEffect(() => {
    // Plan links (/cek#nib) open the legal step on the NIB question, on load or from a link on this page.
    if (!ready) return;
    const toNib = () => {
      if (location.hash !== "#nib") return;
      setStep(3);
      requestAnimationFrame(() => document.getElementById("nib")?.scrollIntoView({ block: "start" }));
    };
    toNib();
    addEventListener("hashchange", toNib);
    return () => removeEventListener("hashchange", toNib);
  }, [ready]);
  const go = (k: number) => {
    setStep(k);
    document.querySelector(".cek-card")?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const showResult = () => {
    const el = result.current;
    el?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    el?.focus({ preventScroll: true });
  };
  const STEPS = [t("Riwayat kredit", "Credit history"), t("Pinjaman berjalan", "Current loans"), t("Legalitas", "Legal standing"), t("Dokumen & jaminan", "Documents & collateral")];

  return (
    <>
      <section className="cek-card" aria-label={t("Pertanyaan", "Questions")}>
        <div className="cek-steps">
          <p className="cek-step-name"><span>{t(`Langkah ${step} dari 4`, `Step ${step} of 4`)}</span> {STEPS[step - 1]}</p>
          <div className="results-steps nila">
            {STEPS.map((name, k) => (
              <button key={name} type="button" className={k + 1 < step ? "seen" : k + 1 === step ? "now" : undefined}
                aria-label={`${k + 1}. ${name}`} aria-current={k + 1 === step ? "step" : undefined} onClick={() => go(k + 1)} />
            ))}
          </div>
        </div>
        <div className="section cek-qs">
          <div className="cek-pane" inert={step !== 1}>
            <p className="small"><Req /> {t("Semua pertanyaan wajib dijawab.", "All questions are required.")}</p>
        <div className="q">
          <fieldset>
            <legend>{t("Status SLIK kamu", "Your SLIK status")}</legend>
            <small>{t(
              "SLIK adalah catatan pinjaman kamu di OJK. Cek gratis di iDebKu (idebku.ojk.go.id). “Kol 2” artinya pernah telat bayar lebih dari 30 hari.",
              "SLIK is your credit record at OJK, Indonesia's financial regulator. Check it for free at iDebKu (idebku.ojk.go.id). “Kol 2” means a payment was more than 30 days late.")}</small>
            <Choice name="slikOwner" value={g.slikOwner} options={SLIK} onChange={(slikOwner) => setGates({ slikOwner })} />
          </fieldset>
          {g.slikOwner === "kol2" && (
            <label className="field">
              <span>{t("Bulan terakhir telat bayar", "Last month you paid late")}</span>
              <input className="input" type="month" value={g.slikOwnerBadUntil?.slice(0, 7) ?? ""} onChange={(e) => setGates({ slikOwnerBadUntil: e.target.value ? e.target.value + "-01" : undefined })} />
            </label>
          )}
        </div>

        <div className="q">
          <fieldset>
            <legend>{t("Sudah menikah?", "Are you married?")}</legend>
            <small>{t("Bank memeriksa SLIK pemohon dan pasangan.", "The bank checks the SLIK of both the applicant and the spouse.")}</small>
            <Choice name="hasSpouse" value={yn(g.hasSpouse)} options={yesNo} onChange={(v) => setGates({ hasSpouse: v === "ya" })} />
          </fieldset>
          {g.hasSpouse && (
            <fieldset className="field">
              <legend>{t("Status SLIK pasangan", "Your spouse's SLIK status")}</legend>
              <Choice name="slikSpouse" value={g.slikSpouse} options={SLIK} onChange={(slikSpouse) => setGates({ slikSpouse })} />
            </fieldset>
          )}
          {g.hasSpouse && g.slikSpouse === "kol2" && (
            <label className="field">
              <span>{t("Bulan terakhir pasangan telat bayar", "Last month your spouse paid late")}</span>
              <input className="input" type="month" value={g.slikSpouseBadUntil?.slice(0, 7) ?? ""} onChange={(e) => setGates({ slikSpouseBadUntil: e.target.value ? e.target.value + "-01" : undefined })} />
            </label>
          )}
        </div>

          </div>
          <div className="cek-pane" inert={step !== 2}>
        <div className="q"><fieldset>
          <legend>{t("Pinjol atau paylater", "Online loans or paylater")}</legend>
          <small>{t("Termasuk Shopee PayLater, Kredivo, Akulaku, dan sejenisnya. Semua tercatat di SLIK.", "Includes Shopee PayLater, Kredivo, Akulaku and similar. All of them show in SLIK.")}</small>
          <Choice name="online" value={g.onlineLoans} onChange={(onlineLoans) => setGates({ onlineLoans })}
            options={ONLINE} />
        </fieldset></div>

        <div className="q"><fieldset>
          <legend>{t("Pinjaman usaha lain", "Other business loans")}</legend>
          <small>{t("Kredit usaha di bank lain bisa menghalangi KUR. Koperasi tidak tercatat di SLIK.", "A business loan at another bank can block the loan. Cooperative loans don't show in SLIK.")}</small>
          <Choice name="productive" value={g.productiveLoans} onChange={(productiveLoans) => setGates({ productiveLoans })}
            options={PRODUCTIVE} />
        </fieldset></div>

          </div>
          <div className="cek-pane" inert={step !== 3}>
        <div className="q"><fieldset>
          <legend>{t("Pernah masuk Daftar Hitam Nasional (DHN)?", "Have you been on the National Blacklist (DHN)?")}</legend>
          <small>{t("Biasanya karena cek atau bilyet giro kosong.", "Usually because of a bounced cheque or giro.")}</small>
          <Choice name="dhn" value={yn(g.dhn)} options={yesNo} onChange={(v) => setGates({ dhn: v === "ya" })} />
        </fieldset></div>

        <div className="q"><fieldset>
          <legend>{t("Ada perkara aktif di pengadilan?", "Do you have an active court case?")}</legend>
          <small>{t("Bank mengecek lewat SIPP, sistem informasi perkara pengadilan.", "Banks check SIPP, the courts' case information system.")}</small>
          <Choice name="sipp" value={yn(g.sipp)} options={yesNo} onChange={(v) => setGates({ sipp: v === "ya" })} />
        </fieldset></div>

        <div className="q" id="nib" style={{ scrollMarginTop: 110 }}><fieldset>
          <legend>{t("Sudah punya NIB?", "Do you have an NIB?")}</legend>
          <small>{t("Nomor Induk Berusaha, izin usaha gratis dari oss.go.id.", "Nomor Induk Berusaha, a free business licence from oss.go.id.")}</small>
          <Choice name="nib" value={g.nib ? "ya" : "tidak"} options={[["ya", t("Sudah", "Yes")], ["tidak", t("Belum", "Not yet")]]} onChange={(v) => setGates({ nib: v === "ya" })} />
          {g.nib && (() => {
            const code = g.kbli ?? "";
            const k = KBLI[code];
            return (
              <label className="field">
                <span>{t("Kode KBLI di NIB kamu (5 angka)", "KBLI code on your NIB (5 digits)")}</span>
                <small>{t("Tercetak di NIB. Kalau ragu, cari di OSS.", "Printed on your NIB. Find it in OSS if unsure.")}</small>
                <input className="input" inputMode="numeric" maxLength={5} placeholder={t("5 angka", "5 digits")} value={code}
                  onChange={(e) => setGates({ kbli: e.target.value.replace(/\D/g, "").slice(0, 5) || undefined })} />
                {code.length < 5 && (() => {
                  // Same verified table as the plan's NIB step (lib/engine/kbli.ts), so the two never disagree.
                  const ks = kbliSuggest(profile.businessType);
                  const label = businessTypeLabel(t, profile.businessType);
                  return <small>{ks.length === 1
                    ? t(`Untuk ${label} biasanya ${ks[0].code}. Cek NIB kamu.`, `For a ${label} it's usually ${ks[0].code}. Check your NIB.`)
                    : ks.length > 1
                      ? t(`Untuk ${label} biasanya `, `For a ${label} it's usually `) + ks.map((k) => `${k.code} (${t(...k.when!)})`).join(t(" atau ", " or ")) + t(". Cek NIB kamu.", ". Check your NIB.")
                      : t("Cek kode yang tercetak di NIB kamu, atau cari di OSS.", "Check the code printed on your NIB, or search OSS.")}</small>;
                })()}
                {code.length === 5 && <small>{k ? `${k.title} (KBLI 2025)` : t("Tidak ada di daftar singkat kami. Cek judulnya di pencarian OSS.", "Not in our short list. Check the title in OSS search.")}</small>}
                {code.length === 5 && k && !kbliFits(code, profile.businessType) && (
                  <small className="warn">{t(
                    `Kode di NIB kamu untuk ${k.kind[0]}, tapi kamu memilih ${businessTypeLabel(t, profile.businessType)}. Bank bisa menanyakan ini.`,
                    `Your NIB code is for ${k.kind[1]}, but you chose ${businessTypeLabel(t, profile.businessType)}. The bank may ask about this.`)}</small>
                )}
              </label>
            );
          })()}
        </fieldset></div>

          </div>
          <div className="cek-pane" inert={step !== 4}>
        <div className="q">
          <label className="field" style={{ marginTop: 0 }}>
            <span>{t("Rekening koran tersedia berapa bulan?", "How many months of bank statements do you have?")}</span>
            <small>{t("Riwayat mutasi rekening tempat QRIS dan setoran tunai masuk. KUR minta 6 bulan.", "The statement history of the account your QRIS income and cash deposits go into. Banks ask for 6 months.")}</small>
            <input className="input" inputMode="numeric" value={g.statementMonths || ""} onChange={(e) => setGates({ statementMonths: Number(e.target.value.replace(/\D/g, "")) || 0 })} />
          </label>
        </div>

        <div className="q"><fieldset>
          <legend>{t("Punya aset tetap untuk jaminan?", "Do you have a fixed asset for collateral?")}</legend>
          <small>{t("Tanah, bangunan, atau kendaraan atas nama kamu. Hanya penting kalau pinjaman di atas Rp100 juta.", "Land, a building or a vehicle in your name. It only matters for loans above Rp100 million.")}</small>
          <Choice name="asset" value={yn(g.hasFixedAsset)} options={yesNo} onChange={(v) => setGates({ hasFixedAsset: v === "ya" })} />
        </fieldset></div>
          </div>
        </div>
        <div className="cek-foot">
          {step > 1 ? <button type="button" className="btn quiet" onClick={() => go(step - 1)}><Icon name="arrow" /> {t("Kembali", "Back")}</button> : <span />}
          {step < 4
            ? <button type="button" className="btn" onClick={() => go(step + 1)}>{t("Lanjut", "Next")} <Icon name="arrow" /></button>
            : <button type="button" className="btn" onClick={showResult}>{t("Lihat hasil", "See the result")} <Icon name="arrow" /></button>}
        </div>
      </section>

      <section className="cek-result" ref={result} tabIndex={-1} aria-label={t("Hasil kamu", "Your result")}>
      <h2 className="cek-result-title">{t("Hasil kamu", "Your result")}</h2>
      <div className={`lead ${blocked ? "merah" : ""}`}>
        <b>{readiness.percent}%</b>
        <span>{t("persiapan selesai", "of preparation done")}</span>
      </div>
      <p className="progress-line">
        <b>{passedLine}</b>
        {blocked > 0 && <span className="merah"> · {t(`${blocked} menghalangi`, `${blocked} blocking`)}</span>}
        {caution > 0 && <span> · {t(`${caution} perlu diperhatikan`, `${caution} need attention`)}</span>}
      </p>
      <p className="sub">{t(
        "Persentase ini menunjukkan persiapan kamu, bukan peluang disetujui. Satu syarat yang menghalangi tetap membuat pengajuan ditolak, sebagus apa pun usahanya.",
        "This percentage shows how far your preparation has come, not your chance of a yes. One blocking requirement still gets an application rejected, however good the business is.")}</p>

      <div className={`verdict ${readiness.overall}`} aria-live="polite">
        <h2>{VERDICT(t)[readiness.overall]}</h2>
        {readiness.overall === "belum_siap" && (
          <p>
            {readiness.readyDate
              ? <>{t("Paling cepat siap", "Ready at the earliest on")} <b>{fmtDate(readiness.readyDate, { day: "numeric", month: "long", year: "numeric" })}</b>{readiness.undatedBlockers ? t(", setelah syarat lain dibereskan", ", once the other requirements are fixed") : ""}.</>
              : t("Siap setelah syarat yang menghalangi dibereskan.", "Ready once the blocking requirements are fixed.")}
          </p>
        )}
        <p className="small">{t("Ini kesiapan menurut aturan penyaringan bank, bukan persetujuan. Keputusan tetap di bank.", "This is readiness under the banks' screening rules, not a loan decision. The decision stays with the bank.")}</p>
      </div>

      <div className="section">
        <h2>{t("Hasil per syarat", "Result per requirement")}</h2>
        <p className="small">{t("Diurutkan dari yang paling menentukan.", "Sorted from what matters most.")}</p>
        <nav className="results-score" aria-label={t("Ringkasan hasil", "Result summary")}>
          {(["blokir", "hati", "lulus"] as const).map((st) => (
            <a key={st} className={`tile ${st}`} href={`#hasil-${st}`}>
              <b>{groups[st].length}</b><span>{STATE_LABEL[st]}</span>
            </a>
          ))}
        </nav>

        {groups.blokir.length > 0 && <BlockerSlides gates={groups.blokir} label={STATE_LABEL.blokir} />}

        {groups.hati.length > 0 && (
          <section className="results-group" id="hasil-hati">
            <div className="results-head hati"><h3>{t("Perhatikan", "Keep an eye on")}</h3>
              {groups.hati.length > 1 && <span className="small swipe">{t("Geser", "Swipe")} <Icon name="arrow" /></span>}</div>
            <ul className="results-rail" aria-label={t("Syarat yang perlu diperhatikan", "Requirements to keep an eye on")} tabIndex={0}>
              {groups.hati.map((x) => (
                <li key={x.id}>
                  <h4>{x.label} <span className="sr">· {STATE_LABEL.hati}</span></h4>
                  <p>{x.reason}</p>
                  <div className="fix"><b>{t("Saran", "Tip")}</b>{x.advice}</div>
                  <Rule x={x} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {groups.lulus.length > 0 && (
          <section className="results-group" id="hasil-lulus">
            <div className="results-head lulus"><h3>{t("Sudah lolos", "Already passing")}</h3>
              <span className="small">{t("Ketuk untuk lihat alasannya", "Tap to see why")}</span></div>
            <ul className="results-pass">
              {groups.lulus.map((x) => (
                <li key={x.id}>
                  <details>
                    <summary><i className="mark lulus" aria-hidden />{x.label} <span className="sr">· {STATE_LABEL.lulus}</span></summary>
                    <p>{x.reason}</p>
                    <p className="small">{x.source}. {x.note}</p>
                  </details>
                </li>
              ))}
            </ul>
          </section>
        )}
        <p className="small" style={{ marginTop: 12 }}>{t(
          `Aturan versi ${readiness.rulesVersion}. Kalau aturan beda antar bank, kami pakai yang paling ketat.`,
          `Rules version ${readiness.rulesVersion}. Where banks differ, we use the strictest rule.`)}</p>
      </div>

      </section>

      <div className="btn-row">
        <Link className="btn ghost" href="/impor">{t("Impor catatan penjualan", "Import sales records")}</Link>
      </div>
    </>
  );
}

// "Where this rule comes from", folded away under each result.
function Rule({ x }: { x: GateResult }) {
  const { t } = useStore();
  return (
    <details className="rule">
      <summary>{t("Dasar aturan", "Where this rule comes from")}</summary>
      <div>{x.source}. {x.note}</div>
    </details>
  );
}

// "Bereskan dulu": one blocker at a time. Arrows, swipe or the step bar move between them,
// and the counter and bar always show where the owner is. Every slide stays in the DOM.
function BlockerSlides({ gates, label }: { gates: GateResult[]; label: string }) {
  const { t, fmtDate } = useStore();
  const track = useRef<HTMLOListElement>(null);
  const [at, setAt] = useState(0);
  const n = gates.length;
  const i = Math.min(at, n - 1);
  const go = (k: number) => {
    const el = track.current;
    if (!el) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: Math.max(0, Math.min(n - 1, k)) * el.clientWidth, behavior: calm ? "auto" : "smooth" });
  };
  return (
    <section className="results-group" id="hasil-blokir" aria-roledescription="carousel" aria-label={t("Syarat yang menghalangi", "Blocking requirements")}
      onKeyDown={(e) => { if (e.key === "ArrowRight") go(i + 1); if (e.key === "ArrowLeft") go(i - 1); }}>
      <div className="results-head blokir"><h3>{t("Bereskan dulu", "Fix these first")}</h3>
        {n > 1 && <span className="count" aria-live="polite">{t(`${i + 1} dari ${n}`, `${i + 1} of ${n}`)}</span>}</div>
      {n > 1 && (
        <div className="results-steps">
          {gates.map((x, k) => (
            <button key={x.id} type="button" className={k < i ? "seen" : k === i ? "now" : undefined}
              aria-label={`${k + 1}. ${x.label}`} aria-current={k === i ? "step" : undefined} onClick={() => go(k)} />
          ))}
        </div>
      )}
      <ol className="results-slides" ref={track} tabIndex={0}
        onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {gates.map((x, k) => (
          <li key={x.id} role="group" aria-roledescription="slide" aria-label={`${k + 1} / ${n}`}>
            <span className="num" aria-hidden>{k + 1}</span>
            <h4>{x.label} <span className="sr">· {label}</span></h4>
            <p>{x.reason}</p>
            <div className="fix"><b>{t("Cara membereskan", "How to fix it")}</b>{x.advice}</div>
            <div className="meta">
              <span className="date">{x.readyDate
                ? t(`Paling cepat lolos ${fmtDate(x.readyDate, LONG)}`, `Can pass from ${fmtDate(x.readyDate, LONG)}`)
                : t("Bisa mulai hari ini", "You can start today")}</span>
              <Rule x={x} />
            </div>
          </li>
        ))}
      </ol>
      {n > 1 && (
        <div className="results-arrows">
          <button type="button" className="btn quiet" disabled={i === 0} onClick={() => go(i - 1)}>
            <Icon name="arrow" /> {t("Sebelumnya", "Previous")}</button>
          {i < n - 1
            ? <button type="button" className="btn" onClick={() => go(i + 1)}>{t("Berikutnya", "Next")} <Icon name="arrow" /></button>
            : <Link className="btn" href="/rencana">{t("Lihat rencana", "See your plan")} <Icon name="arrow" /></Link>}
        </div>
      )}
    </section>
  );
}
