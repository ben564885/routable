import { approveRun } from "@/lib/board";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { name } = (await req.json().catch(() => ({}))) as { name?: string };
  try {
    await approveRun(id, (name || "the model owner").slice(0, 40));
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ ok: false, error: (e as Error).message }, { status: 400 });
  }
}
