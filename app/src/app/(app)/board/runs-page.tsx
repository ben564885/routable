"use client";

import Link from "next/link";
import { useState } from "react";
import { Columns3, Hash, List, Loader2, Plus } from "lucide-react";
import { KIND, LABEL, STEPS, StatusIcon, runGroup, useRuns, type Run } from "../../board-view";
import { RunGroup, groupRuns } from "../runs-table";
import { TopBar } from "../topbar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const CANDIDATES = ["elevenlabs/scribe-v2", "google/gemini-3.5-transcribe", "fish-audio/transcribe-2-pro", "fish-audio/transcribe-1", "assemblyai/stt-3.7"];

function StartRun() {
  const [open, setOpen] = useState(false);
  const [model, setModel] = useState(CANDIDATES[2]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  async function start() {
    setBusy(true);
    const r = await fetch("/api/runs", { method: "POST", body: JSON.stringify({ model }) }).then((x) => x.json()).catch((e) => ({ ok: false, error: String(e) }));
    setBusy(false);
    setNote(r.ok ? "Posted to #routable. The planner claims it in a few seconds." : r.error);
    if (r.ok) setTimeout(() => { setOpen(false); setNote(null); }, 2500);
  }
  return (
    <div className="relative">
      <Button onClick={() => setOpen(!open)}><Plus />New run</Button>
      {open && (
        <div className="absolute right-0 top-11 z-20 w-80 rounded-2xl border border-black/[0.08] bg-white p-4 shadow-[0_20px_50px_-12px_rgba(22,19,46,0.25)]">
          <div className="text-[14px] font-medium">Add a new speech model</div>
          <p className="mt-1 text-[13px] text-[#16132e]/55">Posts a run to #routable. You can also write <span className="font-mono">add &lt;model&gt;</span> in Slack.</p>
          <select value={model} onChange={(e) => setModel(e.target.value)} className="mt-3 h-9 w-full rounded-xl border border-black/[0.09] px-2.5 font-mono text-[13px] outline-none">
            {CANDIDATES.map((m) => <option key={m}>{m}</option>)}
          </select>
          <Button className="mt-3 w-full" onClick={start} disabled={busy}>{busy && <Loader2 className="animate-spin" />}Start run</Button>
          {note && <p className="mt-2 text-[12.5px] text-[#16132e]/60">{note}</p>}
        </div>
      )}
    </div>
  );
}

/** Pipeline view: one column per Board task, each run in the column of the step it is at. */
function Pipeline({ runs }: { runs: Run[] }) {
  const where = (r: Run) => (r.merged ? "done" : (r.steps.find((s) => s.state === "claimed" || s.state === "blocked" || s.state === "ready" || s.state === "failed") ?? r.steps.find((s) => s.state !== "completed"))?.step ?? "done");
  return (
    <div className="mt-2 grid grid-cols-7 gap-3 overflow-x-auto">
      {STEPS.map((step) => {
        const here = runs.filter((r) => where(r) === step);
        return (
          <div key={step} className="min-w-[150px] rounded-2xl bg-[#f7f7f9] p-2.5">
            <div className="flex items-baseline justify-between px-1.5 pb-2.5 pt-1">
              <span className="text-[14px] font-medium">{LABEL[step]}</span>
              <span className="text-[12px] text-[#16132e]/40">{here.length}</span>
            </div>
            <div className="px-1.5 pb-2 text-[11.5px] text-[#16132e]/40">{KIND[step]}</div>
            <div className="space-y-2">
              {here.map((r) => (
                <Link key={r.runId} href={`/runs/${r.runId}`} className="block rounded-xl border border-black/[0.06] bg-white p-3 shadow-[0_1px_2px_rgba(22,19,46,0.05)] transition hover:shadow-md">
                  <div className="flex items-start gap-2"><StatusIcon group={runGroup(r)} className="mt-px" /><span className="text-[13px] font-medium leading-snug">{r.model}</span></div>
                </Link>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function RunsPage({ only }: { only?: "approval" }) {
  const { runs, error } = useRuns();
  const [view, setView] = useState<"list" | "pipeline">("list");
  const shown = only ? runs?.filter((r) => runGroup(r) === only) : runs;
  const title = only ? "Inbox" : "Runs";
  return (
    <>
      <TopBar icon={Hash} crumbs={["routable", title]} />
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/[0.06] px-6 py-3.5">
        <div className="flex items-center gap-4">
          <h1 className="font-display text-[22px] font-bold tracking-[-0.03em]">{title}</h1>
          {!only && (
            <>
              <span className="h-5 w-px bg-black/10" />
              <div className="flex items-center gap-1">
                {([["list", List, "List"], ["pipeline", Columns3, "Pipeline"]] as const).map(([v, Icon, label]) => (
                  <button key={v} onClick={() => setView(v)} className={cn("flex h-9 items-center gap-2 rounded-xl px-3 text-[14.5px] transition", view === v ? "bg-[#f3f3f6] font-medium text-[#16132e]" : "text-[#16132e]/55 hover:text-[#16132e]")}>
                    <Icon className="size-[17px]" strokeWidth={1.8} />{label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="mr-1 flex items-center gap-1.5 text-[13px] text-[#16132e]/50"><span className="size-1.5 rounded-full bg-emerald-500 pulse-dot" />Live from Vercel Board</span>
          <StartRun />
        </div>
      </div>
      <div className="px-6 pb-12 pt-6">
        {shown === undefined || shown === null ? (
          <div className="py-24 text-center text-[14px] text-[#16132e]/45">Reading the board…</div>
        ) : shown.length === 0 ? (
          <div className="py-24 text-center text-[14px] text-[#16132e]/45">{error ? `Board error: ${error}` : only ? "Nothing needs you right now." : "No runs yet."}</div>
        ) : view === "pipeline" && !only ? (
          <Pipeline runs={shown} />
        ) : (
          groupRuns(shown).map((g) => <RunGroup key={g.group} group={g.group} runs={g.runs} />)
        )}
      </div>
    </>
  );
}
