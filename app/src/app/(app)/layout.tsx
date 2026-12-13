import { Suspense } from "react";
import Link from "next/link";
import { Sidebar } from "./sidebar";
import { Logo } from "../header";
import { SearchBox } from "./search";
import catalog from "../../../../router/catalog.json";

const MODELS = (catalog as { id: string; name: string; status: string }[]).filter((m) => m.status !== "retired").map(({ id, name }) => ({ id, name }));

/** The app, laid out like the current Shopify admin: a full-height dark navigation, and the page in a light inset panel. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="polaris min-h-dvh bg-[#1a1a1a]">
      {/* Small screens: one dark bar with the logo and search. */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 bg-[#1a1a1a] px-3 md:hidden">
        <Link href="/" aria-label="Routable home"><Logo size={28} /></Link>
        <Suspense fallback={null}><SearchBox models={MODELS} /></Suspense>
      </header>
      <div className="flex">
        <Suspense fallback={<div className="hidden w-[248px] shrink-0 md:block" />}>
          <Sidebar search={<SearchBox models={MODELS} />} />
        </Suspense>
        <main className="min-h-[calc(100dvh-56px)] min-w-0 flex-1 bg-[#f1f1f1] md:my-2 md:mr-2 md:min-h-[calc(100dvh-16px)] md:rounded-xl">
          <div className="mx-auto max-w-[1100px] px-4 pb-16 pt-5 sm:px-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
