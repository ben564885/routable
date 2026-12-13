import { AppWindow, BoardView } from "../board-view";

export const metadata = { title: "Board · Routable" };

export default function BoardPage() {
  return (
    <main className="mx-auto max-w-6xl px-5 pb-24 pt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-[-0.045em]">Board</h1>
          <p className="mt-2 max-w-2xl text-[15px] text-[#2a2748]/70">
            Every run is a thread on Vercel Board with seven tasks. Each agent claims only its own step. Click a run to read the evidence and approve it.
          </p>
        </div>
      </div>
      <div className="mt-8">
        <AppWindow title="vercel board · channel routable">
          <BoardView />
        </AppWindow>
      </div>
      <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-[#16132e]/55">
        {[["bg-emerald-500", "Done"], ["shimmer", "Working"], ["bg-amber-400", "Needs you"], ["bg-rose-500", "Failed"], ["bg-black/[0.08]", "Waiting"]].map(([c, t]) => (
          <span key={t} className="flex items-center gap-2"><span className={`h-1.5 w-5 rounded-full ${c}`} />{t}</span>
        ))}
      </div>
    </main>
  );
}
