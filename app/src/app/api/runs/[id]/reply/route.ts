import { listRuns, team } from "@/lib/board";

/** Reply in a run's Board thread from the web app. The worker reads "approve" and "reject" the same way it reads them from Slack. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { text } = (await req.json().catch(() => ({}))) as { text?: string };
  const body = String(text ?? "").trim().slice(0, 2000);
  if (!body) return Response.json({ ok: false, error: "Write something first." }, { status: 400 });
  try {
    const run = (await listRuns()).find((r) => r.runId === id);
    if (!run) return Response.json({ ok: false, error: "No such run." }, { status: 404 });
    await team().reply(run.rootId, body);
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ ok: false, error: (e as Error).message }, { status: 500 });
  }
}
