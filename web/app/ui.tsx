"use client";
// Shared shell and small pieces: the indigo header with the numbered step journey, and a hand-drawn icon set.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { rp, TERMS_VERSION, useStore } from "@/lib/store";
import { TermsUpdated, Welcome } from "./intro";
import { TanyaJejak } from "./chat";
import type { Fix } from "@/lib/engine/fix";
import { BOOK_EXPENSES } from "@/lib/engine/read";
import { daysToCheck, type PlanContext } from "@/lib/engine/coach";
import type { Lang, T } from "@/lib/i18n";

export const STEPS: { href: string; label: [string, string]; short: [string, string] }[] = [
  { href: "/kenalan", label: ["Kenalan", "About"], short: ["Kenalan", "About"] },
  { href: "/cek", label: ["Cek kesiapan", "Readiness check"], short: ["Cek", "Check"] },
  { href: "/rencana", label: ["Rencana", "Plan"], short: ["Rencana", "Plan"] },
  { href: "/impor", label: ["Impor", "Import"], short: ["Impor", "Import"] },
  { href: "/cocokkan", label: ["Cocokkan", "Match"], short: ["Cocokkan", "Match"] },
  { href: "/paket", label: ["Paket bukti", "Evidence pack"], short: ["Paket", "Pack"] },
];

// Stored as the Bahasa value (it reads naturally in the bank-facing pack); shown in the chosen language.
export const BUSINESS_TYPES: [string, string][] = [
  ["Warung kelontong", "Corner shop"],
  ["Warung makan", "Food stall"],
  ["Toko sembako", "Grocery store"],
  ["Jualan online", "Online seller"],
  ["Lainnya", "Other"],
];
export const businessTypeLabel = (t: T, v: string) => {
  const hit = BUSINESS_TYPES.find(([id]) => id === v);
  return hit ? t(...hit) : v;
};

export const LANGS: [Lang, string, string][] = [["id", "ID", "Bahasa Indonesia"], ["en", "EN", "English"]];

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { profile, lang, setLang, t, ready, accepted } = useStore();
  // Nothing renders until the saved draft is read, so a returning owner never sees the intro flash.
  const gated = ready && accepted?.version !== TERMS_VERSION && path !== "/syarat";
  // The landing page draws its own top bar and leads into the gated app.
  if (path === "/") return <>{children}</>;
  return (
    <>
      <header className="shell">
        <div className="shell-top">
          <Link href="/kenalan" className="brand">Jejak</Link>
          <span className="shell-biz">{profile.businessName || t("Usaha kamu", "Your business")}</span>
          <div className="lang" role="group" aria-label={t("Bahasa", "Language")}>
            {LANGS.map(([code, short, name]) => (
              <button key={code} type="button" lang={code} aria-label={name} aria-pressed={lang === code} onClick={() => setLang(code)}>{short}</button>
            ))}
          </div>
        </div>
        {!gated && <StepHeader path={path} />}
      </header>
      <main className="page">{!ready ? null : !gated ? <>{children}<NextStep path={path} /></> : accepted ? <TermsUpdated /> : <Welcome />}</main>
      {ready && !gated && (
        <>
          <footer className="foot">
            <Link href="/pengenalan">{t("Pengenalan", "Introduction")}</Link>
            <Link href="/syarat">{t("Syarat & privasi", "Terms & privacy")}</Link>
          </footer>
          <TanyaJejak />
        </>
      )}
    </>
  );
}

