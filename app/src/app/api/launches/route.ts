import { connection } from "next/server";
import { listLaunches } from "@/lib/board";

export async function GET() {
  await connection();
  try {
    return Response.json({ launches: await listLaunches() });
  } catch (e) {
    return Response.json({ launches: [], error: (e as Error).message });
  }
}
