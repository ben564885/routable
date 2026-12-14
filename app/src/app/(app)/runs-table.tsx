"use client";

import { VendorLogo } from "../vendor-logo";

import Link from "next/link";
import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { KIND, LABEL, Progress, ago, runGroup, type Group, type Run } from "../board-view";
import { Badge } from "@/components/ui/badge";

/* Polaris badge progress glyphs: incomplete, partially complete, complete. */
function Glyph({ fill }: { fill: "none" | "half" | "full" }) {
  return (
    <svg viewBox="0 0 12 12" className="size-3">
      <circle cx="6" cy="6" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray={fill === "none" ? "2 1.6" : undefined} />
      {fill === "half" && <path d="M6 3a3 3 0 0 1 0 6Z" fill="currentColor" />}
      {fill === "full" && <circle cx="6" cy="6" r="3" fill="currentColor" />}
    </svg>
  );
}

export function StatusBadge({ r }: { r: Run }) {
  const g = runGroup(r);
  if (g === "routed") return <Badge tone="green"><Glyph fill="full" />Routed</Badge>;
  if (g === "approval") return <Badge tone="amber"><Glyph fill="half" />{r.approved ? "Merging" : "Needs approval"}</Badge>;
  if (g === "stopped") return <Badge tone="neutral"><Glyph fill="none" />Stopped</Badge>;
  return <Badge tone="blue"><Glyph fill="half" />Running</Badge>;
}

function at(r: Run) {
  const s = r.steps.find((x) => x.state === "claimed" || x.state === "blocked") ?? r.steps.find((x) => x.state !== "completed");
  return s ? `${LABEL[s.step]} · ${KIND[s.step]}` : "Done";
}

const COLS = "grid grid-cols-[minmax(0,1.6fr)_140px_minmax(0,1.1fr)_minmax(0,1.2fr)_150px] items-center gap-4";

/** Approve from the list, without opening the run. One click; the button turns into a check. */
function ApproveInline({ runId }: { runId: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  async function go(e: React.MouseEvent) {
    e.preventDefault(); e.stopPropagation();
    if (state !== "idle" && state !== "error") return;
    setState("busy");
    const r = await fetch(`/api/runs/${runId}/approve`, { method: "POST", body: JSON.stringify({ name: "Voxline platform lead" }) }).then((x) => x.json()).catch(() => ({ ok: false }));
    setState(r.ok ? "done" : "error");
  }
  if (state === "done")
    return <span className="inline-flex h-7 items-center gap-1.5 bg-[#affebf] px-2.5 text-[12px] font-[650] text-[#014b40] [animation:pop_.45s_cubic-bezier(.2,1.4,.4,1)]"><Check className="size-3.5" strokeWidth={3} />Approved</span>;
  return (
    <button onClick={go} disabled={state === "busy"} className="p-btn p-btn-primary !h-7 !text-[12px]">
      {state === "busy" ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" strokeWidth={2.6} />}
      {state === "error" ? "Try again" : "Approve & merge"}
    </button>
  );
}

/** A Polaris IndexTable of runs. */
export function RunsTable({ runs }: { runs: Run[] }) {
  // Runs that need a person come first, then running, routed and stopped; newest first inside each group.
  const ORDER: Record<string, number> = { approval: 0, running: 1, routed: 2, stopped: 3 };
  const sorted = [...runs].sort((a, b) => (ORDER[runGroup(a)] ?? 9) - (ORDER[runGroup(b)] ?? 9) || b.createdAt.localeCompare(a.createdAt));
  return (
    <div>
      <div className={`${COLS} h-9 border-y border-[#ebebeb] bg-[#f7f7f7] px-3 text-[12px] font-[550] text-[#616161]`}>
        <span>Model</span><span>Status</span><span>Current step</span><span>Handoffs</span><span className="text-right">Started</span>
      </div>
      {sorted.map((r, i) => {
        const done = r.steps.filter((x) => x.state === "completed").length;
        return (
          <Link key={r.runId} data-tour={sorted.findIndex((x) => runGroup(x) === "approval") === i ? "approval-row" : sorted.findIndex((x) => runGroup(x) === "routed") === i ? "details-row" : undefined} href={`/runs/${r.runId}`} className={`${COLS} min-h-11 border-b border-[#ebebeb] px-3 py-1.5 text-[13px] transition-colors last:border-0 hover:bg-[#f7f7f7]`}>
            <span className="flex min-w-0 items-center gap-2.5"><VendorLogo model={r.model} /><span className="truncate font-[650] text-[#303030]">{r.model}</span></span>
            <span><StatusBadge r={r} /></span>
            <span className="truncate text-[#616161]">{runGroup(r) === "routed" ? "Merged" : at(r)}</span>
            <span className="flex items-center gap-2.5"><span className="flex-1"><Progress steps={r.steps} /></span><span className="w-7 text-right text-[12px] tabular-nums text-[#616161]">{done}/7</span></span>
            <span className="flex justify-end text-[#616161]">{runGroup(r) === "approval" ? <ApproveInline runId={r.runId} /> : ago(r.createdAt)}</span>
          </Link>
        );
      })}
    </div>
  );
}

export const TABS: { id: "all" | Group; label: string }[] = [
  { id: "all", label: "All" },
  { id: "approval", label: "Needs approval" },
  { id: "running", label: "Running" },
  { id: "routed", label: "Routed" },
  { id: "stopped", label: "Stopped" },
];
