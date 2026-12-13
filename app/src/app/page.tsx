import Link from "next/link";
import { AppWindow, BoardView } from "./board-view";
import { Hero } from "./hero";

/* Numbers from today's real runs (20 LibriSpeech clips, same clips for every model). */
const BENCH = [
  { id: "assemblyai/universal-2", wer: 1.56, p50: 3623, price: 0.0025 },
  { id: "elevenlabs/scribe-v2", wer: 2.46, p50: 448, price: 0.00367, isNew: true },
  { id: "groq/whisper-large-v3-turbo", wer: 2.9, p50: 228, price: 0.00067 },
  { id: "google/gemini-3.5-transcribe", wer: 2.9, p50: 1322, price: 0.00624, isNew: true },
];

const THREAD = [
  { who: "planner", kind: "AI Gateway", text: "Spec: per token → $0.00624/min. Returns no duration." },
  { who: "adapter-droid", kind: "Factory", text: "Adapter written · reads duration from the FLAC header." },
  { who: "bench", kind: "Sandbox", text: "20/20 clips · WER 2.90% · p50 1,322 ms" },
  { who: "gate", kind: "Rule", text: "✅ Route it: within 1.5 pts of the best." },
  { who: "qa", kind: "Sandbox", text: "7/7 checks · billed $0.00624 vs catalog $0.00624" },
];

const BUILT_ON = ["Vercel Board", "Factory Droids", "Vercel Sandbox", "AI Gateway", "AI SDK", "Next.js"];

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <div className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#5b5fe0]">{children}</div>;
}

function Card({ className = "", title, body, children }: { className?: string; title: string; body: string; children: React.ReactNode }) {
  return (
    <div className={`flex flex-col overflow-hidden rounded-3xl border border-black/[0.07] bg-[#f6f6fb] ${className}`}>
      <div className="p-7 pb-0">
        <h3 className="font-display text-[1.35rem] font-bold tracking-[-0.03em]">{title}</h3>
        <p className="mt-1.5 max-w-xl font-sans text-[15px] leading-relaxed text-[#2a2748]/70">{body}</p>
      </div>
      <div className="mt-auto px-5 pb-5 pt-6">{children}</div>
    </div>
  );
}

