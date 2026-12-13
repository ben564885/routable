"use client";

import Link from "next/link";
import { useState } from "react";
import { Columns3, List, Loader2, Plus } from "lucide-react";
import { KIND, LABEL, STEPS, runGroup, useRuns, type Group, type Run } from "../../board-view";
import { RunsTable, StatusBadge, TABS } from "../runs-table";
import { PageHeader } from "../topbar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const CANDIDATES = ["elevenlabs/scribe-v2", "google/gemini-3.5-transcribe", "fish-audio/transcribe-2-pro", "fish-audio/transcribe-1", "assemblyai/stt-3.7"];

function StartRun() {
  const [open, setOpen] = useState(false);
  const [model, setModel] = useState(CANDIDATES[3]);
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
        <div className="p-card absolute right-0 top-9 z-20 w-80 p-4 shadow-[0_0_0_1px_rgba(0,0,0,0.07),0_8px_24px_-6px_rgba(26,26,26,0.25)]">
          <div className="text-[13px] font-[650]">Add a new speech model</div>
          <p className="mt-1 text-[13px] text-[#616161]">Posts a run to #routable. In Slack, write <span className="font-mono text-[12px]">add &lt;model&gt;</span>.</p>
          <select value={model} onChange={(e) => setModel(e.target.value)} className="mt-3 h-8 w-full rounded-lg border border-[#8a8a8a] bg-[#fdfdfd] px-2 text-[13px] outline-none focus:border-[#303030]">
            {CANDIDATES.map((m) => <option key={m}>{m}</option>)}
          </select>
          <Button className="mt-3 w-full" onClick={start} disabled={busy}>{busy && <Loader2 className="animate-spin" />}Start run</Button>
          {note && <p className="mt-2 text-[12px] text-[#616161]">{note}</p>}
        </div>
      )}
    </div>
  );
}

/** Pipeline view: one column per Board task. */
function Pipeline({ runs }: { runs: Run[] }) {
  const where = (r: Run) => (r.merged ? "done" : (r.steps.find((s) => ["claimed", "blocked", "ready", "failed"].includes(s.state)) ?? r.steps.find((s) => s.state !== "completed"))?.step ?? "done");
  return (
    <div className="grid grid-cols-7 gap-2 overflow-x-auto p-3">
      {STEPS.map((step) => {
        const here = runs.filter((r) => where(r) === step);
        return (
          <div key={step} className="min-w-[140px] rounded-[10px] bg-[#f7f7f7] p-2">
            <div className="flex items-center justify-between px-1 text-[12px] font-[650]">{LABEL[step]}<span className="font-[450] text-[#8a8a8a]">{here.length}</span></div>
            <div className="px-1 pb-2 text-[11px] text-[#8a8a8a]">{KIND[step]}</div>
            <div className="space-y-1.5">
              {here.map((r) => (
                <Link key={r.runId} href={`/runs/${r.runId}`} className="p-card block space-y-1.5 p-2 transition hover:bg-[#fafafa]">
                  <div className="text-[12px] font-[650] leading-snug">{r.model}</div>
                  <StatusBadge r={r} />
                </Link>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function RunsPage({ only }: { only?: Group }) {
  const { runs, error } = useRuns();
  const [tab, setTab] = useState<"all" | Group>(only ?? "all");
  const [view, setView] = useState<"list" | "pipeline">("list");
  const count = (id: "all" | Group) => (id === "all" ? runs?.length : runs?.filter((r) => runGroup(r) === id).length) ?? 0;
  const shown = tab === "all" ? runs : runs?.filter((r) => runGroup(r) === tab);
  return (
    <>
      <PageHeader title={only ? "Inbox" : "Runs"} actions={<StartRun />} />
      {only && <p className="-mt-2 mb-4 text-[13px] text-[#616161]">Runs that wait for a person. Approve here, or reply <span className="font-mono text-[12px]">approve</span> in the Slack thread.</p>}
      <div className="p-card">
        {!only && (
          <div className="flex items-center justify-between gap-2 px-2 py-1.5">
            <div className="flex items-center gap-0.5 overflow-x-auto">
              {TABS.map((t) => (
                <button key={t.id} onClick={() => setTab(t.id)} className={cn("flex h-7 items-center gap-1.5 rounded-lg px-3 text-[13px] transition-colors", tab === t.id ? "bg-[rgba(0,0,0,0.08)] font-[650] text-[#303030]" : "font-[450] text-[#616161] hover:bg-[rgba(0,0,0,0.05)]")}>
                  {t.label}{t.id !== "all" && count(t.id) > 0 && <span className="text-[12px] text-[#8a8a8a]">{count(t.id)}</span>}
                </button>
              ))}
            </div>
            <div className="flex rounded-lg p-0.5 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.1)]">
              {([["list", List], ["pipeline", Columns3]] as const).map(([v, Icon]) => (
                <button key={v} onClick={() => setView(v)} aria-label={v} className={cn("grid size-6 place-items-center rounded-md transition", view === v ? "bg-[rgba(0,0,0,0.08)] text-[#303030]" : "text-[#8a8a8a] hover:text-[#303030]")}>
                  <Icon className="size-4" strokeWidth={2} />
                </button>
              ))}
            </div>
          </div>
        )}
        {!shown ? (
          <div className="border-t border-[#ebebeb] py-16 text-center text-[13px] text-[#616161]">Reading the board…</div>
        ) : shown.length === 0 ? (
          <div className="border-t border-[#ebebeb] py-16 text-center text-[13px] text-[#616161]">{error ? `Board error: ${error}` : only ? "Nothing needs you right now." : "No runs here."}</div>
        ) : view === "pipeline" && !only ? (
          <div className="border-t border-[#ebebeb]"><Pipeline runs={shown} /></div>
        ) : (
          <RunsTable runs={shown} />
        )}
      </div>
      <p className="mt-3 text-center text-[12px] text-[#8a8a8a]">Live from Vercel Board · channel #routable, mirrored to Slack</p>
    </>
  );
}
