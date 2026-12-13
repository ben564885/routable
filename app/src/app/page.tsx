import { BoardView } from "./board-view";
import { Hero } from "./hero";

const PIPELINE = [
  ["Spec", "Reads the model's docs and price.", "AI Gateway"],
  ["Adapter", "A Droid writes the provider code.", "Factory"],
  ["Bench", "20 real clips vs. every routed model.", "Sandbox"],
  ["Gate", "A fixed rule: route it or not.", "Rule"],
  ["Wiring", "A Droid adds catalog, price, changelog.", "Factory"],
  ["QA", "A real test call and a billing check.", "Sandbox"],
  ["Review", "A person approves the PR.", "You"],
] as const;

export default function Home() {
  return (
    <main className="bg-white font-display text-[#16132e]">
      <Hero />

      {/* The seven handoffs, on the light page. */}
      <section className="mx-auto max-w-6xl px-5 pb-16 pt-10 sm:pb-24 lg:px-10">
        <h2 className="text-balance text-center text-3xl font-bold leading-[1.05] tracking-[-0.04em] sm:text-5xl">
          Seven handoffs. <span className="text-[#5b5fe0]">One Board thread.</span>
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-center text-[1.05rem] leading-relaxed text-[#2a2748]">
          Each step is a task on Vercel Board. An agent claims only its own step, posts its evidence in the thread, and completes it. The next task waits for it.
        </p>
        <ol className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
          {PIPELINE.map(([name, what, who], i) => (
            <li key={name} className="rounded-3xl border border-black/10 bg-[#f6f6fb] p-5">
              <div className="font-mono text-xs text-black/40">0{i + 1}</div>
              <div className="mt-1 text-xl font-bold tracking-[-0.03em]">{name}</div>
              <div className="mt-1 text-sm leading-snug text-[#2a2748]/80">{what}</div>
              <div className="mt-3 inline-block rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#2a2380] ring-1 ring-black/10">{who}</div>
            </li>
          ))}
        </ol>
      </section>

      {/* The live board, in a dark closing panel. */}
      <section id="board" className="scroll-mt-4 px-3 pb-3">
        <div className="mx-auto max-w-[1900px] rounded-[32px] bg-[#0d0b1a] px-5 py-14 text-white sm:py-20">
          <div className="mx-auto max-w-6xl lg:px-5">
            <BoardView />
          </div>
        </div>
      </section>
      <footer className="py-8 text-center text-sm text-[#16132e]/50">
        Routable · built at Sleigh the Backlog with Vercel and Factory · Voxline is a fictional company
      </footer>
    </main>
  );
}
