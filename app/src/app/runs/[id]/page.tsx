import { Suspense } from "react";
import { RunView } from "./run-view";

async function Run({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RunView id={id} />;
}

export default function RunPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto max-w-6xl px-5 pb-24 pt-10">
      <Suspense fallback={<div className="py-24 text-center text-[#16132e]/45">Reading the board…</div>}>
        <Run params={params} />
      </Suspense>
    </main>
  );
}
