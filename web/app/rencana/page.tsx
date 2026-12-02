"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { actionPlan, dueDate, timeline, visitPrep, IF_REJECTED, type Item, type Link as Go, type Phase, type Step } from "@/lib/engine/coach";
import { toIcs, type CalEvent } from "@/lib/engine/calendar";
import { Icon, usePlanContext } from "../ui";

const long = { day: "numeric", month: "long", year: "numeric" } as const;
const short = { day: "numeric", month: "short" } as const;

export default function Rencana() {
  const { readiness, t, fmtDate, now, done, ready } = useStore();
  const ctx = usePlanContext();
  const steps = actionPlan(readiness, ctx);
  const visit = visitPrep(ctx);
  const plan = timeline(steps, ctx);
  const ids = (items: Item[]) => items.filter((x) => x.id).map((x) => x.id!);
  const count = (items: Item[]) => { const all = ids(items); return { n: all.length, ok: all.filter((id) => done[id]).length }; };
  const checkable = ids([...steps.flatMap((s) => s.todo), ...visit.todo]);
  const ticked = checkable.filter((id) => done[id]).length;
  const finished = (s: Step) => { const c = count(s.todo); return c.n > 0 && c.ok === c.n; };
  const day = (iso: string) => fmtDate(iso, short);

  // Calendar: one all-day event per unfinished step with a date, plus the earliest apply date.
  const events: CalEvent[] = steps.flatMap((s) => {
    const due = dueDate(s, ctx);
    if (!due || finished(s)) return [];
    const left = s.todo.filter((x) => x.id && !done[x.id]).map((x) => `- ${x.text}`);
    return [{
      uid: s.gate.id, date: due, title: `Jejak: ${s.gate.label}`,
      description: [s.when ? t("Mulai tanggal ini syarat ini bisa lolos. Perbarui jawabanmu di Jejak.", "From this date this requirement can pass. Update your answers in Jejak.")
        : t("Target selesai hari ini.", "Target to finish today."), ...left].join("\n"),
    }];
  });
  if (plan.applyFrom) events.push({ uid: "apply", date: plan.applyFrom, title: t("Jejak: Ajukan KUR", "Jejak: Apply for the loan"),
    description: t("Buka Jejak dan cek ulang kesiapan sebelum ke bank.", "Open Jejak and re-check your readiness before going to the bank.") });
  const downloadIcs = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([toIcs(events, now ?? new Date().toISOString())], { type: "text/calendar" }));
    a.download = "jejak-rencana-kur.ics";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  // ---------- carousel: one step at a time ----------
  const track = useRef<HTMLOListElement>(null);
  const [at, setAt] = useState(0);
  const n = steps.length;
  const i = Math.min(at, Math.max(0, n - 1));
  const firstOpen = Math.max(0, steps.findIndex((s) => !finished(s)));
  const go = (k: number, instant = false) => {
    const el = track.current;
    if (!el) return;
    const calm = instant || matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: Math.max(0, Math.min(n - 1, k)) * el.clientWidth, behavior: calm ? "auto" : "smooth" });
  };
  // Open on the first step that still has to-dos, once the saved ticks are loaded.
  const opened = useRef(false);
  useEffect(() => {
    if (!ready || opened.current) return;
    opened.current = true;
    go(firstOpen, true);
  });

  const phaseOf = (s: Step) => plan.phases.findIndex((p) => p.steps.includes(s));
  const phaseName = (p: Phase) =>
    p.kind === "week" ? t("Minggu ini", "This week")
    : p.kind === "month" ? t("Dalam sebulan", "Within a month")
    : p.kind === "later" ? fmtDate(p.until!, { month: "short", year: "numeric" })
    : t("Belum ada tanggal", "No date yet");
  const phaseSub = (p: Phase) => {
    const k = t(`${p.steps.length} langkah`, `${p.steps.length} ${p.steps.length === 1 ? "step" : "steps"}`);
    return p.kind === "week" || p.kind === "month" ? [`${t("s/d", "by")} ${day(p.until!)}`, k] : [k];
  };
  const cur = steps[i];
  const curPhase = cur ? phaseOf(cur) : -1;
  const nextOpen = steps.findIndex((s, k) => k > i && !finished(s));
  const stepDate = (s: Step) => {
    const due = dueDate(s, ctx);
    return s.when ? t(`Paling cepat lolos ${fmtDate(s.when, long)}`, `Can pass from ${fmtDate(s.when, long)}`)
      : due && due > ctx.today ? t(`Target selesai ${fmtDate(due, long)}`, `Aim to finish by ${fmtDate(due, long)}`)
      : s.urgent ? t("Bisa mulai hari ini", "You can start today")
      : t("Disarankan sebelum mengajukan", "Recommended before you apply");
  };
  const waitingOn = plan.phases.find((p) => p.kind === "open")?.steps.filter((s) => s.urgent).map((s) => s.gate.label) ?? [];
  const visitCount = count(visit.todo);

  return (
    <>
      <h1 className="title">{t("Rencana kamu", "Your plan")}</h1>

      <section className="plan-band" aria-label={t("Ringkasan rencana", "Plan summary")}>
        <p className="plan-eyebrow">{n === 0 ? t("Semua syarat lolos", "Every requirement passes") : t("Paling cepat bisa ajukan", "Earliest you could apply")}</p>
        <p className="plan-date">{n === 0 ? t("Siap diajukan", "Ready to apply")
          : plan.applyFrom ? fmtDate(plan.applyFrom, long) : t("Belum bisa diperkirakan", "Can't be estimated yet")}</p>
        <p className="plan-why">{n === 0
          ? t("Siapkan dokumen dan paket bukti penjualan, lalu ajukan.", "Prepare your documents and the sales evidence pack, then apply.")
          : plan.applyFrom
            ? <>{plan.estimated ? t("Perkiraan: sebagian langkah memakai waktu biasanya, bukan tanggal pasti. ", "An estimate: some steps use typical times, not fixed dates. ") : ""}{t("Cek lagi di tanggal itu sebelum mengajukan.", "Check again on that date before you apply.")}</>
            : t(`Tergantung kapan ${waitingOn.join(", ")} selesai.`, `It depends on when ${waitingOn.join(", ")} ${waitingOn.length === 1 ? "is" : "are"} settled.`)}</p>

        {checkable.length > 0 && (
          <div className="plan-meter">
            <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={checkable.length} aria-valuenow={ticked}
              aria-label={t("Tugas selesai", "To-dos done")}><i style={{ width: `${(ticked / checkable.length) * 100}%` }} /></div>
            <p><b>{ticked === checkable.length ? t("Semua tugas selesai", "Every to-do done")
              : t(`${checkable.length - ticked} tugas lagi`, `${checkable.length - ticked} to-dos left`)}</b>
              {" · "}{t(`${ticked} dari ${checkable.length} selesai`, `${ticked} of ${checkable.length} done`)}
              {" · "}<Link href="/cek">{t(`${readiness.passed} dari ${readiness.gates.length} syarat lolos`, `${readiness.passed} of ${readiness.gates.length} requirements pass`)}</Link></p>
          </div>
        )}

        {n > 0 && (
          <ol className="phase-track" aria-label={t("Jadwal kamu", "Your timeline")}>
            {plan.phases.map((p, k) => {
              const c = count(p.steps.flatMap((s) => s.todo));
              const all = c.n > 0 && c.ok === c.n;
              return (
                <li key={p.kind + p.until} className={`${k === curPhase ? "on" : ""}${all ? " fin" : ""}`}>
                  <button type="button" onClick={() => go(steps.indexOf(p.steps[0]))} aria-current={k === curPhase ? "step" : undefined}>
                    <svg className="ring" viewBox="0 0 28 28" aria-hidden>
                      <circle cx="14" cy="14" r="11" />
                      <circle cx="14" cy="14" r="11" pathLength={100} strokeDasharray={`${c.n ? (c.ok / c.n) * 100 : 0} 100`} />
                    </svg>
                    {all && <span className="tick" aria-hidden><Icon name="check" /></span>}
                    <b>{phaseName(p)}</b>
                    {phaseSub(p).map((x) => <span key={x}>{x}</span>)}
                    {c.n > 0 && <span className="sr">{t(`, ${c.ok} dari ${c.n} tugas selesai`, `, ${c.ok} of ${c.n} to-dos done`)}</span>}
                  </button>
                </li>
              );
            })}
            <li className="apply">
              <span className="diamond" aria-hidden />
              <b>{t("Ajukan KUR", "Apply")}</b>
              <span>{plan.applyFrom ? day(plan.applyFrom) : "?"}</span>
            </li>
          </ol>
        )}

        {events.length > 0 && (
          <div className="plan-cal">
            <button type="button" className="btn on-nila" onClick={downloadIcs}><Icon name="clock" />{t("Tambah ke kalender", "Add to calendar")}</button>
            <p>{t(`${events.length} tanggal, pengingat pukul 09.00 sehari sebelumnya. Unduh lagi kalau rencana berubah.`,
              `${events.length} ${events.length === 1 ? "date" : "dates"}, each with a 9:00 reminder the day before. Download again if your plan changes.`)}</p>
          </div>
        )}
      </section>

      {n > 0 && (
        <section className="results-group plan-steps" aria-roledescription="carousel" aria-label={t("Langkah rencana", "Plan steps")}
          onKeyDown={(e) => { if (e.key === "ArrowRight") go(i + 1); if (e.key === "ArrowLeft") go(i - 1); }}>
          <div className="results-head"><h3>{t("Kerjakan satu per satu", "One step at a time")}</h3>
            <span className="count" aria-live="polite">{t(`${i + 1} dari ${n}`, `${i + 1} of ${n}`)}</span></div>
          <div className="results-steps plan-segs">
            {steps.map((s, k) => (
              <button key={s.gate.id} type="button"
                className={`${s.urgent ? "blokir" : "hati"}${finished(s) ? " fin" : ""}${k === i ? " now" : ""}`}
                aria-label={`${k + 1}. ${s.gate.label}${finished(s) ? t(", selesai", ", done") : ""}`}
                aria-current={k === i ? "step" : undefined} onClick={() => go(k)} />
            ))}
          </div>
          <ol className="results-slides plan-slides" ref={track} tabIndex={0}
            onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
            {steps.map((s, k) => {
              const c = count(s.todo);
              const fin = finished(s);
              const p = plan.phases[phaseOf(s)];
              return (
                <li key={s.gate.id} className={`${s.urgent ? "blokir" : "hati"}${fin ? " fin" : ""}`} inert={k !== i}
                  role="group" aria-roledescription="slide" aria-label={`${k + 1} / ${n}`}>
                  <div className="card-head">
                    <span className="num" aria-hidden>{k + 1}</span>
                    <span className="pill">{s.urgent ? t("Menghalangi", "Blocking") : t("Perhatikan", "Caution")}</span>
                    {p && <span className="phase">{phaseName(p)}</span>}
                  </div>
                  <h4>{s.gate.label}</h4>
                  <p>{s.gate.reason}{s.todo.length ? "" : ` ${s.gate.advice}`}</p>
                  <Todo items={s.todo} link={s.link} />
                  <div className="card-foot">
                    <span className="date">{stepDate(s)}</span>
                    {fin ? <span className="stamp">{t("Selesai", "Done")} <Icon name="check" /></span>
                      : c.n > 0 && <span className="tally">{t(`${c.ok} dari ${c.n} selesai`, `${c.ok} of ${c.n} done`)}</span>}
                  </div>
                </li>
              );
            })}
          </ol>
          <div className="results-arrows">
            <button type="button" className="btn quiet" disabled={i === 0} onClick={() => go(i - 1)}>
              <Icon name="arrow" /> {t("Sebelumnya", "Previous")}</button>
            {cur && finished(cur) && nextOpen > -1
              ? <button type="button" className="btn" onClick={() => go(nextOpen)}>{t("Lanjut ke langkah berikutnya", "On to the next step")} <Icon name="arrow" /></button>
              : i < n - 1
                ? <button type="button" className="btn" onClick={() => go(i + 1)}>{t("Berikutnya", "Next")} <Icon name="arrow" /></button>
                : <Link className="btn" href="/impor">{t("Impor catatan penjualan", "Import sales records")} <Icon name="arrow" /></Link>}
          </div>
        </section>
      )}

      <section className="plan-extra">
        <h2>{t("Sebelum ke bank", "Before the bank")}</h2>
        {visit.todo.length > 0 && (
          <details className="plan-row">
            <summary><span>{t("Sebelum petugas datang", "Before the officer visits")}</span>
              {visitCount.n > 0 && <span className={`tally${visitCount.ok === visitCount.n ? " fin" : ""}`}>{visitCount.ok}/{visitCount.n}</span>}</summary>
            <div>
              <p className="small">{t("Petugas biasanya menelepon supplier atau pembeli untuk memastikan usahamu berjalan.", "Officers usually phone a supplier or buyer to confirm your business is running.")}</p>
              <Todo items={visit.todo} link={visit.link} />
            </div>
          </details>
        )}
        <details className="plan-row">
          <summary><span>{t("Kalau sudah ikut saran tapi tetap ditolak?", "What if you follow the advice and are still rejected?")}</span></summary>
          <div><ul className="bullets">{IF_REJECTED(t).map((x) => <li key={x}>{x}</li>)}</ul></div>
        </details>
        <div className="note"><Icon name="info" /><span>{t("Jangan ambil pinjaman baru untuk menutup pinjaman lama. Itu justru menambah catatan di SLIK.", "Don't take a new loan to pay off an old one. It only adds more records to your SLIK.")}</span></div>
      </section>

      <div className="btn-row">
        <Link className="btn" href="/impor">{t("Impor catatan penjualan", "Import sales records")} <Icon name="arrow" /></Link>
        <Link className="btn ghost" href="/cek">{t("Ubah jawaban", "Change answers")}</Link>
      </div>
    </>
  );
}

function Todo({ items, link }: { items: Item[]; link?: Go }) {
  const { done, toggleDone, setGates } = useStore();
  if (!items.length) return null;
  return (
    <>
      <ul className="todo">{items.map((x) => x.id
        ? <li key={x.id} className={`check${done[x.id] ? " done" : ""}`}><label><input type="checkbox" checked={!!done[x.id]} onChange={() => toggleDone(x.id!)} /> <span>{x.text}</span></label></li>
        : <li key={x.text}>{x.text}</li>)}</ul>
      {link && <Link className="todo-link" href={link.href} onClick={link.answer ? () => setGates(link.answer!) : undefined}>{link.label} <Icon name="arrow" /></Link>}
    </>
  );
}