// Each step's live status for the journey header and list, from data the app already holds.
// state: done (✓), warn (needs the owner), todo. tag is the short word shown beside the step.
const YEAR = { day: "numeric", month: "short", year: "numeric" } as const;
type StepStatus = { line: string; state: "done" | "warn" | "todo"; tag?: { text: string; kind: "done" | "warn" | "bad" } };
function useStepStatus(): StepStatus[] {
  const { profile, readiness, imported, rec, openFlags, t, fmtDate } = useStore();
  const blocked = readiness.gates.filter((g) => g.status === "blokir").length;
  const todo = readiness.gates.filter((g) => g.status !== "lulus").length;
  const cocok = rec?.days.filter((d) => d.status === "cocok").length ?? 0;
  const profileDone = !!(profile.ownerName.trim() && profile.businessName.trim());
  return [
    { line: profile.businessName.trim() || t("Profil usaha", "Business profile"), state: profileDone ? "done" : "todo",
      tag: profileDone ? { text: t("Selesai", "Done"), kind: "done" } : undefined },
    readiness.overall === "belum_siap"
      ? { line: t(`${blocked} syarat menghalangi`, `${blocked} blocking`), state: "warn", tag: { text: t("Belum siap", "Not ready"), kind: "bad" } }
      : { line: readiness.overall === "siap" ? t("Semua syarat lolos", "All requirements pass") : t(`${todo} perlu diperhatikan`, `${todo} need attention`),
          state: "done", tag: { text: t("Siap", "Ready"), kind: "done" } },
    { line: todo
        ? t(`${todo} hal perlu dibereskan`, `${todo} things to fix`) + (readiness.readyDate ? t(`, siap paling cepat ${fmtDate(readiness.readyDate, YEAR)}`, `, ready from ${fmtDate(readiness.readyDate, YEAR)}`) : "")
        : t("Tidak ada yang perlu dibereskan", "Nothing to fix"), state: "todo" },
    imported?.confirmed
      ? { line: imported.excelFile, state: "done", tag: { text: t("Selesai", "Done"), kind: "done" } }
      : { line: t("Excel atau foto buku + mutasi bank", "Excel or book photos + bank statement"), state: "todo" },
    !rec ? { line: t("Impor dulu", "Import first"), state: "todo" }
      : openFlags ? { line: t(`${cocok}/${rec.days.length} hari cocok`, `${cocok}/${rec.days.length} days match`), state: "warn", tag: { text: t("Perlu dicek", "Needs a check"), kind: "warn" } }
      : { line: t(`${cocok}/${rec.days.length} hari cocok`, `${cocok}/${rec.days.length} days match`), state: "done", tag: { text: t("Selesai", "Done"), kind: "done" } },
    rec && !openFlags
      ? { line: t("Untuk dibawa ke bank", "To take to the bank"), state: "done", tag: { text: t("Siap dicetak", "Ready to print"), kind: "done" } }
      : { line: t("Untuk dibawa ke bank", "To take to the bank"), state: "todo" },
  ];
}

