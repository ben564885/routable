"use client";

import { useEffect, useRef } from "react";

/** Scroll the card takes to grow to the wall (in screen heights), and its gap at rest (px). Same as the Buzzle revamp hero. */
const GROW_VH = 0.6;
const EDGE = 12;
const DEEP = "#0d0b1a";

function ArrowRight() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="h-[1.1em] w-[1.1em]" aria-hidden>
      <path d="M4 10h11m0 0-4.5-4.5M15 10l-4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * The hero card: a looping video behind a centered headline. It sits 12px from the
 * screen edges with round corners, and grows to the wall as you scroll.
 */
export function Hero() {
  const track = useRef<HTMLElement>(null);
  const card = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const t = track.current, c = card.current;
      if (!t || !c) return;
      const vh = window.innerHeight, vw = document.documentElement.clientWidth;
      const g = Math.min(1, Math.max(0, -t.getBoundingClientRect().top / (GROW_VH * vh)));
      const e = g < 0.5 ? 2 * g * g : 1 - Math.pow(-2 * g + 2, 2) / 2;
      const w0 = Math.min(1900, vw - 2 * EDGE);
      c.style.width = `${w0 + (vw - w0) * e}px`;
      c.style.borderRadius = `${32 * (1 - e)}px`;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section ref={track} style={{ height: `${100 + GROW_VH * 100}svh` }}>
      <div className="sticky top-0 flex justify-center" style={{ height: "100svh", paddingTop: EDGE }}>
        <div
          ref={card}
          className="relative flex shrink-0 items-center justify-center overflow-hidden px-5"
          style={{ backgroundColor: DEEP, width: `min(1900px, calc(100vw - ${2 * EDGE}px))`, height: `calc(100svh - ${2 * EDGE}px)`, minHeight: 520, borderRadius: 32 }}
        >
          <video
            aria-hidden
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            src="/hero.mp4"
            poster="/hero.jpg"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
          />
          {/* A soft dark veil so the white headline stays easy to read. */}
          <div aria-hidden className="pointer-events-none absolute inset-0" style={{ backgroundImage: "linear-gradient(180deg, rgb(8 6 16 / 0.55) 0%, rgb(8 6 16 / 0.45) 45%, rgb(8 6 16 / 0.75) 100%)" }} />

          <div className="relative mx-auto max-w-[96vw] text-center sm:max-w-none">
            <h1 className="mx-auto max-w-5xl text-balance font-display text-[2.6rem] font-bold leading-[1.02] tracking-[-0.045em] text-white sm:text-[min(4.6rem,7vh,5vw)]">
              Benchmark and deploy new speech models as soon as they release.
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
              Agents test each new model against the models you already use, add it to your router and open a pull request. You approve the merge.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <a
                href="/board?tour=1"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 text-base font-extrabold text-[#16132e] transition hover:bg-[#eef0ff] sm:h-14 sm:text-lg"
              >
                Open the Board (Judges Click Here)
                <ArrowRight />
              </a>
              <a href="/models" className="inline-flex h-12 items-center px-4 text-base font-semibold text-white/80 transition hover:text-white sm:h-14 sm:text-lg">
                Routed models
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
