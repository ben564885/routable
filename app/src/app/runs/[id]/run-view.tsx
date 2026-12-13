"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { StepDot, stateText } from "../../board-view";

const LABEL: Record<string, string> = { spec: "Spec", adapter: "Adapter", bench: "Bench", gate: "Gate", wiring: "Wiring", qa: "QA", review: "Review" };
const KIND: Record<string, string> = { spec: "AI SDK · AI Gateway", adapter: "Factory Droid", bench: "Vercel Sandbox", gate: "Rule", wiring: "Factory Droid", qa: "Vercel Sandbox", review: "Human gate" };

type Msg = { id: string; text: string; createdAt: string; by: { handle?: string; name?: string; profile?: string | null } };
type Data = {
  run: { runId: string; model: string; approved: boolean; merged: boolean; steps: { step: string; state: string; result: string | null }[] };
  root: { message: Msg; replies: Msg[] };
  threads: { step: string; state: string; result: string | null; thread: { message: Msg; replies: Msg[] } | null }[];
};

const who = (m: Msg) => m.by?.profile ?? m.by?.handle ?? m.by?.name ?? "agent";
const time = (s: string) => new Date(s).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" });

export function RunView({ id }: { id: string }) {
  const [data, setData] = useState<Data | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    const tick = () => fetch(`/api/runs/${id}`, { cache: "no-store" }).then((r) => r.json()).then((d) => live && !d.error && setData(d)).catch(() => {});
    tick();
    const t = setInterval(tick, 4000);
    return () => { live = false; clearInterval(t); };
  }, [id]);

  if (!data) return <div className="py-24 text-center text-white/45">Reading the board…</div>;
  const { run } = data;
  const review = run.steps.find((s) => s.step === "review");
  const canApprove = review?.state === "blocked" && !run.approved && !run.merged;
  const prUrl = data.threads.flatMap((t) => [t.thread?.message, ...(t.thread?.replies ?? [])]).map((m) => m?.text.match(/https:\/\/github\.com\/\S+\/pull\/\d+/)?.[0]).find(Boolean);

  async function approve() {
    setBusy(true);
    const r = await fetch(`/api/runs/${id}/approve`, { method: "POST", body: JSON.stringify({ name: "Voxline platform lead" }) }).then((x) => x.json());
    setNote(r.ok ? "Approved. The release agent merges the PR now." : `Could not approve: ${r.error}`);
    setBusy(false);
  }

  return (
    <div>
      <Link href="/#board" className="text-sm text-white/50 hover:text-white">← Board</Link>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-6">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.14em] text-white/40">Run {run.runId.split("-").pop()}</div>
          <h1 className="font-display mt-1 font-mono text-3xl font-bold tracking-[-0.03em] sm:text-4xl">{run.model}</h1>
        </div>
        <div className="flex items-center gap-3">
          {prUrl && <a href={prUrl} className="inline-flex h-11 items-center rounded-full border border-white/20 px-5 text-sm font-semibold hover:bg-white/10">View PR ↗</a>}
          {run.merged ? (
            <span className="inline-flex h-11 items-center rounded-full bg-emerald-400/15 px-5 text-sm font-semibold text-emerald-300">Merged · routed</span>
          ) : (
            <button
              onClick={approve}
              disabled={!canApprove || busy}
              className="inline-flex h-11 items-center rounded-full bg-white px-6 text-sm font-semibold text-black transition hover:bg-white/85 disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-white/40"
            >
              {run.approved ? "Approved · merging…" : busy ? "Approving…" : "Approve & merge"}
            </button>
          )}
        </div>
      </div>
      {note && <p className="mt-3 text-sm text-white/70">{note}</p>}

      <div className="mt-8 grid grid-cols-7 gap-1.5">
        {run.steps.map((s) => (
          <div key={s.step} className="rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold"><StepDot state={s.state} /> {LABEL[s.step]}</div>
            <div className="mt-0.5 truncate text-[11px] text-white/45">{stateText(s.state)}</div>
          </div>
        ))}
      </div>

      <ol className="relative mt-10 space-y-6 border-l border-white/10 pl-6">
        {data.threads.map((t) => {
          const msgs = t.thread ? [...t.thread.replies] : [];
          return (
            <li key={t.step} className="relative">
              <span className="absolute -left-[29px] top-1.5"><StepDot state={t.state} /></span>
              <div className="flex flex-wrap items-baseline gap-x-3">
                <h3 className="font-display text-lg font-bold tracking-[-0.02em]">{LABEL[t.step]}</h3>
                <span className="text-xs text-white/45">{KIND[t.step]} · {stateText(t.state)}</span>
              </div>
              {msgs.length === 0 && <p className="mt-1 text-sm text-white/35">Waiting for the step before it.</p>}
              <div className="mt-2 space-y-2">
                {msgs.map((m) => (
                  <div key={m.id} className="rounded-xl border border-white/[0.08] bg-white/[0.025] px-4 py-3">
                    <div className="mb-1 flex items-center gap-2 text-xs text-white/45">
                      <span className="font-mono text-white/70">{who(m)}</span> · {time(m.createdAt)}
                    </div>
                    <div className="post text-sm leading-relaxed text-white/85">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.text}</ReactMarkdown>
                    </div>
                  </div>
                ))}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
