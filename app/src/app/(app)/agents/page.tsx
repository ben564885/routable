import type { Metadata } from "next";
import { PageHeader } from "../topbar";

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
      <PageHeader title="Agents" />
      <div>
        <p className="mb-4 max-w-2xl text-[13px] leading-5 text-[#616161]">
          Each agent is a profile on Vercel Board. It claims only the task for its own step, posts its evidence in the run thread, and completes the task. The next task then becomes ready.
        </p>
        <div className="p-card">
          <div className="grid grid-cols-[40px_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,2.4fr)] gap-4 border-b border-[#ebebeb] bg-[#f7f7f7] px-3 py-2 text-[12px] font-[550] text-[#616161]">
            <span>#</span><span>Agent</span><span>Runs on</span><span>What it does</span>
          </div>
          {AGENTS.map(([name, step, kind, text, dot], i) => (
            <div key={name} id={name} className="scroll-mt-20 target:bg-[#fff8db] grid grid-cols-[40px_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,2.4fr)] items-start gap-4 border-b border-[#ebebeb] px-3 py-2.5 text-[13px] last:border-0">
              <span className="text-[12px] tabular-nums text-[#8a8a8a]">{String(i + 1).padStart(2, "0")}</span>
              <span>
                <span className="flex items-center gap-2.5 font-[650]"><span className={`size-2 rounded-full ${dot}`} />{name}</span>
                <span className="ml-[18px] text-[12px] text-[#616161]">{step}</span>
              </span>
              <span className="text-[#303030]">{kind}</span>
              <span className="leading-5 text-[#616161]">{text}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
