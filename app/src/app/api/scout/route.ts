import { connection } from "next/server";
import { getScoutSchedule, setScoutSchedule } from "@/lib/board";

export async function GET() {
  await connection();
  try { return Response.json({ at: (await getScoutSchedule()).at }); } catch (e) { return Response.json({ at: "08:00", error: (e as Error).message }); }
}

export async function POST(req: Request) {
  const { at } = (await req.json().catch(() => ({}))) as { at?: string };
  try { await setScoutSchedule(String(at)); return Response.json({ ok: true, at }); } catch (e) { return Response.json({ ok: false, error: (e as Error).message }, { status: 400 }); }
}
