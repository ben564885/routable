import type { Metadata } from "next";
import { Figtree, Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"], weight: ["500", "600", "700", "800"] });
const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Routable · new speech model in, routed model out",
  description: "A software factory: agents on Vercel Board take a new speech model from announcement to benchmarked, priced, tested and routed. A person approves.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${figtree.variable} ${geist.variable} ${geistMono.variable}`}>
      <body className="min-h-dvh bg-[#08080a] font-sans text-white antialiased">
        <header className="absolute inset-x-0 top-3 z-30 px-3">
          <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
            <Link href="/" className="font-display flex items-center gap-2 text-lg font-bold tracking-[-0.03em]">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-white text-[13px] font-extrabold text-black">R</span>
              Routable
            </Link>
            <div className="flex items-center gap-1 text-sm font-medium text-white/70">
              <Link href="/#board" className="rounded-full px-3 py-1.5 transition hover:bg-white/10 hover:text-white">Board</Link>
              <Link href="/models" className="rounded-full px-3 py-1.5 transition hover:bg-white/10 hover:text-white">Models</Link>
              <a href="https://github.com/ben564885/routable" className="rounded-full px-3 py-1.5 transition hover:bg-white/10 hover:text-white">GitHub</a>
            </div>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
