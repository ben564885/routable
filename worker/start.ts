/**
 * Open a Routable run on the Board: one root thread plus one task per step, chained with `needs`.
 *   node --env-file=.env.local worker/start.ts elevenlabs/scribe-v2 "https://elevenlabs.io/blog/..."
 */
import { AGENTS, CHANNEL, STEPS, TASKS, agent, saveRun, team, type RunState } from "./lib.ts";

/** With `fromMessage`, the person's own message (from Slack or the web) becomes the run's thread. */
export async function startRun(modelId: string, source = "", requestedBy = "Voxline team", fromMessage?: string): Promise<RunState> {
  const slug = modelId.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
  const runId = `${slug}-${Date.now().toString(36)}`;
  const labels = { kind: "run", run: runId, model: modelId };
  let rootId: string;
  if (fromMessage) {
    await team.label(fromMessage, { set: labels } as never);
    rootId = fromMessage;
  } else {
    const root = await agent("routable").post(CHANNEL, {
      text: `**New model: \`${modelId}\`**\n${source ? `Source: ${source}\n` : ""}Requested by ${requestedBy}. Done when the model is benchmarked, routed at the right price, tested, and a person approves the PR.`,
      labels,
    } as never);
    rootId = (root as { id: string }).id;
  }

  // One task per step. Each waits for the step before it, so only one agent can claim at a time.
  const tasks: { id: string }[] = [];
  for (const [i, step] of STEPS.entries()) {
    const { task } = await team.tasks.create(TASKS, {
      text: `${i + 1}. ${AGENTS[step].title} · \`${modelId}\``,
      labels: { run: runId, step, model: modelId },
      needs: i ? [tasks[i - 1].id] : [],
    } as never);
    tasks.push(task as { id: string });
  }

  const state: RunState = {
    runId,
    rootId,
    modelId,
    slug,
    branch: `add/${slug}`,
    tasks: Object.fromEntries(STEPS.map((s, i) => [s, tasks[i].id])),
  };
  saveRun(state);
  await agent("routable").reply(rootId, `On it. ${STEPS.length} agents, one Board task each: ${STEPS.join(" → ")}. Live: https://routable.vercel.app/runs/${runId}`);
  return state;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [modelId, source] = process.argv.slice(2);
  if (!modelId) throw new Error("usage: worker/start.ts <gateway-model-id> [source-url]");
  const s = await startRun(modelId, source);
  console.log(`run ${s.runId}: root #${s.rootId}`, s.tasks);
}
