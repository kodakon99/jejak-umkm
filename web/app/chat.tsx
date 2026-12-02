"use client";
// Tanya Jejak: a help chat that starts from topics and ready-made answers (free), then lets the owner
// ask their own question (Claude Haiku via /api/tanya). Up to 4 answers a day, counted silently.
// Only an anonymised plan summary and the redacted question leave the phone; nothing is stored.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import {
  chatContext, chatSteps, MAX_QUESTION, questionsLeft, quickAnswers, redactPersonal, topicLabel, topicLink, TOPICS,
  type ChatInput, type Topic,
} from "@/lib/engine/chat";
import { Icon, usePlanContext } from "./ui";

type Pick = { label: string; mark?: string; meta?: string } & (
  | { do: "topic"; topic: Topic }
  | { do: "step"; id: string }
  | { do: "quick"; a: string }
);
type Draft =
  | { from: "me"; text: string }
  | { from: "bot"; text: string; link?: { href: string; label: string } | null }
  | { from: "picks"; picks: Pick[]; chosen?: number; keep?: boolean } // keep: stays usable (quick answers)
  | { from: "note"; text: string }
  | { from: "typing" }
  | { from: "error"; retry: string };
type Msg = Draft & { id: number };

const today = () => new Date().toISOString().slice(0, 10); // same clock as the store's counter

