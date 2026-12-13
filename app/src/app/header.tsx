"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** On the landing page the bar floats inside the hero card (white). On the platform pages it is a light sticky bar. */
export function Header() {
  const onHero = usePathname() === "/";
  // The app pages have their own sidebar.
  if (!onHero) return null;
  const link = onHero
    ? "rounded-full px-3 py-1.5 text-white/75 transition hover:bg-white/10 hover:text-white"
    : "rounded-full px-3 py-1.5 text-[#16132e]/60 transition hover:bg-black/[0.04] hover:text-[#16132e]";
  return (
    <header className={onHero ? "absolute inset-x-0 top-3 z-30 px-3" : "sticky top-0 z-30 border-b border-black/[0.06] bg-white/80 backdrop-blur-xl"}>
      <nav className={`mx-auto flex items-center justify-between px-5 sm:px-8 ${onHero ? "h-16 max-w-6xl" : "h-14 max-w-6xl"}`}>
        <Link href="/" className={`font-display flex items-center gap-2 text-lg font-bold tracking-[-0.03em] ${onHero ? "text-white" : "text-[#16132e]"}`}>
          <Logo dark={!onHero} />
          Routable
        </Link>
        <div className="flex items-center gap-1 text-sm font-medium">
          <Link href="/board" className={link}>Board</Link>
          <Link href="/models" className={link}>Models</Link>
          <a href="https://github.com/ben564885/routable" className={`${link} hidden sm:inline`}>GitHub</a>
          <Link
            href="/board"
            className={`ml-2 inline-flex h-9 items-center rounded-full px-4 font-semibold transition ${onHero ? "bg-white text-[#16132e] hover:bg-[#eef0ff]" : "bg-[#16132e] text-white hover:bg-[#2a2550]"}`}
          >
            Start a run
          </Link>
        </div>
      </nav>
    </header>
  );
}

/** The Routable mark: one input, three routes, the chosen one in green. Source: public/logo.svg. */
export function Logo({ size = 28 }: { size?: number; dark?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo.svg" alt="Routable" width={size} height={size} className="shrink-0 rounded-[8px] ring-1 ring-white/15" />;
}