export default function Home() {
  const maxP50 = Math.max(...BENCH.map((b) => b.p50));
  return (
    <main className="font-display text-[#16132e]">
      <Hero />

      {/* The product, live. */}
      <section className="mx-auto max-w-5xl px-5 pt-8">
        <AppWindow title="routable.vercel.app/board">
          <BoardView compact />
        </AppWindow>
        <p className="mt-4 text-center font-sans text-sm text-[#16132e]/45">Live from Vercel Board. These are real runs from today.</p>
      </section>

      {/* Built on. */}
      <section className="mx-auto max-w-5xl px-5 pt-16">
        <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-3 text-[17px] font-semibold tracking-[-0.02em] text-[#16132e]/35">
          {BUILT_ON.map((b) => <span key={b}>{b}</span>)}
        </div>
      </section>

      {/* The problem, in numbers. */}
      <section className="mx-auto max-w-6xl px-5 pt-24 lg:px-10">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-end">
          <div>
            <Eyebrow>The backlog</Eyebrow>
            <h2 className="mt-3 text-balance text-4xl font-bold leading-[1.02] tracking-[-0.045em] sm:text-[3.4rem]">
              Five new speech models a week. <span className="text-[#16132e]/35">Two get routed.</span>
            </h2>
          </div>
          <p className="font-sans text-lg leading-relaxed text-[#2a2748]/80">
            Each new model means an adapter, a benchmark, a price, a catalog entry, QA, a PR and a models page update. That is a day of an engineer's week, every week. Routable gives the work to agents, and a person keeps the final call.
          </p>
        </div>
        <dl className="mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-black/[0.07] bg-black/[0.07] lg:grid-cols-4">
          {[
            ["~3 min", "from new model to a PR that waits for you"],
            ["7", "agents, each claims only its own step"],
            ["60", "real transcriptions per benchmark, in a Sandbox"],
            ["0", "merges without a person's approval"],
          ].map(([n, l]) => (
            <div key={n} className="bg-white p-7">
              <dt className="text-[2.6rem] font-bold leading-none tracking-[-0.05em]">{n}</dt>
              <dd className="mt-2 font-sans text-[15px] text-[#2a2748]/70">{l}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Bento: what each part does. */}
      <section className="mx-auto max-w-6xl px-5 pt-28 lg:px-10">
        <div className="text-center">
          <Eyebrow>How it works</Eyebrow>
          <h2 className="mx-auto mt-3 max-w-3xl text-balance text-4xl font-bold leading-[1.02] tracking-[-0.045em] sm:text-[3.4rem]">
            Seven handoffs. <span className="text-[#5b5fe0]">One Board thread.</span>
          </h2>
        </div>

        <div className="mt-14 grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2" title="Benchmarked on real audio" body="Every run scores the new model against every routed model on the same 20 clips, in a Vercel Sandbox. Word error rate, latency and price, side by side.">
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/[0.05]">
              <div className="grid grid-cols-[minmax(0,1.4fr)_60px_minmax(0,1fr)_70px] items-center gap-x-4 gap-y-3 font-sans text-[13px]">
                <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-black/40">Model</div>
                <div className="text-right text-[11px] font-semibold uppercase tracking-[0.08em] text-black/40">WER</div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-black/40">p50 latency</div>
                <div className="text-right text-[11px] font-semibold uppercase tracking-[0.08em] text-black/40">$/min</div>
                {BENCH.map((b) => (
                  <div key={b.id} className="contents">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="truncate font-mono">{b.id}</span>
                      {b.isNew && <span className="rounded-full bg-[#eef0ff] px-1.5 py-0.5 text-[10px] font-bold text-[#3b3fb8]">NEW</span>}
                    </div>
                    <div className="text-right tabular-nums">{b.wer.toFixed(2)}%</div>
                    <div className="flex items-center gap-2">
                      <div className="h-2 flex-1 rounded-full bg-black/[0.05]">
                        <div className={`h-2 rounded-full ${b.isNew ? "bg-[#5b5fe0]" : "bg-[#16132e]/25"}`} style={{ width: `${Math.max(4, (b.p50 / maxP50) * 100)}%` }} />
                      </div>
                      <span className="w-14 text-right tabular-nums text-black/55">{b.p50.toLocaleString()} ms</span>
                    </div>
                    <div className="text-right tabular-nums">${b.price.toFixed(4)}</div>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card title="Droids write the code" body="Factory Droids write the adapter, the catalog entry and the changelog. When QA fails, the failing checks go back to the Droid.">
            <div className="overflow-hidden rounded-2xl bg-[#16132e] font-mono text-[12px] leading-relaxed text-white/80 shadow-sm">
              <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-2.5 text-white/40">
                <span className="h-2 w-2 rounded-full bg-[#a5a8ff]" /> adapter-droid · droid exec
              </div>
              <pre className="px-4 py-3 whitespace-pre-wrap">{`+ router/providers/
+   google-gemini-3-5-transcribe.ts
~ router/registry.ts
~ router/catalog.json
~ CHANGELOG.md

`}<span className="text-emerald-300">✓ smoke test: 4.82 s, $0.0005</span></pre>
            </div>
          </Card>

          <Card title="Priced right, or it fails" body="QA makes a real call in a Sandbox and checks the billed cost against the catalog price. A wrong price never reaches the router.">
            <ul className="space-y-2 rounded-2xl bg-white p-5 font-sans text-[13px] shadow-sm ring-1 ring-black/[0.05]">
              {["Listed in catalog.json", "Adapter registered", "Transcript returned", "WER under 15%", "Duration measured: 4.82 s", "Billed $0.00624 vs $0.00624", "Latency 1,383 ms"].map((c) => (
                <li key={c} className="flex items-center gap-2.5">
                  <span className="grid h-4 w-4 place-items-center rounded-full bg-emerald-500 text-[10px] text-white">✓</span>
                  {c}
                </li>
              ))}
            </ul>
          </Card>

          <Card className="lg:col-span-2" title="Every handoff is a Board task" body="Each step waits for the one before it. An agent claims only its own task, posts its evidence in the thread, and completes it. You can read the whole trail.">
            <div className="space-y-2 rounded-2xl bg-white p-4 font-sans shadow-sm ring-1 ring-black/[0.05]">
              {THREAD.map((m, i) => (
                <div key={m.who} className="flex items-start gap-3">
                  <div className="flex flex-col items-center">
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-[#eef0ff] text-[11px] font-bold text-[#3b3fb8]">{i + 1}</span>
                  </div>
                  <div className="min-w-0 flex-1 rounded-xl bg-[#f6f6fb] px-3 py-2">
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="font-mono font-semibold text-[#16132e]">{m.who}</span>
                      <span className="text-black/35">{m.kind}</span>
                    </div>
                    <div className="truncate text-[13px] text-[#2a2748]">{m.text}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </section>

      {/* Closing panel. */}
      <section className="px-3 pb-3 pt-28">
        <div className="relative isolate mx-auto max-w-[1900px] overflow-hidden rounded-[32px] bg-[#0d0b1a] px-5 py-24 text-center text-white sm:py-32">
          <video aria-hidden className="pointer-events-none absolute inset-0 -z-10 h-full w-full object-cover opacity-40" src="/hero.mp4" autoPlay muted loop playsInline />
          <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(13,11,26,0.3),rgba(13,11,26,0.9))]" />
          <h2 className="mx-auto max-w-3xl text-balance text-4xl font-bold leading-[1.02] tracking-[-0.045em] sm:text-[3.6rem]">
            A person still decides. <span className="text-[#a5a8ff]">Agents do the rest.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-xl font-sans text-lg text-white/65">Two models wait for approval right now. Read the evidence, then click approve.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/board" className="inline-flex h-14 items-center rounded-full bg-white px-7 text-lg font-semibold text-[#16132e] transition hover:bg-[#eef0ff]">Open the board →</Link>
            <a href="https://github.com/ben564885/routable" className="inline-flex h-14 items-center rounded-full border border-white/25 px-6 text-lg font-semibold transition hover:bg-white/10">Read the code</a>
          </div>
        </div>
      </section>
      <footer className="flex flex-wrap items-center justify-between gap-3 px-8 py-8 font-sans text-sm text-[#16132e]/45">
        <span>Routable · built at Sleigh the Backlog with Vercel and Factory</span>
        <span>Voxline is a fictional company. Audio: LibriSpeech (CC BY 4.0).</span>
      </footer>
    </main>
  );
}
