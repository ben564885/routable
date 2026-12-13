"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { LayoutList, Loader2, SendHorizontal } from "lucide-react";
import { KIND, LABEL, Progress, StatusIcon, StepDot, ago, runGroup, runStatus, stateText, type Run } from "../../../board-view";
import { TopBar } from "../../topbar";
import { Button } from "@/components/ui/button";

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

  if (!data) return <><TopBar icon={LayoutList} crumbs={["routable", "Runs", "…"]} /><div className="py-32 text-center text-[14px] text-[#16132e]/45">Reading the board…</div></>;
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
    <>
      <TopBar icon={LayoutList} crumbs={["routable", <Link key="r" href="/board" className="hover:text-[#16132e]">Runs</Link>, run.model]} />
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/[0.06] px-6 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <StatusIcon group={runGroup(run)} />
          <h1 className="truncate font-display text-[22px] font-bold tracking-[-0.03em]">{run.model}</h1>
          <span className={`inline-flex rounded-full px-2 py-0.5 text-[12px] font-medium ring-1 ring-inset ${st.cls}`}>{st.text}</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-[13px] text-[#16132e]/45">Started {ago(run.createdAt)} · 7 Board tasks</span>
          <div className="w-56"><Progress steps={run.steps} /></div>
        </div>
      </div>
      <div className="px-6 pb-12 pt-8">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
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
                      <div key={m.id} className="rounded-xl border border-black/[0.06] bg-white px-4 py-3 shadow-[0_1px_2px_rgba(22,19,46,0.04)]">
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
          <Composer id={id} />
        </ol>

        <aside className="lg:sticky lg:top-4 lg:self-start">
          <div className="rounded-2xl border border-black/[0.06] bg-[#f7f7f9] p-4">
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
                  className="mt-4 h-11 w-full rounded-xl bg-[#16132e] text-[14px] font-medium text-white shadow-sm transition hover:bg-[#2a2550] disabled:cursor-not-allowed disabled:bg-black/10 disabled:text-black/35"
                >
                  {run.approved ? "Approved · merging…" : busy ? "Approving…" : "Approve & merge"}
                </button>
                <p className="mt-2.5 text-center text-xs leading-relaxed text-[#16132e]/45">
                  {canApprove ? "Merges the PR into main. Vercel redeploys the Models page." : run.approved ? "The release agent is merging." : "Opens when all agent steps are done."}
                </p>
              </>
            )}
            {prUrl && <a href={prUrl} className="mt-2 flex h-10 items-center justify-center rounded-xl border border-black/[0.09] bg-white text-[14px] font-medium shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition hover:bg-black/[0.03]">View PR on GitHub ↗</a>}
            {note && <p className="mt-3 text-sm text-[#16132e]/70">{note}</p>}
          </div>
        </aside>
      </div>
      </div>
    </>
  );
}

/** Reply in the run's Board thread. "approve" or "reject" here does the same as in Slack. */
function Composer({ id }: { id: string }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  async function send() {
    if (!text.trim()) return;
    setBusy(true);
    const r = await fetch(`/api/runs/${id}/reply`, { method: "POST", body: JSON.stringify({ text }) }).then((x) => x.json()).catch((e) => ({ ok: false, error: String(e) }));
    setBusy(false);
    setNote(r.ok ? "Posted to the run thread on Vercel Board and in Slack." : r.error);
    if (r.ok) setText("");
  }
  return (
    <li className="relative flex gap-4">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-amber-100 text-[11px] font-bold text-amber-800 ring-4 ring-white">You</span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 rounded-xl border border-black/[0.09] bg-white p-1.5 pl-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] focus-within:ring-2 focus-within:ring-[#5b5fe0]/25">
          <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Reply to the thread… (try: approve)" className="h-8 flex-1 bg-transparent text-[14px] outline-none placeholder:text-[#16132e]/40" />
          <Button size="sm" onClick={send} disabled={busy || !text.trim()}>{busy ? <Loader2 className="animate-spin" /> : <SendHorizontal />}Send</Button>
        </div>
        {note && <p className="mt-2 text-[12.5px] text-[#16132e]/55">{note}</p>}
      </div>
    </li>
  );
}
