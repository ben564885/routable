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

  const tasks = await team.tasks.createMany(
    CHANNEL,
    STEPS.map((step, i) => ({
      key: step,
      text: `${i + 1}. ${AGENTS[step].title} · \`${modelId}\``,
      labels: { run: runId, step, model: modelId },
      needs: i ? [{ key: STEPS[i - 1] }] : [],
    })),
    { id: runId },
  );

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
