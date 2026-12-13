import type { Metadata } from "next";
import { Bot } from "lucide-react";
import { TopBar } from "../topbar";

export const metadata: Metadata = { title: "Agents · Routable" };

const AGENTS = [
  ["planner", "Spec", "AI SDK · AI Gateway", "Reads the model's listing and price on AI Gateway. Writes the spec: vendor, billing unit, price per minute, and if the API returns audio duration.", "bg-violet-400"],
  ["adapter-droid", "Adapter", "Factory Droid", "Runs droid exec in a git worktree. Writes the provider adapter, registers it and runs a smoke test. Fixes the adapter when QA fails.", "bg-[#16132e]"],
  ["bench", "Bench", "Vercel Sandbox", "Runs 20 LibriSpeech clips through the new model and every routed model in a Sandbox. Posts word error rate, p50 latency and price.", "bg-sky-400"],
  ["gate", "Gate", "Rule", "Routes the model only if its error rate is within 1.5 points of the best, and it is faster or cheaper than a routed model.", "bg-slate-400"],
  ["wiring-droid", "Wiring", "Factory Droid", "Adds the catalog entry with the price and bench data, and a changelog line.", "bg-[#16132e]"],
  ["qa", "QA", "Vercel Sandbox", "Makes a real call through the router. Checks 7 things, including that the billed price matches the catalog.", "bg-sky-400"],
  ["release", "Review", "Human gate", "Opens the pull request and waits. When a person approves, it rebases, merges and Vercel redeploys.", "bg-amber-400"],
];

export default function Page() {
  return (
    <>
      <TopBar icon={Bot} crumbs={["routable", "Agents"]} />
      <div className="border-b border-black/[0.06] px-6 py-3.5">
        <h1 className="font-display text-[22px] font-bold tracking-[-0.03em]">Agents</h1>
      </div>
      <div className="px-6 pb-12 pt-6">
        <p className="max-w-2xl text-[14.5px] leading-relaxed text-[#16132e]/60">
          Each agent is a profile on Vercel Board. It claims only the task for its own step, posts its evidence in the run thread, and completes the task. The next task then becomes ready.
        </p>
        <div className="mt-6 overflow-hidden rounded-2xl border border-black/[0.06]">
          <div className="grid grid-cols-[40px_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,2.4fr)] gap-6 bg-[#f7f7f9] px-5 py-3 text-[13.5px] text-[#16132e]/55">
            <span>#</span><span>Agent</span><span>Runs on</span><span>What it does</span>
          </div>
          {AGENTS.map(([name, step, kind, text, dot], i) => (
            <div key={name} className="grid grid-cols-[40px_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,2.4fr)] items-start gap-6 border-t border-black/[0.05] px-5 py-4 text-[14.5px]">
              <span className="text-[13px] tabular-nums text-[#16132e]/35">{String(i + 1).padStart(2, "0")}</span>
              <span>
                <span className="flex items-center gap-2.5 font-mono text-[13.5px] font-medium"><span className={`size-2 rounded-full ${dot}`} />{name}</span>
                <span className="ml-[18px] text-[13px] text-[#16132e]/45">{step}</span>
              </span>
              <span className="text-[#16132e]/70">{kind}</span>
              <span className="leading-relaxed text-[#16132e]/65">{text}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
