import { Suspense } from "react";
import { RunView } from "./run-view";

async function Run({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RunView id={id} />;
}

export default function RunPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <>
      <Suspense fallback={<div className="py-24 text-center text-[#16132e]/45">Reading the board…</div>}>
        <Run params={params} />
      </Suspense>
    </>
  );
}
