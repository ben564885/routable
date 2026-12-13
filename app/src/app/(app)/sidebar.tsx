"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, Boxes, GitPullRequest as Github, Hash, Inbox, LayoutList, PanelLeft, MessageSquareText as Slack, Workflow } from "lucide-react";
import { Logo } from "../header";
import { runGroup, useRuns } from "../board-view";
import { cn } from "@/lib/utils";

const AGENT_LIST = [
  ["planner", "AI Gateway", "bg-violet-400"],
  ["adapter-droid", "Factory", "bg-[#16132e]"],
  ["bench", "Sandbox", "bg-sky-400"],
  ["gate", "Rule", "bg-slate-400"],
  ["wiring-droid", "Factory", "bg-[#16132e]"],
  ["qa", "Sandbox", "bg-sky-400"],
  ["release", "Human gate", "bg-amber-400"],
] as const;

function Item({ href, icon: Icon, label, count, active }: { href: string; icon: React.ElementType; label: string; count?: number; active: boolean }) {
  return (
    <Link
      href={href}
      className={cn(
        "flex h-10 items-center gap-3 rounded-xl px-3 text-[14.5px] text-[#16132e]/80 transition",
        active ? "bg-white font-medium text-[#16132e] shadow-[0_1px_3px_rgba(22,19,46,0.08),0_6px_16px_-8px_rgba(22,19,46,0.12)]" : "hover:bg-black/[0.035]",
      )}
    >
      <Icon className="size-[18px] text-[#16132e]/55" strokeWidth={1.8} />
      <span className="flex-1 truncate">{label}</span>
      {count !== undefined && <span className="text-[13px] tabular-nums text-[#16132e]/40">{count}</span>}
    </Link>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-7">
      <div className="mb-2 px-3 text-[13px] text-[#16132e]/45">{title}</div>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

export function Sidebar() {
  const path = usePathname();
  const { runs } = useRuns(6000);
  const n = (g: string) => runs?.filter((r) => runGroup(r) === g).length;
  return (
    <aside className="sticky top-0 hidden h-dvh w-[272px] shrink-0 flex-col px-4 pb-4 pt-5 lg:flex">
      <div className="flex items-center justify-between px-2">
        <Link href="/" className="flex items-center gap-2.5"><Logo /><span className="font-display text-[18px] font-bold tracking-[-0.03em]">Routable</span></Link>
        <PanelLeft className="size-[18px] text-[#16132e]/40" strokeWidth={1.8} />
      </div>

      <Section title="Workspace">
        <Item href="/inbox" icon={Inbox} label="Inbox" count={n("approval")} active={path === "/inbox"} />
        <Item href="/board" icon={LayoutList} label="Runs" count={runs?.length} active={path === "/board" || path.startsWith("/runs")} />
        <Item href="/agents" icon={Bot} label="Agents" count={7} active={path === "/agents"} />
        <Item href="/models" icon={Boxes} label="Models" active={path === "/models"} />
      </Section>

      <Section title="Channels">
        <Item href="/board" icon={Hash} label="routable" count={runs?.length} active={false} />
        <a href="https://app.slack.com/client/T0CS6CUCHHQ/C0CS6D72N1G" target="_blank" className="flex h-10 items-center gap-3 rounded-xl px-3 text-[14.5px] text-[#16132e]/80 transition hover:bg-black/[0.035]">
          <Slack className="size-[18px] text-[#16132e]/55" strokeWidth={1.8} />
          <span className="flex-1">#routable in Slack</span>
          <span className="text-[11px] text-[#16132e]/35">synced</span>
        </a>
      </Section>

      <Section title="Agents">
        {AGENT_LIST.map(([name, kind, dot]) => (
          <Link key={name} href="/agents" className="flex h-9 items-center gap-3 rounded-xl px-3 text-[14px] text-[#16132e]/75 transition hover:bg-black/[0.035]">
            <span className={cn("size-2 rounded-full", dot)} />
            <span className="flex-1 font-mono text-[13px]">{name}</span>
            <span className="text-[12px] text-[#16132e]/35">{kind}</span>
          </Link>
        ))}
      </Section>

      <div className="mt-auto space-y-0.5 pt-6">
        <a href="https://github.com/ben564885/routable" target="_blank" className="flex h-10 items-center gap-3 rounded-xl px-3 text-[14.5px] text-[#16132e]/70 transition hover:bg-black/[0.035]">
          <Github className="size-[18px] text-[#16132e]/50" strokeWidth={1.8} /> GitHub
        </a>
        <div className="flex h-10 items-center gap-3 px-3 text-[13px] text-[#16132e]/45">
          <Workflow className="size-[18px]" strokeWidth={1.8} /> Vercel Board · General
        </div>
      </div>
    </aside>
  );
}
