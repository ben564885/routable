"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const STEPS = ["spec", "adapter", "bench", "gate", "wiring", "qa", "review"] as const;
const LABEL: Record<string, string> = { spec: "Spec", adapter: "Adapter", bench: "Bench", gate: "Gate", wiring: "Wiring", qa: "QA", review: "Review" };
const WHO: Record<string, string> = { spec: "planner", adapter: "adapter-droid", bench: "bench", gate: "gate", wiring: "wiring-droid", qa: "qa", review: "release" };

type Run = {
  runId: string;
  model: string;
  createdAt: string;
  approved: boolean;
  merged: boolean;
  steps: { step: string; id: string; state: string; result: string | null }[];
};

export function useRuns(intervalMs = 4000) {
  const [runs, setRuns] = useState<Run[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    const tick = async () => {
      try {
        const r = await fetch("/api/runs", { cache: "no-store" }).then((x) => x.json());
        if (!live) return;
        setRuns(r.runs);
        setError(r.error ?? null);
      } catch (e) {
        if (live) setError((e as Error).message);
      }
    };
    tick();
    const id = setInterval(tick, intervalMs);
    return () => { live = false; clearInterval(id); };
  }, [intervalMs]);
  return { runs, error };
}

export function StepDot({ state }: { state: string }) {
  const cls =
    state === "completed" ? "bg-emerald-400" :
    state === "claimed" ? "bg-sky-400 pulse-dot" :
    state === "blocked" ? "bg-amber-400 pulse-dot" :
    state === "failed" ? "bg-rose-500" :
    state === "canceled" ? "bg-white/20" :
    state === "ready" ? "bg-white/60" : "bg-white/15";
  return <span className={`inline-block h-2 w-2 shrink-0 rounded-full ${cls}`} />;
}

export function stateText(state: string) {
  return { completed: "done", claimed: "working", blocked: "needs you", failed: "failed", canceled: "skipped", ready: "ready", waiting: "waiting" }[state] ?? state;
}

function status(r: Run) {
  if (r.merged) return { text: "Routed", cls: "bg-emerald-400/15 text-emerald-300" };
  if (r.steps.some((s) => s.state === "failed")) return { text: "Failed", cls: "bg-rose-500/15 text-rose-300" };
  if (r.steps.find((s) => s.step === "gate")?.result === "fail") return { text: "Not routed", cls: "bg-white/10 text-white/60" };
  if (r.steps.find((s) => s.step === "review")?.state === "blocked") return { text: r.approved ? "Merging" : "Needs approval", cls: "bg-amber-400/15 text-amber-300" };
  return { text: "In progress", cls: "bg-sky-400/15 text-sky-300" };
}

const CANDIDATES = ["elevenlabs/scribe-v2", "google/gemini-3.5-transcribe", "fish-audio/transcribe-2-pro", "fish-audio/transcribe-1", "assemblyai/stt-3.7"];

function StartRun() {
  const [model, setModel] = useState(CANDIDATES[0]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  async function start() {
    setBusy(true);
    setNote(null);
    const r = await fetch("/api/runs", { method: "POST", body: JSON.stringify({ model }) }).then((x) => x.json()).catch((e) => ({ ok: false, error: String(e) }));
    setBusy(false);
    setNote(r.ok ? "Run posted to the Board. The planner picks it up in a few seconds." : r.error);
  }
  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] p-1 pl-4">
        <span className="text-xs font-semibold uppercase tracking-[0.12em] text-white/45">New model</span>
        <select value={model} onChange={(e) => setModel(e.target.value)} className="bg-transparent font-mono text-sm text-white outline-none">
          {CANDIDATES.map((m) => <option key={m} value={m} className="bg-[#0d0b1a]">{m}</option>)}
        </select>
        <button onClick={start} disabled={busy} className="h-9 rounded-full bg-white px-4 text-sm font-semibold text-[#16132e] transition hover:bg-[#eef0ff] disabled:opacity-50">
          {busy ? "Posting…" : "Start a run"}
        </button>
      </div>
      {note && <p className="text-xs text-white/60">{note}</p>}
    </div>
  );
}

export function BoardView() {
  const { runs, error } = useRuns();
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-[-0.03em] sm:text-3xl">The board</h2>
          <p className="mt-1 text-white/60">Live from Vercel Board, channel <code className="font-mono text-white/80">routable</code>. Updates every few seconds.</p>
        </div>
        <StartRun />
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-white/55">
          {[["completed", "done"], ["claimed", "working"], ["blocked", "needs you"], ["failed", "failed"]].map(([s, t]) => (
            <span key={s} className="flex items-center gap-1.5"><StepDot state={s} /> {t}</span>
          ))}
        </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-white/10">
        <div className="hidden grid-cols-[minmax(0,1.6fr)_repeat(7,minmax(0,1fr))_minmax(0,0.9fr)] gap-2 border-b border-white/10 bg-white/[0.03] px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/45 md:grid">
          <div>Model</div>
          {STEPS.map((s) => <div key={s}>{LABEL[s]}</div>)}
          <div className="text-right">Status</div>
        </div>
        {runs === null && <div className="px-4 py-10 text-center text-white/45">Reading the board…</div>}
        {runs?.length === 0 && <div className="px-4 py-10 text-center text-white/45">{error ? `Board error: ${error}` : "No runs yet."}</div>}
        {runs?.map((r) => {
          const st = status(r);
          return (
            <Link
              key={r.runId}
              href={`/runs/${r.runId}`}
              className="grid grid-cols-1 gap-3 border-b border-white/[0.06] px-4 py-4 transition last:border-0 hover:bg-white/[0.03] md:grid-cols-[minmax(0,1.6fr)_repeat(7,minmax(0,1fr))_minmax(0,0.9fr)] md:items-center md:gap-2"
            >
              <div className="min-w-0">
                <div className="truncate font-mono text-sm text-white">{r.model}</div>
                <div className="text-xs text-white/40">{new Date(r.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} · {r.runId.split("-").pop()}</div>
              </div>
              {r.steps.map((s) => (
                <div key={s.step} className="flex items-center gap-2 text-xs text-white/70" title={`${WHO[s.step]}: ${s.result ?? stateText(s.state)}`}>
                  <StepDot state={s.state} />
                  <span className="md:hidden font-medium text-white/80">{LABEL[s.step]}</span>
                  <span className="truncate">{stateText(s.state)}</span>
                </div>
              ))}
              <div className="md:text-right">
                <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${st.cls}`}>{st.text}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
