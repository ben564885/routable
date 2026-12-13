"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, ChevronsUpDown } from "lucide-react";
import { GROUP_LABEL, KIND, LABEL, Progress, StatusIcon, ago, runGroup, type Group, type Run } from "../board-view";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const TONE = { approval: "amber", running: "blue", routed: "green", stopped: "neutral" } as const;

function at(r: Run) {
  const s = r.steps.find((x) => x.state === "claimed" || x.state === "blocked") ?? r.steps.find((x) => x.state !== "completed");
  return s ? { name: LABEL[s.step], kind: KIND[s.step] } : { name: "Done", kind: "" };
}

/** One group of runs, as a table with a header row, like a task list. */
export function RunGroup({ group, runs }: { group: Group; runs: Run[] }) {
  const [open, setOpen] = useState(true);
  return (
    <section className="mt-8 first:mt-2">
      <button onClick={() => setOpen(!open)} className="flex items-center gap-3 text-[#16132e]">
        <ChevronDown className={cn("size-5 text-[#16132e]/45 transition", !open && "-rotate-90")} strokeWidth={1.8} />
        <span className="font-display text-[21px] font-bold tracking-[-0.03em]">{GROUP_LABEL[group]}</span>
        <span className="font-display text-[21px] font-bold tracking-[-0.03em] text-[#16132e]/30">{runs.length}</span>
      </button>
      {open && (
        <div className="mt-4 overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-[0_1px_2px_rgba(22,19,46,0.04)]">
          <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1.3fr)_110px] gap-6 bg-[#f7f7f9] px-5 py-3 text-[13.5px] text-[#16132e]/55">
            {["Model", "Step", "Handoffs", "Started"].map((h) => (
              <span key={h} className="flex items-center gap-1">{h}<ChevronsUpDown className="size-3.5 text-[#16132e]/30" /></span>
            ))}
          </div>
          {runs.map((r) => {
            const s = at(r);
            const done = r.steps.filter((x) => x.state === "completed").length;
            return (
              <Link key={r.runId} href={`/runs/${r.runId}`} className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1.3fr)_110px] items-center gap-6 border-t border-black/[0.05] px-5 py-4 text-[14.5px] transition hover:bg-[#fafafc]">
                <span className="flex min-w-0 items-center gap-3">
                  <StatusIcon group={group} />
                  <span className="truncate font-medium">{r.model}</span>
                </span>
                <span className="min-w-0 truncate">
                  <Badge tone={TONE[group]}>{group === "approval" ? (r.approved ? "Merging" : "Your review") : s.name}</Badge>
                  {group === "running" && <span className="ml-2 text-[13px] text-[#16132e]/45">{s.kind}</span>}
                </span>
                <span className="flex items-center gap-3">
                  <span className="flex-1"><Progress steps={r.steps} /></span>
                  <span className="w-8 text-right text-[13px] tabular-nums text-[#16132e]/45">{done}/7</span>
                </span>
                <span className="text-[14px] text-[#16132e]/60">{ago(r.createdAt)}</span>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function groupRuns(runs: Run[]) {
  const order: Group[] = ["approval", "running", "routed", "stopped"];
  return order.map((g) => ({ group: g, runs: runs.filter((r) => runGroup(r) === g) })).filter((x) => x.runs.length);
}
