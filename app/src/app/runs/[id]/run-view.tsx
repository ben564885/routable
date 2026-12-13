"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { KIND, LABEL, Progress, StepDot, ago, runStatus, stateText, type Run } from "../../board-view";

type Msg = { id: string; text: string; createdAt: string; by: { handle?: string; name?: string; profile?: string | null } };
type Data = {
  run: Run;
  root: { message: Msg; replies: Msg[] };
  threads: { step: string; state: string; result: string | null; thread: { message: Msg; replies: Msg[] } | null }[];
};

const who = (m: Msg) => m.by?.profile ?? m.by?.handle ?? m.by?.name ?? "agent";
const time = (s: string) => new Date(s).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" });

function Avatar({ step }: { step: string }) {
  const human = step === "review";
  const droid = KIND[step] === "Factory Droid";
  return (
    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-[11px] font-bold ring-4 ring-white ${human ? "bg-amber-100 text-amber-800" : droid ? "bg-[#16132e] text-white" : "bg-[#eef0ff] text-[#3b3fb8]"}`}>
      {LABEL[step].slice(0, 2)}
    </span>
  );
}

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

  if (!data) return <div className="py-32 text-center text-[#16132e]/45">Reading the board…</div>;
  const { run } = data;
  const st = runStatus(run);
  const review = run.steps.find((s) => s.step === "review");
  const canApprove = review?.state === "blocked" && !run.approved && !run.merged;
  const all = data.threads.flatMap((t) => t.thread?.replies ?? []);
  const prUrl = all.map((m) => m.text.match(/https:\/\/github\.com\/\S+\/pull\/\d+/)?.[0]).find(Boolean);
  const qaPost = data.threads.find((t) => t.step === "qa")?.thread?.replies.findLast((m) => m.text.includes("QA "));
  const qaPassed = qaPost ? (qaPost.text.match(/✅/g) ?? []).length : null;
  const qaTotal = qaPost ? qaPassed! + (qaPost.text.match(/❌/g) ?? []).length : null;
  const price = run.steps.find((s) => s.step === "spec")?.result?.match(/\$[\d.]+\/min/)?.[0];
  const gate = run.steps.find((s) => s.step === "gate")?.result;
  const benchPost = data.threads.find((t) => t.step === "bench")?.thread?.replies.findLast((m) => m.text.includes("| Model"));
  const newRow = benchPost?.text.split("\n").find((l) => l.includes("(new)"))?.split("|").map((c) => c.trim());

  async function approve() {
    setBusy(true);
    const r = await fetch(`/api/runs/${id}/approve`, { method: "POST", body: JSON.stringify({ name: "Voxline platform lead" }) }).then((x) => x.json());
    setNote(r.ok ? "Approved. The release agent rebases, merges the PR, and Vercel redeploys the Models page." : `Could not approve: ${r.error}`);
    setBusy(false);
  }

  const facts: [string, string | undefined][] = [
    ["Price", price],
    ["WER", newRow?.[2]],
    ["p50 latency", newRow?.[3]],
    ["Gate", gate ? (gate === "pass" ? "Passed" : "Not routed") : undefined],
    ["QA", qaPassed !== null ? `${qaPassed}/${qaTotal} checks` : undefined],
  ];

  return (
    <div>
      <Link href="/board" className="text-sm font-medium text-[#16132e]/50 hover:text-[#16132e]">← Board</Link>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <h1 className="font-display font-mono text-3xl font-bold tracking-[-0.03em] sm:text-[2.4rem]">{run.model}</h1>
        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${st.cls}`}>{st.text}</span>
      </div>
      <p className="mt-2 text-sm text-[#16132e]/50">Run {run.runId.split("-").pop()} · started {ago(run.createdAt)} · a thread with 7 tasks on Vercel Board</p>
      <div className="mt-6 max-w-xl"><Progress steps={run.steps} /></div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <ol className="relative space-y-8 before:absolute before:bottom-4 before:left-4 before:top-4 before:w-px before:bg-black/[0.08]">
          {data.threads.map((t) => {
            const msgs = t.thread?.replies ?? [];
            return (
              <li key={t.step} className="relative flex gap-4">
                <Avatar step={t.step} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-1">
                    <h3 className="font-display text-[17px] font-bold tracking-[-0.02em]">{LABEL[t.step]}</h3>
                    <span className="rounded-full bg-black/[0.04] px-2 py-0.5 text-[11px] font-medium text-[#16132e]/60">{KIND[t.step]}</span>
                    <span className="flex items-center gap-1.5 text-xs text-[#16132e]/50"><StepDot state={t.state} size="h-1.5 w-1.5" />{stateText(t.state)}</span>
                  </div>
                  {msgs.length === 0 && <p className="mt-1.5 text-sm text-[#16132e]/40">Waits for the step before it.</p>}
                  <div className="mt-2.5 space-y-2">
                    {msgs.map((m) => (
                      <div key={m.id} className="rounded-2xl border border-black/[0.06] bg-white px-4 py-3 shadow-[0_1px_2px_rgba(22,19,46,0.04)]">
                        <div className="mb-1 flex items-center gap-2 text-[11px] text-[#16132e]/45">
                          <span className="font-mono font-medium text-[#16132e]/70">{who(m)}</span>· {time(m.createdAt)}
                        </div>
                        <div className="post text-[14px] leading-relaxed text-[#2a2748]">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.text}</ReactMarkdown>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          <div className="rounded-3xl border border-black/[0.07] bg-[#f6f6fb] p-5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#16132e]/45">Decision</div>
            <dl className="mt-3 divide-y divide-black/[0.06] rounded-2xl bg-white px-4 shadow-sm ring-1 ring-black/[0.05]">
              {facts.map(([k, v]) => (
                <div key={k} className="flex items-center justify-between py-2.5 text-sm">
                  <dt className="text-[#16132e]/55">{k}</dt>
                  <dd className="font-medium tabular-nums">{v ?? <span className="text-[#16132e]/30">–</span>}</dd>
                </div>
              ))}
            </dl>
            {run.merged ? (
              <div className="mt-4 rounded-2xl bg-emerald-50 p-4 text-sm font-medium text-emerald-800 ring-1 ring-emerald-600/15">
                Merged. <Link href="/models" className="underline underline-offset-2">See it on the Models page →</Link>
              </div>
            ) : (
              <>
                <button
                  onClick={approve}
                  disabled={!canApprove || busy}
                  className="mt-4 h-12 w-full rounded-full bg-[#16132e] text-[15px] font-semibold text-white transition hover:bg-[#2a2550] disabled:cursor-not-allowed disabled:bg-black/10 disabled:text-black/35"
                >
                  {run.approved ? "Approved · merging…" : busy ? "Approving…" : "Approve & merge"}
                </button>
                <p className="mt-2.5 text-center text-xs leading-relaxed text-[#16132e]/45">
                  {canApprove ? "Merges the PR into main. Vercel redeploys the Models page." : run.approved ? "The release agent is merging." : "Opens when all agent steps are done."}
                </p>
              </>
            )}
            {prUrl && <a href={prUrl} className="mt-3 flex h-10 items-center justify-center rounded-full border border-black/10 bg-white text-sm font-semibold transition hover:bg-black/[0.03]">View PR on GitHub ↗</a>}
            {note && <p className="mt-3 text-sm text-[#16132e]/70">{note}</p>}
          </div>
        </aside>
      </div>
    </div>
  );
}
