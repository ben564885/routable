import { connection } from "next/server";
import { CANDIDATES, createRun, listRuns } from "@/lib/board";


export async function GET() {
  await connection();
  try {
    return Response.json({ runs: await listRuns() });
  } catch (e) {
    return Response.json({ runs: [], error: (e as Error).message }, { status: 200 });
  }
}

export async function POST(req: Request) {
  const { model } = (await req.json().catch(() => ({}))) as { model?: string };
  if (!model || !(CANDIDATES as readonly string[]).includes(model)) {
    return Response.json({ ok: false, error: "Pick one of the listed models." }, { status: 400 });
  }
  const runs = await listRuns();
  const open = runs.find((r) => r.model === model && !r.merged && !r.steps.some((s) => s.state === "failed" || s.state === "canceled"));
  if (open) return Response.json({ ok: false, error: `A run for ${model} is already open.`, runId: open.runId }, { status: 409 });
  try {
    const runId = await createRun(model, undefined, "the Routable website");
    return Response.json({ ok: true, runId });
  } catch (e) {
    return Response.json({ ok: false, error: (e as Error).message }, { status: 500 });
  }
}
