import { connection } from "next/server";
import { listRuns } from "@/lib/board";


export async function GET() {
  await connection();
  try {
    return Response.json({ runs: await listRuns() });
  } catch (e) {
    return Response.json({ runs: [], error: (e as Error).message }, { status: 200 });
  }
}
