"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Bot, Boxes, FileText, LayoutList, Search } from "lucide-react";
import { useRuns } from "../board-view";
import { StatusBadge } from "./runs-table";
import { cn } from "@/lib/utils";

const AGENTS = ["planner", "adapter-droid", "bench", "gate", "wiring-droid", "qa", "release"];
const PAGES: [string, string][] = [["Inbox", "/inbox"], ["Runs", "/board"], ["Agents", "/agents"], ["Models", "/models"], ["Landing page", "/"]];

type Hit = { key: string; label: string; sub: string; href: string; icon: React.ElementType; badge?: React.ReactNode };

/** The top bar search: runs, routed models, agents and pages. ⌘K focuses it; arrows and Enter pick a result. */
export function SearchBox({ models }: { models: { id: string; name: string }[] }) {
  const router = useRouter();
  const { runs } = useRuns(8000);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); input.current?.focus(); setOpen(true); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const hits = useMemo(() => {
    const t = q.trim().toLowerCase();
    const match = (...s: string[]) => !t || s.some((x) => x.toLowerCase().includes(t));
    const out: Hit[] = [];
    for (const r of runs ?? []) if (match(r.model, r.runId)) out.push({ key: `r${r.runId}`, label: r.model, sub: "Run", href: `/runs/${r.runId}`, icon: LayoutList, badge: <StatusBadge r={r} /> });
    for (const m of models) if (match(m.id, m.name)) out.push({ key: `m${m.id}`, label: m.name, sub: m.id, href: "/models", icon: Boxes });
    for (const a of AGENTS) if (match(a, "agent")) out.push({ key: `a${a}`, label: a, sub: "Agent", href: `/agents#${a}`, icon: Bot });
    for (const [label, href] of PAGES) if (match(label)) out.push({ key: `p${href}`, label, sub: "Page", href, icon: FileText });
    return out.slice(0, 9);
  }, [q, runs, models]);

  const go = (h?: Hit) => { if (!h) return; setOpen(false); setQ(""); input.current?.blur(); router.push(h.href); };

  return (
    <div className="relative mx-auto w-full max-w-[600px]">
      <label className={cn("flex h-9 items-center gap-2 rounded-[10px] border bg-[#303030] px-3 text-[#b5b5b5] transition", open ? "border-[#8a8a8a]" : "border-[#4a4a4a] hover:border-[#616161]")}>
        <Search className="size-4" strokeWidth={2} />
        <input
          ref={input}
          value={q}
          onChange={(e) => { setQ(e.target.value); setSel(0); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(s + 1, hits.length - 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
            else if (e.key === "Enter") go(hits[sel]);
            else if (e.key === "Escape") input.current?.blur();
          }}
          placeholder="Search runs, models, agents"
          className="w-full bg-transparent text-[13px] text-white outline-none placeholder:text-[#b5b5b5]"
        />
        <kbd className="rounded-md bg-[#4a4a4a] px-1.5 text-[11px] text-[#cccccc]">⌘K</kbd>
      </label>
      {open && (
        <div className="p-card absolute inset-x-0 top-11 z-40 p-1.5 shadow-[0_0_0_1px_rgba(0,0,0,0.07),0_12px_32px_-8px_rgba(26,26,26,0.35)]">
          {hits.length === 0 ? (
            <div className="px-3 py-6 text-center text-[13px] text-[#616161]">No results for “{q}”</div>
          ) : (
            hits.map((h, i) => (
              <button key={h.key} onMouseDown={(e) => e.preventDefault()} onClick={() => go(h)} onMouseEnter={() => setSel(i)} className={cn("flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[13px]", i === sel && "bg-[#f1f1f1]")}>
                <h.icon className="size-4 text-[#4a4a4a]" strokeWidth={2} />
                <span className="truncate font-[550] text-[#303030]">{h.label}</span>
                <span className="truncate text-[12px] text-[#8a8a8a]">{h.sub}</span>
                <span className="ml-auto">{h.badge}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