export function TanyaJejak() {
  const { t, lang, readiness, fmtDate, chat, countChat } = useStore();
  const ctx = usePlanContext();
  const input: ChatInput = { readiness, ctx, long: (iso) => fmtDate(iso, { day: "numeric", month: "long", year: "numeric" }) };
  const dialog = useRef<HTMLDialogElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const seq = useRef(0);
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [topic, setTopic] = useState<{ topic: Topic; step?: string; label: string } | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  const id = () => ++seq.current;
  const add = (...m: Draft[]) => setMsgs((xs) => [...xs, ...m.map((x) => ({ ...x, id: id() }) as Msg)]);
  const topics = (): Draft[] => [
    { from: "bot", text: t("Kamu butuh bantuan apa?", "What do you need help with?") },
    { from: "picks", picks: TOPICS.map((tp) => ({ do: "topic", topic: tp, label: topicLabel(t, tp) })) },
  ];
  const quick = (tp: Topic, step?: string): Draft[] => {
    const qs = quickAnswers(input, tp, step);
    return qs.length ? [
      { from: "bot", text: t("Yang sering ditanya:", "Often asked:") },
      { from: "picks", keep: true, picks: qs.map((q) => ({ do: "quick", label: q.q, a: q.a })) },
    ] : [];
  };

  const show = () => {
    if (!msgs.length) add(...topics());
    setOpen(true);
  };
  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    // Land on the newest choice, so the owner can answer with one tap.
    const lists = dialog.current?.querySelectorAll(".tanya-picks");
    lists?.[lists.length - 1]?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
  }, [open]);
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [msgs]);

  const choose = (m: Extract<Msg, { from: "picks" }>, i: number) => {
    const p = m.picks[i];
    setMsgs((xs) => xs.map((x) => (x.id === m.id && !m.keep ? { ...x, chosen: i } : x)));
    add({ from: "me", text: p.label });
    if (p.do === "topic") {
      if (p.topic === "langkah") {
        const steps = chatSteps(input);
        if (!steps.length) {
          add({ from: "bot", text: t("Semua syaratmu sudah lolos, jadi rencanamu tidak punya langkah yang tersisa.", "All your requirements pass, so your plan has no steps left.") });
          setTopic({ topic: "hasil", label: topicLabel(t, "hasil") });
          return;
        }
        add({ from: "bot", text: t("Langkah yang mana?", "Which step?") }, {
          from: "picks",
          picks: steps.map((s) => ({ do: "step", id: s.gate.id, label: s.gate.label, mark: s.gate.status === "blokir" ? "selisih" : "cek", meta: s.when ? fmtDate(s.when) : undefined })),
        });
        return;
      }
      setTopic({ topic: p.topic, label: p.label });
      add(...quick(p.topic));
    } else if (p.do === "step") {
      setTopic({ topic: "langkah", step: p.id, label: p.label });
      add(...quick("langkah", p.id));
    } else {
      add({ from: "bot", text: p.a, link: topic && topicLink(t, topic.topic) });
    }
  };

  const ask = async (q: string, again = false) => {
    if (!topic || busy) return;
    if (!again) add({ from: "me", text: q });
    if (questionsLeft(chat, today()) <= 0) {
      add({ from: "note", text: t("Pertanyaan untuk hari ini sudah habis. Kamu bisa lanjut bertanya besok. Sementara itu, jawaban siap pakai di atas tetap bisa dibuka, atau kirim email ke riskifebiansyah8@gmail.com.",
        "You've used today's questions. You can continue asking tomorrow. Meanwhile the ready-made answers above still work, or email riskifebiansyah8@gmail.com.") });
      return;
    }
    setBusy(true);
    const waitId = id();
    setMsgs((xs) => [...xs, { id: waitId, from: "typing" }]);
    const swap = (...m: Draft[]) => setMsgs((xs) => [...xs.filter((x) => x.id !== waitId), ...m.map((x) => ({ ...x, id: id() }) as Msg)]);
    try {
      const res = await fetch("/api/tanya", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // The question leaves the phone with personal numbers removed; the plan summary has no names.
        body: JSON.stringify({ topic: topic.topic, question: redactPersonal(q), context: chatContext(input, topic.topic, topic.step), lang }),
      });
      const data = await res.json().catch(() => ({})) as { answer?: string };
      if (!res.ok || !data.answer) { swap({ from: "error", retry: q }); return; }
      countChat();
      const last = questionsLeft(chat, today()) - 1 <= 0;
      swap({ from: "bot", text: data.answer, link: topicLink(t, topic.topic) },
        ...(last ? [{ from: "note" as const, text: t("Itu pertanyaan terakhir untuk hari ini. Lanjutkan rencanamu, dan tanya lagi besok ya.", "That's the last question for today. Carry on with your plan, and ask me again tomorrow.") }] : []));
    } catch {
      swap({ from: "error", retry: q });
    } finally {
      setBusy(false);
    }
  };

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const q = text.trim();
    if (!q) return;
    setText("");
    void ask(q);
  };
  const change = () => {
    setTopic(null);
    add(...topics());
  };

  return (
    <>
      <button type="button" className="tanya-fab no-print" onClick={show} aria-haspopup="dialog">
        <Icon name="chat" />{t("Tanya", "Ask")}
      </button>
      <dialog ref={dialog} className="tanya" aria-labelledby="tanya-title" onClose={() => setOpen(false)}>
        <div className="tanya-head">
          <h2 id="tanya-title">Tanya Jejak</h2>
          <button type="button" className="linkish" onClick={() => dialog.current?.close()}>{t("Tutup", "Close")}</button>
        </div>
        <div className="tanya-log" ref={log} role="log" aria-live="polite">
          {msgs.map((m, i) => {
            const firstBot = m.from === "bot" && msgs[i - 1]?.from !== "bot" && msgs[i - 1]?.from !== "picks";
            switch (m.from) {
              case "me": return <p key={m.id} className="tanya-me">{m.text}</p>;
              case "bot": return (
                <div key={m.id} className="tanya-bot-wrap">
                  {firstBot && <span className="tanya-who">Jejak</span>}
                  <div className="tanya-bot">
                    <p>{m.text}</p>
                    {m.link && <Link className="tanya-link" href={m.link.href} onClick={() => dialog.current?.close()}>{m.link.label} <Icon name="arrow" /></Link>}
                  </div>
                </div>
              );
              case "picks": return (
                <ul key={m.id} className="tanya-picks">{m.picks.map((p, j) => (
                  <li key={j}>
                    <button type="button" disabled={m.chosen != null} aria-pressed={m.chosen === j} onClick={() => choose(m, j)}>
                      {p.mark && <i className={`mark ${p.mark}`} aria-hidden />}
                      <span>{p.label}</span>
                      {p.meta && <span className="meta">{p.meta}</span>}
                      {m.chosen === j ? <Icon name="check" /> : m.chosen == null && <Icon name="arrow" />}
                    </button>
                  </li>
                ))}</ul>
              );
              case "note": return <p key={m.id} className="note tanya-note"><Icon name="clock" /><span>{m.text}</span></p>;
              case "typing": return <p key={m.id} className="tanya-bot tanya-typing">{t("Jejak sedang menulis…", "Jejak is writing…")}</p>;
              case "error": return (
                <div key={m.id} className="tanya-bot tanya-error">
                  <p>{t("Belum bisa menjawab sekarang. Coba lagi nanti.", "Can't answer right now. Please try again later.")}</p>
                  <button type="button" className="btn quiet" disabled={busy} onClick={() => { setMsgs((xs) => xs.filter((x) => x.id !== m.id)); void ask(m.retry, true); }}>{t("Coba lagi", "Try again")}</button>
                </div>
              );
            }
          })}
        </div>
        {topic && (
          <form className="tanya-compose" onSubmit={send}>
            <div className="tanya-topic">
              <span>{t("Topik", "Topic")}: {topic.label}</span>
              <button type="button" className="linkish" onClick={change}>{t("Ganti topik", "Change topic")}</button>
            </div>
            <div className="tanya-form">
              <input className="input" value={text} maxLength={MAX_QUESTION} onChange={(e) => setText(e.target.value)}
                placeholder={t("Tulis pertanyaanmu sendiri…", "Type your own question…")} aria-label={t("Pertanyaanmu", "Your question")} />
              <button type="submit" className="btn" disabled={!text.trim() || busy}>{t("Kirim", "Send")}</button>
            </div>
            {MAX_QUESTION - text.length <= 50 && <small className="tanya-left">{t(`${MAX_QUESTION - text.length} karakter lagi`, `${MAX_QUESTION - text.length} characters left`)}</small>}
          </form>
        )}
      </dialog>
    </>
  );
}
