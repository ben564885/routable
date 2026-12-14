"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Bot, FileText, Search } from "lucide-react";
import {
  Command, CommandEmpty, CommandGroup, CommandGroupLabel, CommandInput, CommandItem, CommandItemIcon, CommandItemText, CommandList,
} from "@ui-sdk/react/command";
import { Dialog, DialogBackdrop, DialogContent, DialogTitle, DialogTrigger } from "@ui-sdk/react/dialog";
import { useRuns } from "../board-view";
import { StatusBadge } from "./runs-table";
import { VendorLogo } from "../vendor-logo";

const AGENTS = ["planner", "adapter-droid", "bench", "gate", "wiring-droid", "qa", "release"];
const PAGES: [string, string][] = [["Inbox", "/inbox"], ["Runs", "/board"], ["Agents", "/agents"], ["Models", "/models"], ["Landing page", "/"]];

const item = "flex h-8 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-[13px] text-[#303030] outline-none data-[highlighted]:bg-[#f1f1f1] [&_mark]:bg-transparent [&_mark]:font-[650] [&_mark]:text-[#303030]";
const label = "px-2.5 pb-1 pt-2.5 text-[12px] font-[650] text-[#616161]";
const icon = "text-[#4a4a4a] [&_svg]:size-4";

/** ⌘K command palette, built from UI SDK Command inside a UI SDK Dialog. Searches runs, routed models, agents and pages. */
export function SearchBox({ models, className }: { models: { id: string; name: string }[]; className?: string }) {
  const router = useRouter();
  const { runs } = useRuns(8000);
  const [open, setOpen] = useState(false);
  const go = (href: string) => { setOpen(false); router.push(href); };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger shortcut="mod+k" className={className ?? "flex h-9 w-full items-center gap-2 rounded-[10px] bg-[#303030] px-3 text-[13px] text-[#b5b5b5] transition hover:bg-[#3a3a3a]"}>
        <Search className="size-4" strokeWidth={2} />
        Search
        <kbd className="ml-auto rounded-md bg-[#4a4a4a] px-1.5 text-[11px] text-[#cccccc]">⌘K</kbd>
      </DialogTrigger>
      <DialogBackdrop className="fixed inset-0 z-50 bg-[rgba(26,26,26,0.35)] transition-opacity data-[starting-style]:opacity-0 data-[ending-style]:opacity-0" />
      <DialogContent className="fixed left-1/2 top-[12vh] z-50 w-[min(640px,calc(100vw-32px))] -translate-x-1/2 overflow-hidden rounded-[14px] bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_24px_48px_-12px_rgba(26,26,26,0.4)] outline-none transition data-[starting-style]:scale-[0.98] data-[starting-style]:opacity-0 data-[ending-style]:opacity-0">
        <DialogTitle className="sr-only">Search Routable</DialogTitle>
        <Command onAction={(v) => go(v.slice(v.indexOf(":") + 1))} loop className="polaris">
          <div className="flex h-12 items-center gap-2.5 border-b border-[#ebebeb] px-4">
            <Search className="size-4 text-[#616161]" strokeWidth={2} aria-hidden />
            <CommandInput aria-label="Search" placeholder="Search runs, models, agents and pages" className="h-full w-full bg-transparent text-[14px] text-[#303030] outline-none placeholder:text-[#8a8a8a]" />
            <kbd className="rounded-md bg-[#f1f1f1] px-1.5 text-[11px] text-[#616161]">esc</kbd>
          </div>
          <CommandEmpty className="hidden px-4 py-10 data-[empty]:block text-center text-[13px] text-[#616161]">No results.</CommandEmpty>
          <CommandList className="max-h-[min(420px,60vh)] overflow-y-auto p-1.5">
            <CommandGroup>
              <CommandGroupLabel className={label}>Runs</CommandGroupLabel>
              {(runs ?? []).map((r) => (
                <CommandItem key={r.runId} value={`run:/runs/${r.runId}`} label={r.model} keywords={[r.runId, "run"]} className={item}>
                  <CommandItemIcon className={icon}><VendorLogo model={r.model} size={18} /></CommandItemIcon>
                  <CommandItemText className="truncate font-[550]" />
                  <span className="ml-auto"><StatusBadge r={r} /></span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup>
              <CommandGroupLabel className={label}>Routed models</CommandGroupLabel>
              {models.map((m) => (
                <CommandItem key={m.id} value={`model:/models#${m.id}`} label={m.id} keywords={[m.name, "model"]} className={item}>
                  <CommandItemIcon className={icon}><VendorLogo model={m.id} size={18} /></CommandItemIcon>
                  <CommandItemText className="truncate" />
                  <span className="ml-auto text-[12px] text-[#8a8a8a]">{m.name}</span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup>
              <CommandGroupLabel className={label}>Agents</CommandGroupLabel>
              {AGENTS.map((a) => (
                <CommandItem key={a} value={`agent:/agents#${a}`} label={a} keywords={["agent"]} className={item}>
                  <CommandItemIcon className={icon}><Bot /></CommandItemIcon>
                  <CommandItemText />
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup>
              <CommandGroupLabel className={label}>Pages</CommandGroupLabel>
              {PAGES.map(([l, href]) => (
                <CommandItem key={href} value={`page:${href}`} label={l} keywords={["page", "go"]} className={item}>
                  <CommandItemIcon className={icon}><FileText /></CommandItemIcon>
                  <CommandItemText />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
          <div className="flex items-center gap-3 border-t border-[#ebebeb] px-4 py-2 text-[11px] text-[#8a8a8a]">
            <span>↑↓ move</span><span>↵ open</span><span>esc close</span><span className="ml-auto">UI SDK Command</span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
