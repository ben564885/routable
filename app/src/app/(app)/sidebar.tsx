"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, Boxes, GitPullRequest, Inbox, LayoutList, MessageSquareText, Workflow } from "lucide-react";
import { Logo } from "../header";
import { runGroup, useRuns } from "../board-view";
import { cn } from "@/lib/utils";

/* Shopify admin navigation, dark edition: full height, #1a1a1a, 32px rows, 8px radius. */
const AGENT_LIST = [
  ["planner", "bg-[#8051ff]"],
  ["adapter-droid", "bg-[#303030]"],
  ["bench", "bg-[#0094d5]"],
  ["gate", "bg-[#8a8a8a]"],
  ["wiring-droid", "bg-[#303030]"],
  ["qa", "bg-[#0094d5]"],
  ["release", "bg-[#e8a100]"],
] as const;

function Item({ href, icon: Icon, label, badge, active, external, muted }: { href: string; icon: React.ElementType; label: string; badge?: number; active?: boolean; external?: boolean; muted?: string }) {
  const cls = cn(
    "flex h-8 items-center gap-2.5 rounded-lg pl-2 pr-1.5 text-[13px] font-[550] transition-colors",
    active ? "bg-[#303030] text-white" : "text-[#e3e3e3] hover:bg-[#2a2a2a]",
  );
  const body = (
    <>
      <span className="grid size-5 place-items-center"><Icon className={cn("size-4", active ? "text-white" : "text-[#b5b5b5]")} strokeWidth={2} /></span>
      <span className="flex-1 truncate">{label}</span>
      {badge ? <span className="rounded-md bg-[#4a4a4a] px-1.5 text-[12px] font-[550] leading-5 text-white">{badge}</span> : null}
      {muted && <span className="text-[12px] font-[450] text-[#8a8a8a]">{muted}</span>}
    </>
  );
  return external ? <a href={href} target="_blank" className={cls}>{body}</a> : <Link href={href} className={cls}>{body}</Link>;
}

function Heading({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-7 items-center pl-2.5 text-[12px] font-[550] text-[#8a8a8a]">
      {children}
    </div>
  );
}

export function Sidebar({ search }: { search: React.ReactNode }) {
  const path = usePathname();
  const { runs } = useRuns(6000);
  const waiting = runs?.filter((r) => runGroup(r) === "approval").length;
  return (
    <nav className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col overflow-y-auto bg-[#1a1a1a] px-3 pb-3 pt-4 md:flex">
      <Link href="/" className="mb-4 flex items-center gap-2.5 px-1.5">
        <Logo size={28} />
        <span className="text-[14px] font-[650] text-white">Routable</span>
      </Link>
      <div className="mb-4">{search}</div>
      <div className="space-y-0.5">
        <Item href="/inbox" icon={Inbox} label="Inbox" badge={waiting} active={path === "/inbox"} />
        <Item href="/board" icon={LayoutList} label="Runs" active={path === "/board" || path.startsWith("/runs")} />
        <Item href="/agents" icon={Bot} label="Agents" active={path === "/agents"} />
        <Item href="/models" icon={Boxes} label="Models" active={path === "/models"} />
      </div>

      <div className="mt-4">
        <Heading>Channels</Heading>
        <div className="space-y-0.5">
          <Item href="https://app.slack.com/client/T0CS6CUCHHQ/C0CS6D72N1G" icon={MessageSquareText} label="#routable in Slack" muted="synced" external />
        </div>
      </div>

      <div className="mt-4">
        <Heading>Agents</Heading>
        <div className="space-y-0.5">
          {AGENT_LIST.map(([name, dot]) => (
            <Link key={name} href={`/agents#${name}`} className="flex h-8 items-center gap-2.5 rounded-lg pl-2 text-[13px] font-[450] text-[#e3e3e3] transition-colors hover:bg-[#2a2a2a]">
              <span className="grid size-5 place-items-center"><span className={cn("size-2 rounded-full", dot)} /></span>
              {name}
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-auto space-y-0.5 pt-4">
        <Item href="https://github.com/ben564885/routable" icon={GitPullRequest} label="GitHub" external />
        <div className="flex h-8 items-center gap-2.5 pl-2 text-[12px] text-[#8a8a8a]"><span className="grid size-5 place-items-center"><Workflow className="size-4" strokeWidth={2} /></span>Vercel Board · General</div>
        <a href="https://app.slack.com/client/T0CS6CUCHHQ/C0CS6D72N1G" target="_blank" title="Open the Voxline Slack" className="flex h-9 items-center gap-2.5 rounded-lg pl-1.5 text-[13px] font-[550] text-white transition-colors hover:bg-[#2a2a2a]">
          <span className="grid size-6 place-items-center rounded-md bg-[#36fba1] text-[10px] font-bold text-[#014b40]">VX</span>Voxline
        </a>
      </div>
    </nav>
  );
}
