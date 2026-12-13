import { getRun } from "@/lib/board";


export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const run = await getRun(id);
  return run ? Response.json(run) : Response.json({ error: "not found" }, { status: 404 });
}