// The journey header: "Langkah 2 dari 6 · Cek kesiapan" (opens the full list) over a numbered bar
// whose segments jump straight to a step. Replaces tabs, which read as peer pages, not an order.
function StepHeader({ path }: { path: string }) {
  const { t } = useStore();
  const status = useStepStatus();
  const at = STEPS.findIndex((s) => s.href === path);
  const sheet = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const close = () => sheet.current?.close();
  return (
    <div className="journey">
      <ol className="route" aria-label={t("Langkah", "Steps")}>
        {STEPS.map((s, i) => {
          const st = i === at ? "now" : status[i].state;
          return (
            <li key={s.href} className={`st-${st}`}>
              <Link href={s.href} aria-current={i === at ? "step" : undefined}
                aria-label={`${t(`Langkah ${i + 1}`, `Step ${i + 1}`)}: ${t(...s.label)}${status[i].tag ? ` · ${status[i].tag!.text}` : ""}`}>
                <span className="dot" aria-hidden>{i + 1}
                  {st === "done" && <i className="badge"><Icon name="check" /></i>}
                  {st === "warn" && <i className="badge">!</i>}
                </span>
                <span className="nm" aria-hidden>{t(...s.short)}</span>
              </Link>
            </li>
          );
        })}
      </ol>
      <div className="where">
        <span>{at >= 0 ? <><b>{t(`Langkah ${at + 1} dari ${STEPS.length}`, `Step ${at + 1} of ${STEPS.length}`)}</b> · {t(...STEPS[at].label)}</> : t("Langkah kamu", "Your steps")}</span>
        <button type="button" className="linkish" aria-expanded={open} aria-haspopup="dialog"
          onClick={() => {
            const d = sheet.current;
            d?.showModal();
            (d?.querySelector<HTMLElement>('[aria-current="step"]') ?? d?.querySelector<HTMLElement>(".journey-list a"))?.focus();
            setOpen(true);
          }}>{t("Semua langkah", "All steps")}</button>
      </div>
      <dialog ref={sheet} className="journey-sheet" aria-labelledby="journey-title" onClose={() => setOpen(false)}
        onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
        <div className="journey-sheet-body">
          <div className="journey-sheet-head">
            <h2 id="journey-title">{t("Perjalanan kamu", "Your journey")}</h2>
            <button type="button" className="linkish" onClick={close}>{t("Tutup", "Close")}</button>
          </div>
          <p className="small">{t("Urutan yang disarankan. Kamu bisa buka langkah mana saja.", "The suggested order. You can open any step.")}</p>
          <ol className="journey-list">
            {STEPS.map((s, i) => (
              <li key={s.href} className={i === at ? "now" : status[i].state}>
                <Link href={s.href} onClick={close} aria-current={i === at ? "step" : undefined} aria-describedby={`journey-st-${i}`}>
                  <span className="n" aria-hidden>{status[i].state === "done" && i !== at ? <Icon name="check" /> : i + 1}</span>
                  <span className="txt"><b>{t(...s.label)}</b><span id={`journey-st-${i}`}>{status[i].line}{status[i].tag && <span className="sr"> · {status[i].tag!.text}</span>}</span></span>
                  {i === at ? <em className="tag now">{t("Sedang dibuka", "Open now")}</em>
                    : status[i].tag && <em className={`tag ${status[i].tag!.kind}`} aria-hidden>{status[i].tag!.text}</em>}
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </dialog>
    </div>
  );
}

// The suggested next step, quietly, at the end of each step page. The bar above stays the main way around.
function NextStep({ path }: { path: string }) {
  const { t } = useStore();
  const at = STEPS.findIndex((s) => s.href === path);
  const next = at >= 0 ? STEPS[at + 1] : undefined;
  if (!next) return null;
  return (
    <Link className="next-step" href={next.href}>
      <span><small>{t("Langkah berikutnya", "Next step")}</small>{t(`${at + 2}. ${next.label[0]}`, `${at + 2}. ${next.label[1]}`)}</span>
      <Icon name="arrow" />
    </Link>
  );
}

// 20px line icons, 1.75 stroke, round caps. Decorative unless labelled.
const paths: Record<string, ReactNode> = {
  check: <path d="M4.5 10.5l3.5 3.5 7.5-8" />,
  alert: <><path d="M10 3.5l7 12.5H3z" /><path d="M10 8.5v3.2M10 14.2v.1" /></>,
  clock: <><circle cx="10" cy="10" r="6.75" /><path d="M10 6.5V10l2.5 1.8" /></>,
  file: <><path d="M5.5 2.75h6l3.75 3.75v10.75h-9.75z" /><path d="M11.5 2.75v3.75h3.75" /></>,
  bank: <><path d="M3 8h14L10 3.5z" /><path d="M5 8v6.5M8.3 8v6.5M11.7 8v6.5M15 8v6.5M3 16.75h14" /></>,
  arrow: <path d="M4 10h11.5M11 5.5l4.5 4.5-4.5 4.5" />,
  print: <><path d="M6 7.5V3h8v4.5M6 14H4V8h12v6h-2" /><path d="M6 11.5h8V17H6z" /></>,
  upload: <><path d="M10 13V3.5M6 7.5l4-4 4 4" /><path d="M3.5 13v3.5h13V13" /></>,
  info: <><circle cx="10" cy="10" r="6.75" /><path d="M10 9v4.5M10 6.5v.1" /></>,
  pause: <path d="M7.5 5v10M12.5 5v10" />,
  play: <path d="M7 4.5l8.5 5.5L7 15.5z" />,
  chat: <path d="M3.5 4.5h13v9h-7l-4 3v-3h-2z" />,
  x: <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" />,
  phone: <><rect x="6" y="2.75" width="8" height="14.5" rx="1.5" /><path d="M9 14.5h2" /></>,
};

// "Wajib"/"Opsional" next to a field title, so nobody has to explain which inputs matter.
export function Req({ optional = false }: { optional?: boolean }) {
  const { t } = useStore();
  return <em className={`req${optional ? " opt" : ""}`}>{optional ? t("Opsional", "Optional") : t("Wajib", "Required")}</em>;
}

export function Icon({ name, label }: { name: keyof typeof paths; label?: string }) {
  return (
    <svg className="icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"
      role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {paths[name]}
    </svg>
  );
}

export function Choice<T extends string>({ name, value, options, onChange }: {
  name: string; value: T; options: [T, string][]; onChange: (v: T) => void;
}) {
  return (
    <div className="choice" role="radiogroup">
      {options.map(([v, label]) => (
        <label key={v} className={value === v ? "on" : undefined}>
          <input type="radio" name={name} value={v} checked={value === v} onChange={() => onChange(v)} />
          {label}
        </label>
      ))}
    </div>
  );
}

export const VERDICT = (t: T) => ({
  siap: t("Siap mengajukan", "Ready to apply"),
  siap_dengan_catatan: t("Siap, dengan catatan", "Ready, with cautions"),
  belum_siap: t("Belum siap", "Not ready yet"),
});

export const YES_NO = (t: T): ["ya" | "tidak", string][] => [["tidak", t("Tidak", "No")], ["ya", t("Ya", "Yes")]];

// One line per change the owner made to their Excel or book records, for the match page and the evidence pack.
export const fixText = (t: T, f: Fix) => {
  const val = (n: number | null) => (n == null ? t("kosong", "blank") : rp(n));
  if ("set" in f) return `${f.sheet} ${f.set.cell}: ${val(f.set.from)} → ${val(f.set.to)}`;
  if ("dropRow" in f) return t(`${f.sheet}: baris ${f.dropRow} dihapus (tercatat dua kali)`, `${f.sheet}: row ${f.dropRow} deleted (recorded twice)`);
  if (f.sheet === BOOK_EXPENSES.sheet) return t(`Pengeluaran baru: ${f.addRow.label}`, `New expense: ${f.addRow.label}`);
  return t(`${f.sheet}: baris baru, ${f.addRow.label}`, `${f.sheet}: new row, ${f.addRow.label}`);
};
// For the bank officer: whether the owner typed the change or accepted Jejak's suggestion from the bank figures.
export const fixOrigin = (t: T, f: Fix) => f.suggested
  ? t("Saran Jejak dari data bank, dikonfirmasi pemilik", "Jejak's suggestion from the bank data, confirmed by the owner")
  : t("Diketik pemilik", "Typed by the owner");

// The notice that tells a confused owner exactly which days to open. Same list on the plan and match pages.
// With onPick (match page) a date selects that day in place; without it (plan page) it links there.
export function DaysToCheck({ onPick, current }: { onPick?: (iso: string) => void; current?: string }) {
  const { rec, resolutions, t, fmtDate } = useStore();
  const days = rec ? daysToCheck(rec.flags.filter((f) => !resolutions[f.id])) : [];
  const [all, setAll] = useState(false);
  if (!days.length) return null;
  const FIRST = 6; // a long list buries the calendar; the earliest days come first anyway
  const shown = all ? days : days.slice(0, FIRST);
  const card = (date: string, n: number, title: string) => (
    <>
      <b>{fmtDate(date, { weekday: "short", day: "numeric", month: "short" })}</b>
      <span className="small">{n === 1 ? title : t(`${n} hal perlu dicek`, `${n} things to check`)}</span>
      <Icon name="arrow" />
    </>
  );
  return (
    <section className="days-box" role="status" aria-label={t("Hari yang perlu dicek", "Days to check")}>
      <h2><Icon name="alert" />{t(`${days.length} hari perlu kamu cek`, `${days.length} ${days.length === 1 ? "day needs" : "days need"} your check`)}</h2>
      <p className="small">{t("Ketuk tanggalnya untuk membuka hari itu dan melihat apa yang perlu dilakukan.", "Tap a date to open that day and see what to do.")}</p>
      <ul>{shown.map(({ date, flags }) => (
        <li key={date}>{onPick
          ? <button type="button" aria-current={date === current ? "date" : undefined} onClick={() => onPick(date)}>{card(date, flags.length, flags[0].title)}</button>
          : <Link href={`/cocokkan?d=${date}`}>{card(date, flags.length, flags[0].title)}</Link>}</li>
      ))}</ul>
      {days.length > FIRST && (
        <button type="button" className="linkish" style={{ marginTop: 8 }} aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? t("Tampilkan lebih sedikit", "Show fewer") : t(`Tampilkan semua ${days.length} hari`, `Show all ${days.length} days`)}
        </button>
      )}
    </section>
  );
}

// Everything the owner told us or uploaded, so plan steps name their own dates, amounts and names.
// Shared by the Plan page and Tanya Jejak (which anonymises it before anything is sent).
export function usePlanContext(): PlanContext {
  const { t, fmtDate, profile, gates, imported, rows, rec, resolutions, now } = useStore();
  return {
    answers: { ...gates, monthsOperating: profile.monthsOperating, loanAmount: profile.loanAmount },
    business: { name: profile.businessName, type: profile.businessType, records: profile.records, partners: profile.partners },
    bank: imported?.bank ?? null,
    rows,
    rec,
    openFlags: rec?.flags.filter((f) => !resolutions[f.id]) ?? [],
    today: (now ?? "2000-01-01").slice(0, 10),
    t,
    day: (iso) => fmtDate(iso),
    month: (iso) => fmtDate(iso, { month: "long", year: "numeric" }),
  };
}
