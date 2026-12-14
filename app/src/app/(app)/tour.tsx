"use client";

import { useEffect, useState } from "react";

const KEY = "routable-tour-v1";
const label12 = (hm: string) => { const h = Number(hm.slice(0, 2)); return `${h % 12 || 12}:${hm.slice(3)} ${h < 12 ? "AM" : "PM"}`; };

type Step = { target: string; title: string; text: (at: string) => string; button: string };
const LAST = 3;
const STEPS: Step[] = [
  { target: "launches", title: "Launches detected", text: (at) => `Every morning at ${at}, your scout agent finds every speech model launched in the past 24 hours. Start one with Start run, or reply "start" in Slack.`, button: "Next" },
  { target: "runs", title: "Runs", text: () => "When you click Start run, the run shows up here. Seven agents on Vercel Board hand it off, step by step, and you approve the PR at the end.", button: "Next" },
  { target: "approval-row", title: "Approve", text: () => "After a run finishes, all the details show here: the benchmark, the gate, QA and the PR. All you do is Approve & merge.", button: "Next" },
  { target: "first-start", title: "Your turn", text: () => "Start the run on the first model. Then watch it move through the steps here, or in the Slack thread.", button: "Done" },
];

/** First-visit tour: dims the page, opens a spotlight on one part, and types out what it does. */
export function Tour() {
  const [step, setStep] = useState<number | null>(null);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [typed, setTyped] = useState(0);
  const [at, setAt] = useState("8:00 AM");

  useEffect(() => {
    // Show the tour when the visitor arrives from the landing page (?tour=1), every time, and not on a refresh:
    // the parameter is removed from the address bar as soon as the tour starts.
    if (!new URLSearchParams(location.search).has("tour")) return;
    history.replaceState(null, "", location.pathname);
    fetch("/api/scout").then((r) => r.json()).then((d) => d.at && setAt(label12(d.at))).catch(() => {});
    // Wait until the launches card has loaded, then start.
    const t = setInterval(() => { if (document.querySelector('[data-tour="launches"]')) { clearInterval(t); setStep(0); } }, 200);
    return () => clearInterval(t);
  }, []);

  // Follow the target: scroll it into view and track its box.
  useEffect(() => {
    if (step === null) return;
    const el = document.querySelector(`[data-tour="${STEPS[step].target}"]`) as HTMLElement | null;
    if (!el) { if (step + 1 < STEPS.length) setStep(step + 1); else { localStorage.setItem(KEY, "1"); setStep(null); } return; }
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    const onClick = () => { localStorage.setItem(KEY, "1"); setStep(null); };
    if (step === LAST) el.addEventListener("click", onClick, { once: true });
    const update = () => setRect(el.getBoundingClientRect());
    update();
    const id = setInterval(update, 100);
    window.addEventListener("resize", update);
    return () => { clearInterval(id); window.removeEventListener("resize", update); el.removeEventListener("click", onClick); };
  }, [step]);

  // Typewriter.
  const text = step === null ? "" : STEPS[step].text(at);
  useEffect(() => {
    setTyped(0);
    if (step === null) return;
    const id = setInterval(() => setTyped((n) => (n >= text.length ? (clearInterval(id), n) : n + 1)), 22);
    return () => clearInterval(id);
  }, [step, text]);

  if (step === null || !rect) return null;
  const s = STEPS[step];
  const pad = step === LAST ? 6 : 8;
  const box = { left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 };
  const below = box.top + box.height + 220 < window.innerHeight;
  const done = typed >= text.length;
  const finish = () => { localStorage.setItem(KEY, "1"); setStep(null); };
  const next = () => (step + 1 < STEPS.length ? setStep(step + 1) : finish());

  return (
    <div className={`fixed inset-0 z-[60] ${step === LAST ? "pointer-events-none" : ""}`} role="dialog" aria-modal="true" aria-label={s.title}>
      {/* the dim layer is the spotlight's shadow, so the spotlight stays clickable-looking and sharp */}
      <div className="pointer-events-none absolute rounded-[14px] shadow-[0_0_0_9999px_rgba(10,10,10,0.62)] ring-2 ring-[#36fba1] transition-all duration-500 ease-out" style={box} />
      {step !== LAST && <div className="absolute inset-0" onClick={(e) => e.stopPropagation()} />}
      <div
        className="pointer-events-auto absolute w-[min(420px,calc(100vw-32px))] bg-[#0a0a0a] p-5 text-white shadow-[0_24px_48px_-12px_rgba(0,0,0,0.6)] transition-all duration-500 ease-out"
        style={{ left: Math.min(Math.max(16, box.left), window.innerWidth - 436), top: below ? box.top + box.height + 14 : Math.max(16, box.top - 14 - 200) }}
      >
        <div className="flex items-center gap-2 text-[12px] font-[650] uppercase tracking-wide text-[#36fba1]">
          <span className="size-2 bg-[#36fba1]" />{s.title}<span className="ml-auto font-[450] normal-case tracking-normal text-[#8a8a8a]">{step + 1} of {STEPS.length}</span>
        </div>
        <p className="mt-2.5 min-h-[66px] text-[15px] leading-[22px] text-[#e3e3e3]">
          {text.slice(0, typed)}<span className={`ml-0.5 inline-block h-[17px] w-[2px] translate-y-[3px] bg-[#36fba1] ${done ? "animate-pulse" : ""}`} />
        </p>
        <div className="mt-4 flex items-center gap-2">
          <button onClick={finish} className="text-[13px] text-[#8a8a8a] hover:text-white">Skip</button>
          <button onClick={() => (done ? next() : setTyped(text.length))} className="ml-auto h-8 bg-[#36fba1] px-4 text-[13px] font-[650] text-[#0a0a0a] transition hover:bg-[#5cffb6]">
            {done ? s.button : "Show all"}
          </button>
        </div>
      </div>
    </div>
  );
}
