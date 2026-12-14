"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export const STEPS = ["spec", "adapter", "bench", "gate", "wiring", "qa", "review"] as const;
export const LABEL: Record<string, string> = { spec: "Spec", adapter: "Adapter", bench: "Bench", gate: "Gate", wiring: "Wiring", qa: "QA", review: "Review" };
export const KIND: Record<string, string> = { spec: "AI Gateway", adapter: "Factory Droid", bench: "Vercel Sandbox", gate: "Rule", wiring: "Factory Droid", qa: "Vercel Sandbox", review: "Human" };
const CANDIDATES = ["elevenlabs/scribe-v2", "google/gemini-3.5-transcribe", "fish-audio/transcribe-2-pro", "fish-audio/transcribe-1", "assemblyai/stt-3.7"];

export type Run = {
  runId: string;
  model: string;
  createdAt: string;
  approved: boolean;
  merged: boolean;
  steps: { step: string; id: string; state: string; result: string | null }[];
};

// One shared poll for every part of the page (sidebar, search, lists), so a page makes one request at a time.
let shared: { runs: Run[] | null; error: string | null } = { runs: null, error: null };
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;
async function pollRuns() {
  try {
    const r = await fetch("/api/runs", { cache: "no-store" }).then((x) => x.json());
    shared = { runs: r.runs ?? shared.runs, error: r.error ?? null };
  } catch (e) {
    shared = { ...shared, error: (e as Error).message };
  }
  listeners.forEach((l) => l());
}

export function useRuns(_intervalMs = 6000) {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    if (!timer) { pollRuns(); timer = setInterval(pollRuns, 6000); }
    return () => { listeners.delete(l); if (!listeners.size && timer) { clearInterval(timer); timer = null; } };
  }, []);
  return shared;
}

export function stateText(state: string) {
  return { completed: "Done", claimed: "Working", blocked: "Needs you", failed: "Failed", canceled: "Skipped", ready: "Up next", waiting: "Waiting" }[state] ?? state;
}

export function StepDot({ state, size = "h-2 w-2" }: { state: string; size?: string }) {
  const cls =
    state === "completed" ? "bg-emerald-500" :
    state === "claimed" ? "bg-[#5b5fe0] pulse-dot" :
    state === "blocked" ? "bg-amber-400 pulse-dot" :
    state === "failed" ? "bg-rose-500" :
    state === "ready" ? "bg-[#a5a8ff]" : "bg-black/15";
  return <span className={`inline-block shrink-0 rounded-full ${size} ${cls}`} />;
}

/** Seven segments, one per agent. */
export function Progress({ steps }: { steps: Run["steps"] }) {
  return (
    <div className="flex gap-1">
      {steps.map((s) => (
        <div key={s.step} className="group relative flex-1">
          <div
            className={`h-1.5 rounded-full ${
              s.state === "completed" ? "bg-emerald-500" :
              s.state === "claimed" ? "shimmer" :
              s.state === "blocked" ? "bg-amber-400" :
              s.state === "failed" ? "bg-rose-500" : "bg-black/[0.08]"
            }`}
          />
          <div className="pointer-events-none absolute -top-8 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-[#16132e] px-2 py-1 text-[11px] font-medium text-white group-hover:block">
            {LABEL[s.step]} · {stateText(s.state)}
          </div>
        </div>
      ))}
    </div>
  );
}

export function runStatus(r: Run) {
  if (r.merged) return { text: "Routed", cls: "bg-emerald-50 text-emerald-700 ring-emerald-600/20" };
  if (r.steps.some((s) => s.state === "failed")) return { text: "Failed", cls: "bg-rose-50 text-rose-700 ring-rose-600/20" };
  if (r.steps.find((s) => s.step === "gate")?.result === "fail") return { text: "Not routed", cls: "bg-black/[0.04] text-black/60 ring-black/10" };
  if (r.steps.find((s) => s.step === "review")?.state === "blocked") return { text: r.approved ? "Merging" : "Needs approval", cls: "bg-amber-50 text-amber-800 ring-amber-600/20" };
  const at = r.steps.find((s) => s.state === "claimed");
  return { text: at ? `${LABEL[at.step]}…` : "Queued", cls: "bg-[#eef0ff] text-[#3b3fb8] ring-[#5b5fe0]/20" };
}

export function ago(iso: string) {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  return m < 1 ? "just now" : m < 60 ? `${m}m ago` : `${Math.round(m / 60)}h ago`;
}

