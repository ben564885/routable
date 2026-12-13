"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Loader2, SendHorizontal } from "lucide-react";
import { KIND, LABEL, Progress, StepDot, ago, runStatus, stateText, type Run } from "../../../board-view";
import { PageHeader } from "../../topbar";
import { StatusBadge } from "../../runs-table";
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

  if (!data) return <><PageHeader title="Run" back="/board" /><div className="p-card py-16 text-center text-[13px] text-[#616161]">Reading the board…</div></>;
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
      <PageHeader
        back="/board"
        crumb="Runs"
        title={run.model}
        badge={<StatusBadge r={run} />}
        actions={<span className="text-[12px] text-[#616161]">Started {ago(run.createdAt)} · 7 Board tasks</span>}
      />
      <BoardTrace data={data} />
      <div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <ol className="p-card relative space-y-6 p-4 before:absolute before:bottom-8 before:left-8 before:top-8 before:w-px before:bg-[#ebebeb]">
          {data.threads.map((t) => {
            const msgs = t.thread?.replies ?? [];
            return (
              <li key={t.step} className="relative flex gap-4">
                <Avatar step={t.step} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-1">
                    <h3 className="text-[14px] font-[650]">{LABEL[t.step]}</h3>
                    <span className="rounded-lg bg-[rgba(0,0,0,0.06)] px-1.5 py-px text-[12px] font-[550] text-[#616161]">{KIND[t.step]}</span>
                    <span className="flex items-center gap-1.5 text-xs text-[#16132e]/50"><StepDot state={t.state} size="h-1.5 w-1.5" />{stateText(t.state)}</span>
                  </div>
                  {msgs.length === 0 && <p className="mt-1.5 text-sm text-[#16132e]/40">Waits for the step before it.</p>}
                  <div className="mt-2.5 space-y-2">
                    {msgs.map((m) => (
                      <div key={m.id} className="rounded-[10px] bg-[#f7f7f7] px-3 py-2.5">
                        <div className="mb-1 flex items-center gap-2 text-[11px] text-[#16132e]/45">
                          <span className="font-mono font-medium text-[#16132e]/70">{who(m)}</span>· {time(m.createdAt)}
                        </div>
                        <div className="post text-[13px] leading-5 text-[#303030]">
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
          <div className="p-card p-4">
            <div className="text-[13px] font-[650] text-[#303030]">Decision</div>
            <dl className="mt-2 divide-y divide-[#ebebeb]">
              {facts.map(([k, v]) => (
                <div key={k} className="flex items-center justify-between py-2 text-[13px]">
                  <dt className="text-[#616161]">{k}</dt>
                  <dd className="font-[650] tabular-nums">{v ?? <span className="text-[#16132e]/30">–</span>}</dd>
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
                  className="p-btn-primary mt-3 !h-8 w-full !text-[13px]"
                >
                  {run.approved ? "Approved · merging…" : busy ? "Approving…" : "Approve & merge"}
                </button>
                <p className="mt-2 text-center text-[12px] leading-4 text-[#8a8a8a]">
                  {canApprove ? "Merges the PR into main. Vercel redeploys the Models page." : run.approved ? "The release agent is merging." : "Opens when all agent steps are done."}
                </p>
              </>
            )}
            {prUrl && <a href={prUrl} className="p-btn mt-2 !h-8 w-full !text-[13px]">View PR on GitHub ↗</a>}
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
        <div className="flex items-center gap-2 rounded-lg border border-[#8a8a8a] bg-[#fdfdfd] p-1 pl-3 focus-within:border-[#303030]">
          <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Reply to the thread… (try: approve)" className="h-7 flex-1 bg-transparent text-[13px] outline-none placeholder:text-[#8a8a8a]" />
          <Button size="sm" onClick={send} disabled={busy || !text.trim()}>{busy ? <Loader2 className="animate-spin" /> : <SendHorizontal />}Send</Button>
        </div>
        {note && <p className="mt-2 text-[12.5px] text-[#16132e]/55">{note}</p>}
      </div>
    </li>
  );
}

const WHO: Record<string, string> = { spec: "planner", adapter: "adapter-droid", bench: "bench", gate: "gate", wiring: "wiring-droid", qa: "qa", review: "release" };
const STATE_STYLE: Record<string, string> = {
  completed: "bg-[#affebf] text-[#014b40]",
  claimed: "bg-[#e0f0ff] text-[#00527c]",
  blocked: "bg-[#ffd6a4] text-[#5e4200]",
  ready: "bg-[rgba(0,0,0,0.06)] text-[#616161]",
  waiting: "bg-[rgba(0,0,0,0.06)] text-[#616161]",
  canceled: "bg-[rgba(0,0,0,0.06)] text-[#8a8a8a] line-through",
  failed: "bg-[#fedad9] text-[#8e1f0b]",
};

/** The run as Vercel Board sees it: one row per Board task, who claimed it, what it needs, and its state. */
function BoardTrace({ data }: { data: Data }) {
  const run = data.run as Run & { rootId?: string };
  const steps = run.steps as (Run["steps"][number] & { needs?: string[]; epoch?: number })[];
  const byId = Object.fromEntries(steps.map((s) => [s.id, s.step]));
  const done = steps.filter((x) => x.state === "completed").length;
  return (
    <div className="p-card mb-4 overflow-hidden">
      <div className="flex items-center justify-between px-4 pb-2 pt-3">
        <div>
          <div className="text-[13px] font-[650]">Board trace</div>
          <div className="text-[12px] text-[#616161]">Vercel Board · #routable · one task per agent, each claimed by its own profile</div>
        </div>
        <span className="text-[12px] font-[550] text-[#616161]">{done}/7 handed off</span>
      </div>
      <div className="px-4 pb-3"><Progress steps={run.steps} /></div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-[12px]">
          <thead className="bg-[#f7f7f7] text-[#616161]">
            <tr>{["Task", "Board ID", "Claimed by", "Needs", "State", "Result"].map((h) => <th key={h} className="whitespace-nowrap px-4 py-1.5 font-[550]">{h}</th>)}</tr>
          </thead>
          <tbody>
            {steps.map((s, i) => {
              const t = data.threads.find((x) => x.step === s.step);
              const claimer = t?.thread?.replies.find((m) => m.by?.profile)?.by.profile ?? WHO[s.step];
              return (
                <tr key={s.step} className="border-t border-[#ebebeb]">
                  <td className="whitespace-nowrap px-4 py-2 font-[650] text-[#303030]">{i + 1}. {LABEL[s.step as keyof typeof LABEL]}<span className="ml-1.5 font-[450] text-[#8a8a8a]">{KIND[s.step as keyof typeof KIND]}</span></td>
                  <td className="whitespace-nowrap px-4 py-2 font-mono text-[11px] text-[#616161]" title={s.id}>{s.id ? `${s.id.slice(0, 12)}…` : "—"}</td>
                  <td className="whitespace-nowrap px-4 py-2 font-mono text-[11px] text-[#303030]">{s.state === "ready" || s.state === "waiting" ? <span className="text-[#8a8a8a]">open</span> : claimer}</td>
                  <td className="whitespace-nowrap px-4 py-2 text-[#616161]">{s.needs?.length ? s.needs.map((n) => LABEL[byId[n] as keyof typeof LABEL] ?? n.slice(0, 8)).join(", ") : <span className="text-[#8a8a8a]">intake</span>}</td>
                  <td className="whitespace-nowrap px-4 py-2"><span className={`rounded-md px-1.5 py-0.5 text-[11px] font-[550] ${STATE_STYLE[s.state] ?? STATE_STYLE.ready}`}>{s.state}</span></td>
                  <td className="max-w-[320px] truncate px-4 py-2 text-[#616161]" title={s.result ?? ""}>{s.result ?? ""}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

