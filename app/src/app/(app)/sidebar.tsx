"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, Boxes, ChevronRight, GitPullRequest, Hash, Inbox, LayoutList, MessageSquareText, Workflow } from "lucide-react";
import { runGroup, useRuns } from "../board-view";
import { cn } from "@/lib/utils";

/* Values from Shopify/polaris Navigation.module.css: 240px wide, #ebebeb, 28px rows, 8px radius. */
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
    "flex h-7 items-center gap-2 rounded-lg pl-2 pr-1 text-[13px] font-[650] text-[#303030] transition-colors",
    active ? "bg-[#fafafa]" : "hover:bg-[#f1f1f1]",
  );
  const body = (
    <>
      <span className="grid size-5 place-items-center"><Icon className="size-4 text-[#4a4a4a]" strokeWidth={2.2} /></span>
      <span className="flex-1 truncate">{label}</span>
      {badge ? <span className="rounded-lg bg-[rgba(0,0,0,0.06)] px-1.5 text-[12px] font-[550] leading-5 text-[#616161]">{badge}</span> : null}
      {muted && <span className="pr-1 text-[12px] font-[450] text-[#8a8a8a]">{muted}</span>}
    </>
  );
  return external ? <a href={href} target="_blank" className={cls}>{body}</a> : <Link href={href} className={cls}>{body}</Link>;
}

function Heading({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-7 items-center justify-between pl-2 pr-1 text-[12px] font-[650] text-[#616161]">
      {children}
      <ChevronRight className="size-3.5 text-[#8a8a8a]" strokeWidth={2.2} />
    </div>
  );
}

export function Sidebar() {
  const path = usePathname();
  const { runs } = useRuns(6000);
  const waiting = runs?.filter((r) => runGroup(r) === "approval").length;
  return (
    <nav className="sticky top-14 hidden h-[calc(100dvh-56px)] w-[240px] shrink-0 flex-col overflow-y-auto bg-[#ebebeb] px-3 pb-3 pt-4 md:flex">
      <div className="space-y-px">
        <Item href="/inbox" icon={Inbox} label="Inbox" badge={waiting} active={path === "/inbox"} />
        <Item href="/board" icon={LayoutList} label="Runs" active={path === "/board" || path.startsWith("/runs")} />
        <Item href="/agents" icon={Bot} label="Agents" active={path === "/agents"} />
        <Item href="/models" icon={Boxes} label="Models" active={path === "/models"} />
      </div>

      <div className="mt-4">
        <Heading>Channels</Heading>
        <div className="space-y-px">
          <Item href="/board" icon={Hash} label="routable" />
          <Item href="https://app.slack.com/client/T0CS6CUCHHQ/C0CS6D72N1G" icon={MessageSquareText} label="Slack" muted="synced" external />
        </div>
      </div>

      <div className="mt-4">
        <Heading>Agents</Heading>
        <div className="space-y-px">
          {AGENT_LIST.map(([name, dot]) => (
            <Link key={name} href="/agents" className="flex h-7 items-center gap-2 rounded-lg pl-2 text-[13px] font-[450] text-[#303030] transition-colors hover:bg-[#f1f1f1]">
              <span className="grid size-5 place-items-center"><span className={cn("size-2 rounded-full", dot)} /></span>
              {name}
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-auto space-y-px pt-4">
        <Item href="https://github.com/ben564885/routable" icon={GitPullRequest} label="GitHub" external />
        <div className="flex h-7 items-center gap-2 pl-2 text-[12px] text-[#616161]">
          <span className="grid size-5 place-items-center"><Workflow className="size-4" strokeWidth={2} /></span>Vercel Board · General
        </div>
      </div>
    </nav>
  );
}
