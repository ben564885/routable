"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const label12 = (hm: string) => { const h = Number(hm.slice(0, 2)); return `${h % 12 || 12}:${hm.slice(3)} ${h < 12 ? "AM" : "PM"}`; };

type Step = { target: string; title: string; text: (at: string) => string; button: string; go?: (el: HTMLElement) => string };
const BOARD: Step[] = [
  { target: "launches", title: "Launches", text: (at) => `Every morning at ${at}, the scout finds new speech model launches.`, button: "Next" },
  { target: "runs", title: "Runs", text: () => "Runs show up here. Seven agents hand each one off.", button: "Next" },
  { target: "approval-row", title: "Approve", text: () => "When a run finishes, approve and merge it right here.", button: "Next" },
  { target: "details-row", title: "Details", text: () => "Open any run to see the details.", button: "Open it", go: (el) => `${el.getAttribute("href")}?tour=detail` },
  { target: "first-start", title: "Your turn", text: () => "Start a run on the first model.", button: "Done" },
];
const RUN: Step[] = [
  { target: "workflow", title: "Details", text: () => "Every agent's result, step by step.", button: "Back to the board", go: () => "/board?tour=final" },
];

/**
 * The guided tour: dims the page, opens a spotlight on one part, and types out what it does.
 * It starts when the URL has ?tour (from the landing page), and removes it, so a refresh shows no tour.
 */
export function Tour({ page = "board" }: { page?: "board" | "run" }) {
  const router = useRouter();
  const STEPS = page === "run" ? RUN : BOARD;
  const LAST = STEPS.length - 1;
  const [step, setStep] = useState<number | null>(null);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [typed, setTyped] = useState(0);
  const [at, setAt] = useState("8:00 AM");

  useEffect(() => {
    const p = new URLSearchParams(location.search).get("tour");
    if (p === null) return;
    history.replaceState(null, "", location.pathname);
    if (page === "board") fetch("/api/scout").then((r) => r.json()).then((d) => d.at && setAt(label12(d.at))).catch(() => {});
    const first = p === "final" ? LAST : 0;
    const t = setInterval(() => { if (document.querySelector(`[data-tour="${STEPS[first].target}"]`)) { clearInterval(t); setStep(first); } }, 200);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (step === null) return;
    const el = document.querySelector(`[data-tour="${STEPS[step].target}"]`) as HTMLElement | null;
    if (!el) { if (step < LAST) setStep(step + 1); else setStep(null); return; }
    el.scrollIntoView({ block: el.offsetHeight > window.innerHeight * 0.6 ? "start" : "center", behavior: "smooth" });
    const onClick = () => setStep(null);
    if (page === "board" && step === LAST) el.addEventListener("click", onClick, { once: true });
    const update = () => setRect(el.getBoundingClientRect());
    update();
    const id = setInterval(update, 100);
    window.addEventListener("resize", update);
    return () => { clearInterval(id); window.removeEventListener("resize", update); el.removeEventListener("click", onClick); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const text = step === null ? "" : STEPS[step].text(at);
  useEffect(() => {
    setTyped(0);
    if (step === null) return;
    const id = setInterval(() => setTyped((n) => (n >= text.length ? (clearInterval(id), n) : n + 1)), 22);
    return () => clearInterval(id);
  }, [step, text]);

  if (step === null || !rect) return null;
  const s = STEPS[step];
  const clickable = page === "board" && step === LAST;
  const pad = clickable ? 6 : 8;
  const box = { left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: Math.min(rect.height + pad * 2, window.innerHeight - 40) };
  // Place the card below the spotlight, else above, else to its right, else to its left; over it only when nothing fits.
  const CARD = 190, W = 380, vw = window.innerWidth, vh = window.innerHeight;
  const sideTop = Math.min(Math.max(8, box.top + 24), vh - CARD - 8);
  const pos: React.CSSProperties =
    box.top + box.height + 14 + CARD < vh ? { left: Math.min(Math.max(16, box.left), vw - W - 16), top: box.top + box.height + 14 }
    : box.top - 14 - CARD >= 8 ? { left: Math.min(Math.max(16, box.left), vw - W - 16), top: box.top - 14 - CARD }
    : box.left + box.width + 14 + 300 <= vw - 8 ? { left: box.left + box.width + 14, top: sideTop, width: 300 }
    : box.left - 14 - 300 >= 8 ? { left: box.left - 14 - 300, top: sideTop, width: 300 }
    : { left: Math.min(Math.max(16, box.left), vw - W - 16), top: Math.max(8, vh - CARD - 16) };
  const done = typed >= text.length;
  const next = () => {
    if (s.go) { const el = document.querySelector(`[data-tour="${s.target}"]`) as HTMLElement; setStep(null); router.push(s.go(el)); return; }
    if (step < LAST) setStep(step + 1); else setStep(null);
  };

  return (
    <div className={`fixed inset-0 z-[60] ${clickable ? "pointer-events-none" : ""}`} role="dialog" aria-modal="true" aria-label={s.title}>
      <div className="pointer-events-none absolute rounded-[14px] shadow-[0_0_0_9999px_rgba(10,10,10,0.62)] ring-2 ring-[#36fba1] transition-all duration-500 ease-out" style={box} />
      {!clickable && <div className="absolute inset-0" onClick={(e) => e.stopPropagation()} />}
      <div
        className="pointer-events-auto absolute w-[min(380px,calc(100vw-32px))] bg-[#0a0a0a] p-5 text-white shadow-[0_24px_48px_-12px_rgba(0,0,0,0.6)] transition-all duration-500 ease-out"
        style={pos}
      >
        <div className="flex items-center gap-2 text-[12px] font-[650] uppercase tracking-wide text-[#36fba1]">
          <span className="size-2 bg-[#36fba1]" />{s.title}
        </div>
        <p className="mt-2.5 min-h-[44px] text-[15px] leading-[22px] text-[#e3e3e3]">
          {text.slice(0, typed)}<span className={`ml-0.5 inline-block h-[17px] w-[2px] translate-y-[3px] bg-[#36fba1] ${done ? "animate-pulse" : ""}`} />
        </p>
        <div className="mt-4 flex items-center gap-2">
          <button onClick={() => setStep(null)} className="text-[13px] text-[#8a8a8a] hover:text-white">Skip</button>
          <button onClick={() => (done ? next() : setTyped(text.length))} className="ml-auto h-8 bg-[#36fba1] px-4 text-[13px] font-[650] text-[#0a0a0a] transition hover:bg-[#5cffb6]">
            {done ? s.button : "Show all"}
          </button>
        </div>
      </div>
    </div>
  );
}
