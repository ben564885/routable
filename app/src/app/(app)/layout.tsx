import { Suspense } from "react";
import { Sidebar } from "./sidebar";

/** The app: a grey frame, the sidebar on the left, and the page in a white panel. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh bg-[#ececf0]">
      <Suspense fallback={<div className="hidden w-[272px] lg:block" />}>
        <Sidebar />
      </Suspense>
      <div className="min-w-0 flex-1 p-2 lg:pl-0">
        <main className="min-h-[calc(100dvh-16px)] rounded-[22px] border border-black/[0.06] bg-white shadow-[0_1px_2px_rgba(22,19,46,0.04),0_12px_40px_-12px_rgba(22,19,46,0.10)]">
          {children}
        </main>
      </div>
    </div>
  );
}
