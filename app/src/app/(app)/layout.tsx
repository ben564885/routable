import { Suspense } from "react";
import Link from "next/link";
import { Sidebar } from "./sidebar";
import { Logo } from "../header";
import { SearchBox } from "./search";
import catalog from "../../../../router/catalog.json";

/** The app, laid out like the Shopify admin (Polaris): dark top bar, grey navigation, light page. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="polaris min-h-dvh bg-[#1a1a1a]">
      <header className="sticky top-0 z-30 grid h-14 grid-cols-[240px_1fr_240px] items-center bg-[#1a1a1a] px-3">
        <Link href="/" className="flex items-center gap-2 px-2">
          <Logo size={28} />
          <span className="text-[14px] font-[650] text-white">Routable</span>
        </Link>
        <Suspense fallback={<div className="mx-auto h-9 w-full max-w-[600px] rounded-[10px] bg-[#303030]" />}>
          <SearchBox models={(catalog as { id: string; name: string; status: string }[]).filter((m) => m.status !== "retired").map(({ id, name }) => ({ id, name }))} />
        </Suspense>
        <div className="flex items-center justify-end gap-2">
          <span className="flex items-center gap-1.5 text-[12px] text-[#b5b5b5]"><span className="size-1.5 rounded-full bg-[#29845a] pulse-dot" />Live</span>
          <a href="https://app.slack.com/client/T0CS6CUCHHQ/C0CS6D72N1G" target="_blank" title="Open #routable in the Voxline Slack" className="flex h-8 items-center gap-2 rounded-lg bg-[#303030] pl-1 pr-2.5 text-[12px] font-[550] text-white transition hover:bg-[#4a4a4a]">
            <span className="grid size-6 place-items-center rounded-md bg-[#36fba1] text-[11px] font-bold text-[#014b40]">VX</span>Voxline
          </a>
        </div>
      </header>
      <div className="flex bg-[#ebebeb]">
        <Suspense fallback={<div className="hidden w-[240px] shrink-0 bg-[#ebebeb] md:block" />}>
          <Sidebar />
        </Suspense>
        <main className="min-h-[calc(100dvh-56px)] min-w-0 flex-1 rounded-tl-xl bg-[#f1f1f1] md:rounded-tl-xl">
          <div className="mx-auto max-w-[1100px] px-4 pb-16 pt-5 sm:px-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
