import type { Metadata } from "next";
import { Figtree, Geist, Geist_Mono, Inter } from "next/font/google";
import { Suspense } from "react";
import { Header } from "./header";
import "./globals.css";
import "lenis/dist/lenis.css";
import { SmoothScroll } from "./smooth-scroll";

const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"], weight: ["500", "600", "700", "800"] });
const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Routable · Benchmark and deploy new speech models",
  description: "A software factory: agents on Vercel Board take a new speech model from announcement to benchmarked, priced, tested and routed. A person approves.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${figtree.variable} ${geist.variable} ${geistMono.variable} ${inter.variable}`}>
      <body className="min-h-dvh bg-white font-sans text-[#16132e] antialiased">
        <SmoothScroll />
        <Suspense fallback={null}>
          <Header />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