function StartRun() {
  const [model, setModel] = useState(CANDIDATES[0]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  async function start() {
    setBusy(true);
    setNote(null);
    const r = await fetch("/api/runs", { method: "POST", body: JSON.stringify({ model }) }).then((x) => x.json()).catch((e) => ({ ok: false, error: String(e) }));
    setBusy(false);
    setNote(r.ok ? "Posted to the Board. The planner picks it up in a few seconds." : r.error);
  }
  return (
    <div className="flex flex-col items-start gap-1.5 sm:items-end">
      <div className="flex items-center gap-1 rounded-full border border-black/10 bg-white p-1 pl-3 shadow-sm">
        <select value={model} onChange={(e) => setModel(e.target.value)} className="bg-transparent font-mono text-[13px] text-[#16132e] outline-none">
          {CANDIDATES.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
        <button onClick={start} disabled={busy} className="h-8 rounded-full bg-[#16132e] px-4 text-[13px] font-semibold text-white transition hover:bg-[#2a2550] disabled:opacity-50">
          {busy ? "Posting…" : "Start a run"}
        </button>
      </div>
      {note && <p className="text-xs text-[#16132e]/55">{note}</p>}
    </div>
  );
}

/** The live board: every run, its seven handoffs, and what it waits for. */
export function BoardView({ compact = false }: { compact?: boolean }) {
  const { runs, error } = useRuns();
  const waiting = runs?.filter((r) => runStatus(r).text === "Needs approval").length ?? 0;
  const shown = compact ? runs?.slice(0, 4) : runs;
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="font-mono text-[13px] font-medium text-[#16132e]/70">#routable</span>
          {runs && <span className="text-[13px] text-[#16132e]/50">{runs.length} runs{waiting ? ` · ${waiting} need${waiting === 1 ? "s" : ""} approval` : ""}</span>}
          <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500 pulse-dot" />Live</span>
        </div>
        {!compact && <StartRun />}
      </div>
      <div className="border-t border-black/[0.06]">
        {runs === null && <div className="px-5 py-12 text-center text-sm text-[#16132e]/45">Reading the board…</div>}
        {runs?.length === 0 && <div className="px-5 py-12 text-center text-sm text-[#16132e]/45">{error ? `Board error: ${error}` : "No runs yet. Start one above."}</div>}
        {shown?.map((r) => {
          const st = runStatus(r);
          const done = r.steps.filter((s) => s.state === "completed").length;
          return (
            <Link key={r.runId} href={`/runs/${r.runId}`} className="grid grid-cols-1 items-center gap-3 border-b border-black/[0.05] px-5 py-4 transition last:border-0 hover:bg-[#f9f9fc] sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1.6fr)_auto] sm:gap-6">
              <div className="min-w-0">
                <div className="truncate font-mono text-[14px] font-medium text-[#16132e]">{r.model}</div>
                <div className="mt-0.5 text-xs text-[#16132e]/45">Started {ago(r.createdAt)} · {done}/7 handoffs</div>
              </div>
              <Progress steps={r.steps} />
              <div className="flex items-center gap-3 sm:justify-end">
                <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${st.cls}`}>{st.text}</span>
                <span className="text-[#16132e]/30">→</span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

/** A product window frame around a live view. */
export function AppWindow({ children, title }: { children: React.ReactNode; title: string }) {
  return (
    <div className="overflow-hidden rounded-[20px] border border-black/[0.08] bg-white shadow-[0_30px_80px_-20px_rgba(22,19,46,0.25)]">
      <div className="flex items-center gap-2 border-b border-black/[0.06] bg-[#fafafd] px-4 py-3">
        <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
        <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
        <span className="h-3 w-3 rounded-full bg-[#28c840]" />
        <span className="ml-3 rounded-md bg-black/[0.04] px-3 py-1 font-mono text-[12px] text-[#16132e]/55">{title}</span>
      </div>
      {children}
    </div>
  );
}

/** Which group a run is in, for the sidebar counts and the list view. */
export type Group = "approval" | "running" | "routed" | "stopped";
export function runGroup(r: Run): Group {
  if (r.merged) return "routed";
  if (r.steps.some((s) => s.state === "failed" || s.state === "canceled")) return "stopped";
  if (r.steps.find((s) => s.step === "gate")?.result === "fail") return "stopped";
  if (r.steps.find((s) => s.step === "review")?.state === "blocked") return "approval";
  return "running";
}
export const GROUP_LABEL: Record<Group, string> = { approval: "Needs approval", running: "Running", routed: "Routed", stopped: "Stopped" };

/** A small status circle, in the style of a task list. */
export function StatusIcon({ group, className = "" }: { group: Group; className?: string }) {
  const c = `size-[18px] shrink-0 ${className}`;
  if (group === "routed")
    return (
      <svg viewBox="0 0 18 18" className={c}><circle cx="9" cy="9" r="8" className="fill-emerald-500" /><path d="M5.5 9.2l2.3 2.2 4.7-4.8" stroke="white" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
    );
  if (group === "approval")
    return (
      <svg viewBox="0 0 18 18" className={c}><circle cx="9" cy="9" r="7.25" fill="none" strokeWidth="1.5" className="stroke-amber-500" /><path d="M9 9V5.2A3.8 3.8 0 0 1 12.8 9Z" className="fill-amber-500" /><circle cx="9" cy="9" r="3.8" fill="none" className="stroke-amber-500" strokeWidth="0" /></svg>
    );
  if (group === "running")
    return (
      <svg viewBox="0 0 18 18" className={c}><circle cx="9" cy="9" r="7.25" fill="none" strokeWidth="1.5" className="stroke-[#5b5fe0]" /><path d="M9 4.2a4.8 4.8 0 0 1 0 9.6Z" className="fill-[#5b5fe0]" /></svg>
    );
  return (
    <svg viewBox="0 0 18 18" className={c}><circle cx="9" cy="9" r="7.25" fill="none" strokeWidth="1.5" strokeDasharray="2.6 2.4" className="stroke-black/35" /></svg>
  );
}
