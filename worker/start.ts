/**
 * Open a Routable run on the Board: one root thread plus one task per step, chained with `needs`.
 *   node --env-file=.env.local worker/start.ts elevenlabs/scribe-v2 "https://elevenlabs.io/blog/..."
 */
import { AGENTS, CHANNEL, STEPS, saveRun, team, type RunState } from "./lib.ts";

export async function startRun(modelId: string, source = "", requestedBy = "Voxline team"): Promise<RunState> {
  const slug = modelId.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
  const runId = `${slug}-${Date.now().toString(36)}`;
  const root = await team.post(CHANNEL, {
    text: `**New model: \`${modelId}\`**\n${source ? `Source: ${source}\n` : ""}Requested by ${requestedBy}. Done when the model is benchmarked, routed at the right price, tested, and a person approves the PR.`,
    labels: { kind: "run", run: runId, model: modelId },
  } as never);
  const rootId = (root as { id: string }).id;

  // One task per step. Each waits for the step before it, so only one agent can claim at a time.
  const tasks: { id: string }[] = [];
  for (const [i, step] of STEPS.entries()) {
    const { task } = await team.tasks.create(CHANNEL, {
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
  await team.reply(rootId, `Opened ${STEPS.length} tasks: ${STEPS.map((s) => `#${state.tasks[s]} ${s}`).join(" → ")}`);
  return state;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [modelId, source] = process.argv.slice(2);
  if (!modelId) throw new Error("usage: worker/start.ts <gateway-model-id> [source-url]");
  const s = await startRun(modelId, source);
  console.log(`run ${s.runId}: root #${s.rootId}`, s.tasks);
}
