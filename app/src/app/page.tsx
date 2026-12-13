import { BoardView } from "./board-view";

const PIPELINE = [
  ["Spec", "Planner reads the model's docs and price", "AI Gateway"],
  ["Adapter", "Droid writes the provider code", "Factory"],
  ["Bench", "20 real clips vs. every routed model", "Sandbox"],
  ["Gate", "A fixed rule: route it or not", "Rule"],
  ["Wiring", "Droid adds catalog, price, changelog", "Factory"],
  ["QA", "Real test call + billing check", "Sandbox"],
  ["Review", "A person approves the PR", "You"],
] as const;

export default function Home() {
  return (
    <main>
      {/* Hero: full-width video, a soft dark veil, white headline. */}
      <section className="relative isolate flex min-h-[88svh] items-end overflow-hidden pb-16 pt-28">
        <video
          className="absolute inset-0 -z-20 h-full w-full object-cover"
          src="/hero.mp4"
          poster="/hero.jpg"
          autoPlay
          muted
          loop
          playsInline
        />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(8,8,10,0.55)_0%,rgba(8,8,10,0.35)_40%,rgba(8,8,10,0.92)_88%,#08080a_100%)]" />
        <div className="mx-auto w-full max-w-6xl px-5">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/80 backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 pulse-dot" /> Built on Vercel Board · Factory Droids · Vercel Sandbox
          </p>
          <h1 className="font-display max-w-4xl text-[2.9rem] font-bold leading-[0.98] tracking-[-0.05em] text-white sm:text-[5.2rem]">
            New speech model in.
            <br />
            Routed model out.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/75 sm:text-xl">
            When a new speech-to-text model ships, a team of agents benchmarks it, writes the integration, sets the price and tests a real call. One person reads the evidence and clicks approve.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <a href="#board" className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 text-base font-semibold text-black transition hover:bg-white/85 sm:h-14 sm:text-lg">
              Open the board →
            </a>
            <a href="/models" className="inline-flex h-12 items-center rounded-full border border-white/25 px-6 text-base font-semibold text-white transition hover:bg-white/10 sm:h-14 sm:text-lg">
              See routed models
            </a>
          </div>
        </div>
      </section>

      {/* The seven handoffs. */}
      <section className="mx-auto max-w-6xl px-5 py-14">
        <h2 className="font-display text-2xl font-bold tracking-[-0.03em] sm:text-3xl">Seven handoffs, one Board thread</h2>
        <p className="mt-2 max-w-2xl text-white/60">Each step is a task on Vercel Board. An agent claims only its own step, posts its evidence in the thread, and completes it. The next task waits for it.</p>
        <ol className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {PIPELINE.map(([name, what, who], i) => (
            <li key={name} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="font-mono text-xs text-white/40">0{i + 1}</div>
              <div className="font-display mt-1 text-lg font-bold tracking-[-0.02em]">{name}</div>
              <div className="mt-1 text-sm leading-snug text-white/60">{what}</div>
              <div className="mt-3 inline-block rounded-full bg-white/[0.06] px-2 py-0.5 text-[11px] font-medium text-white/70">{who}</div>
            </li>
          ))}
        </ol>
      </section>

      <section id="board" className="mx-auto max-w-6xl scroll-mt-20 px-5 pb-24">
        <BoardView />
      </section>
    </main>
  );
}
