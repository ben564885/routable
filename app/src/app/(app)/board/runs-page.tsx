"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronsUpDown, Columns3, List, Loader2, Plus } from "lucide-react";
import { KIND, LABEL, STEPS, runGroup, useRuns, type Group, type Run } from "../../board-view";
import { RunsTable, StatusBadge, TABS } from "../runs-table";
import { PageHeader } from "../topbar";
import { Launches } from "../launches";
import { Tour } from "../tour";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@ui-sdk/react/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@ui-sdk/react/select";
import { Tabs, TabsList, TabsTab } from "@ui-sdk/react/tabs";
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from "@ui-sdk/react/segmented-control";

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
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="p-btn p-btn-primary"><Plus className="size-4" />New run</PopoverTrigger>
      <PopoverContent sideOffset={6} align="end" className="p-card z-30 w-80 p-4 shadow-[0_0_0_1px_rgba(0,0,0,0.07),0_8px_24px_-6px_rgba(26,26,26,0.25)] outline-none transition data-[starting-style]:opacity-0 data-[ending-style]:opacity-0">
        <PopoverTitle className="text-[13px] font-[650]">Add a new speech model</PopoverTitle>
        <PopoverDescription className="mt-1 text-[13px] text-[#616161]">Posts a run to #routable. In Slack, write <span className="font-mono text-[12px]">add &lt;model&gt;</span>.</PopoverDescription>
        <Select value={model} onValueChange={(v) => v && setModel(v as string)}>
          <SelectTrigger aria-label="Model" className="mt-3 flex h-8 w-full items-center justify-between rounded-lg border border-[#8a8a8a] bg-[#fdfdfd] px-2.5 text-left text-[13px] outline-none data-[open]:border-[#303030]">
            <SelectValue />
            <ChevronsUpDown className="size-3.5 text-[#616161]" />
          </SelectTrigger>
          <SelectContent className="p-card z-40 w-[var(--anchor-width)] p-1 shadow-[0_0_0_1px_rgba(0,0,0,0.07),0_8px_24px_-6px_rgba(26,26,26,0.25)] outline-none">
            {CANDIDATES.map((m) => (
              <SelectItem key={m} value={m} className="flex h-8 cursor-pointer items-center rounded-md px-2 text-[13px] outline-none data-[highlighted]:bg-[#f1f1f1] data-[selected]:font-[650]">{m}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button className="mt-3 w-full" onClick={start} disabled={busy}>{busy && <Loader2 className="animate-spin" />}Start run</Button>
        {note && <p className="mt-2 text-[12px] text-[#616161]">{note}</p>}
      </PopoverContent>
    </Popover>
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
      <Launches />
      {!only && <Tour />}
      <div data-tour="runs" className="p-card">
        {!only && (
          <div className="flex items-center justify-between gap-2 px-2 py-1.5">
            <Tabs value={tab} onValueChange={(v) => v && setTab(v as "all" | Group)}>
              <TabsList aria-label="Filter runs" className="flex items-center gap-0.5 overflow-x-auto">
                {TABS.map((t) => (
                  <TabsTab key={t.id} value={t.id} className="flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-[13px] font-[450] text-[#616161] outline-none transition-colors hover:bg-[rgba(0,0,0,0.05)] focus-visible:ring-2 focus-visible:ring-[#005bd3] data-[selected]:bg-[rgba(0,0,0,0.08)] data-[selected]:font-[650] data-[selected]:text-[#303030]">
                    {t.label}{t.id !== "all" && count(t.id) > 0 && <span className="text-[12px] text-[#8a8a8a]">{count(t.id)}</span>}
                  </TabsTab>
                ))}
              </TabsList>
            </Tabs>
            <SegmentedControl aria-label="View" value={view} onValueChange={(v) => v && setView(v as "list" | "pipeline")} className="relative flex rounded-lg p-0.5 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.1)]">
              <SegmentedControlIndicator className="absolute left-[var(--segmented-control-indicator-left)] top-[var(--segmented-control-indicator-top)] h-[var(--segmented-control-indicator-height)] w-[var(--segmented-control-indicator-width)] rounded-md bg-[rgba(0,0,0,0.08)] transition-all duration-200" />
              {([["list", List], ["pipeline", Columns3]] as const).map(([v, Icon]) => (
                <SegmentedControlItem key={v} value={v} aria-label={v === "list" ? "List" : "Pipeline"} className="relative grid size-6 cursor-pointer place-items-center rounded-md text-[#8a8a8a] outline-none transition hover:text-[#303030] focus-visible:ring-2 focus-visible:ring-[#005bd3] data-[checked]:text-[#303030]">
                  <Icon className="size-4" strokeWidth={2} />
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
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
