/** Reopen a run's failed tasks so the floor picks them up again: node worker/reopen.ts <runId> */
import { loadRun, team } from "./lib.ts";
const s = loadRun(process.argv[2]);
for (const [step, id] of Object.entries(s.tasks)) {
  try { await team.tasks.reopen(id!); console.log(`reopened ${step}`); } catch (e) { /* not failed */ }
}
