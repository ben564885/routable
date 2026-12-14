import Link from "next/link";
import { AppWindow, BoardView } from "./board-view";
import { Hero } from "./hero";
import { Logo } from "./header";

/* The seven Board tasks of one run, in order. */
const STEPS = [
  ["Spec", "AI Gateway reads the listing and the price."],
  ["Adapter", "A Factory Droid writes the provider code."],
  ["Bench", "A Vercel Sandbox runs 20 real clips against every routed model."],
  ["Gate", "A fixed rule decides: route it, or stop."],
  ["Wiring", "A Factory Droid adds the catalog entry and the changelog."],
  ["QA", "A Sandbox makes a real call and checks the billed price."],
  ["Review", "You read the evidence and approve the PR."],
];

/* From today's real ElevenLabs run (20 LibriSpeech clips). */
const RESULT = [
  ["2.46%", "word error rate"],
  ["448 ms", "p50 latency"],
  ["$0.0037", "per minute, billed as listed"],
];

function Label({ children }: { children: React.ReactNode }) {
  return <div className="font-mono text-[12px] uppercase tracking-[0.18em] text-[#16132e]/40">{children}</div>;
}

export default function Home() {
  return (
    <main className="font-display text-[#16132e]">
      <Hero />

      {/* One statement. */}
      <section className="mx-auto max-w-4xl px-6 py-40 text-center sm:py-52">
        <h2 className="text-balance text-4xl font-bold leading-[1.05] tracking-[-0.045em] sm:text-6xl">
          Five new speech models a week.
          <br />
          <span className="text-[#16132e]/25">Two get routed.</span>
        </h2>
        <p className="mx-auto mt-8 max-w-md font-sans text-lg leading-relaxed text-[#16132e]/55">
          Each one takes an engineer about a day to add. Routable does that work with agents.
        </p>
      </section>

      {/* The product, live. */}
      <section className="mx-auto max-w-5xl px-5">
        <AppWindow title="routable.vercel.app/board">
          <BoardView compact />
        </AppWindow>
        <p className="mt-5 text-center font-mono text-[12px] text-[#16132e]/35">Live from Vercel Board</p>
      </section>

      {/* Seven handoffs, as a plain list. */}
      <section className="mx-auto max-w-3xl px-6 pt-48 sm:pt-60">
        <Label>One run · seven Board tasks</Label>
        <ol className="mt-10 border-t border-black/[0.08]">
          {STEPS.map(([name, text], i) => (
            <li key={name} className="grid grid-cols-[3rem_7rem_1fr] items-baseline gap-4 border-b border-black/[0.08] py-6 sm:grid-cols-[4rem_9rem_1fr]">
              <span className="font-mono text-[13px] text-[#16132e]/30">{String(i + 1).padStart(2, "0")}</span>
              <span className="text-xl font-bold tracking-[-0.03em]">{name}</span>
              <span className="font-sans text-[15px] leading-relaxed text-[#16132e]/55">{text}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* One result. */}
      <section className="mx-auto max-w-5xl px-6 pt-48 sm:pt-60">
        <Label>elevenlabs/scribe-v2 · today</Label>
        <dl className="mt-10 grid gap-12 sm:grid-cols-3">
          {RESULT.map(([n, l]) => (
            <div key={l}>
              <dt className="text-6xl font-bold leading-none tracking-[-0.05em] sm:text-7xl">{n}</dt>
              <dd className="mt-3 font-sans text-[15px] text-[#16132e]/50">{l}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-12 font-sans text-[15px] text-[#16132e]/45">
          Gate passed. QA 7 of 7. The PR waits for one click.
        </p>
      </section>

      {/* Close. */}
      <section className="px-3 pb-3 pt-48 sm:pt-60">
        <div className="relative isolate mx-auto max-w-[1900px] overflow-hidden rounded-[32px] bg-[#08060f] px-6 py-36 text-center text-white sm:py-48">
          <video aria-hidden className="pointer-events-none absolute inset-0 -z-10 h-full w-full object-cover opacity-45" src="/hero.mp4" poster="/hero.jpg" autoPlay muted loop playsInline />
          <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-[#08060f]/70 via-[#08060f]/30 to-[#08060f]/80" />
          <h2 className="text-balance text-4xl font-bold leading-[1.05] tracking-[-0.045em] sm:text-6xl">Every new model waits for your approval.</h2>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
            <Link href="/board?tour=1" className="inline-flex h-14 items-center rounded-full bg-white px-7 text-lg font-extrabold text-[#16132e] transition hover:bg-white/85">
              Open the board
            </Link>
            <a href="https://github.com/ben564885/routable" className="inline-flex h-14 items-center px-5 text-lg font-semibold text-white/75 transition hover:text-white">
              Read the code
            </a>
          </div>
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-3 px-8 py-8 font-mono text-[12px] text-[#16132e]/35">
        <span className="flex items-center gap-2.5"><Logo size={20} />Routable · Vercel Board · Factory Droids · Vercel Sandbox · AI Gateway</span>
        <span>Voxline is fictional · audio: LibriSpeech (CC BY 4.0)</span>
      </footer>
    </main>
  );
}
