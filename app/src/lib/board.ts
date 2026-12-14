import "server-only";
import { board } from "@vercel/board";

export const CHANNEL = "routable";
export const TASKS = "routable-tasks";
export const STEPS = ["spec", "adapter", "bench", "gate", "wiring", "qa", "review"] as const;
export type Step = (typeof STEPS)[number];

export const AGENTS: Record<Step, { label: string; who: string; kind: string }> = {
  spec: { label: "Spec", who: "planner", kind: "AI SDK · AI Gateway" },
  adapter: { label: "Adapter", who: "adapter-droid", kind: "Factory Droid" },
  bench: { label: "Bench", who: "bench", kind: "Vercel Sandbox" },
  gate: { label: "Gate", who: "gate", kind: "Rule" },
  wiring: { label: "Wiring", who: "wiring-droid", kind: "Factory Droid" },
  qa: { label: "QA", who: "qa", kind: "Vercel Sandbox" },
  review: { label: "Review", who: "release", kind: "Human gate" },
};

export const team = () => board({ team: "ben564885s-projects" } as never);

type Labels = Record<string, string>;
type Author = { handle?: string; name?: string; profile?: string | null; actor?: string };
export type Msg = { id: string; text: string; labels: Labels; createdAt: string; by: Author; task?: TaskInfo };
export type TaskInfo = { state: string; claim: { actor: string; until: string } | null; result: string | null; reason: string | null; blocked: { reason: string } | null };

export type RunSummary = {
  runId: string;
  rootId: string;
  model: string;
  createdAt: string;
  approved: boolean;
  merged: boolean;
  steps: { step: Step; id: string; state: string; result: string | null; needs: string[]; epoch: number; createdAt: string | null; blocked: string | null }[];
};

export function authorName(by: Author): string {
  return by.profile ?? by.handle ?? by.name ?? "someone";
}

// Board allows 1,500 requests a minute per login, shared with the worker. Viewers share one result for a few seconds.
const memo = new Map<string, { at: number; value: Promise<unknown> }>();
function cached<T>(key: string, ms: number, load: () => Promise<T>): Promise<T> {
  const hit = memo.get(key);
  if (hit && Date.now() - hit.at < ms) return hit.value as Promise<T>;
  const value = load().catch((e) => { memo.delete(key); throw e; });
  memo.set(key, { at: Date.now(), value });
  return value;
}

export function listRuns(): Promise<RunSummary[]> {
  return cached("runs", 5000, listRunsNow);
}

async function listRunsNow(): Promise<RunSummary[]> {
  const t = team();
  const { threads } = (await t.threads({ channel: CHANNEL, label: { kind: "run" }, limit: 20 } as never)) as unknown as {
    threads: { message: Msg }[];
  };
  const runs = await Promise.all(
    threads.filter(({ message: m }) => m.labels.hidden !== "yes").map(async ({ message: m }) => {
      const list = async (channel: string) => ((await t.tasks.list({ channel, label: { run: m.labels.run }, state: "all", limit: 20 } as never)) as unknown as { tasks: unknown[] }).tasks;
      const found = await list(TASKS);
      const { tasks } = { tasks: found.length ? found : await list(CHANNEL) } as unknown as {
        tasks: { message: Msg }[];
      };
      const steps = STEPS.map((step) => {
        const tm = tasks.find((x) => x.message.labels.step === step)?.message;
        const task = tm?.task as unknown as { needs?: string[]; epoch?: number; blocked?: unknown } | undefined;
        return { step, id: tm?.id ?? "", state: tm?.task?.state ?? "missing", result: tm?.task?.result ?? null, needs: task?.needs ?? [], epoch: task?.epoch ?? 0, createdAt: tm?.createdAt ?? null, blocked: task?.blocked ? JSON.stringify(task.blocked).slice(0, 80) : null };
      });
      return {
        runId: m.labels.run,
        rootId: m.id,
        model: m.labels.model,
        createdAt: m.createdAt,
        approved: m.labels.approved === "yes",
        merged: m.labels.merged === "yes",
        steps,
      } satisfies RunSummary;
    }),
  );
  return runs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getRun(runId: string) {
  return cached(`run:${runId}`, 4000, () => getRunNow(runId));
}

async function getRunNow(runId: string) {
  const runs = await listRuns();
  const run = runs.find((r) => r.runId === runId);
  if (!run) return null;
  const t = team();
  const [root, ...stepThreads] = await Promise.all([
    t.thread(run.rootId) as unknown as Promise<{ message: Msg; replies: Msg[] }>,
    ...run.steps.map((s) => (s.id ? (t.thread(s.id) as unknown as Promise<{ message: Msg; replies: Msg[] }>) : Promise.resolve(null))),
  ]);
  return {
    run,
    root,
    threads: run.steps.map((s, i) => ({ ...s, thread: stepThreads[i] })),
  };
}

export async function approveRun(runId: string, who: string) {
  const runs = await listRuns();
  const run = runs.find((r) => r.runId === runId);
  if (!run) throw new Error("no such run");
  const t = team();
  await t.label(run.rootId, { set: { approved: "yes" } } as never);
  memo.clear(); // the next read shows the approval at once
  await t.reply(run.rootId, `✅ Approved by ${who} in Routable. The release agent will merge the PR.`);
}

export function currentStep(r: RunSummary): { step: Step | "done"; state: string } {
  if (r.merged) return { step: "done", state: "merged" };
  const failed = r.steps.find((s) => s.state === "failed");
  if (failed) return { step: failed.step, state: "failed" };
  const active = r.steps.find((s) => s.state === "claimed" || s.state === "blocked");
  if (active) return { step: active.step, state: active.state };
  const next = r.steps.find((s) => s.state !== "completed" && s.state !== "canceled");
  return next ? { step: next.step, state: next.state } : { step: "done", state: "completed" };
}

/** Speech models on AI Gateway that are not routed yet: what the "Start a run" control offers. */
export const CANDIDATES = [
  "elevenlabs/scribe-v2",
  "google/gemini-3.5-transcribe",
  "fish-audio/transcribe-2-pro",
  "fish-audio/transcribe-1",
  "assemblyai/stt-3.7",
] as const;

const TITLES: Record<Step, string> = {
  spec: "Spec the model", adapter: "Write the adapter", bench: "Benchmark in a Sandbox", gate: "Decide: route it?",
  wiring: "Wire catalog, price, changelog", qa: "QA: real call + billing", review: "Open the PR for approval",
};

/** Same as worker/start.ts: a root post, then seven tasks, each waiting for the one before it. */
export async function createRun(modelId: string, source: string | undefined, requestedBy: string) {
  const t = team();
  const slug = modelId.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
  const runId = `${slug}-${Date.now().toString(36)}`;
  await t.post(CHANNEL, {
    text: `**New model: \`${modelId}\`**\n${source ? `Source: ${source}\n` : ""}Requested by ${requestedBy}. Done when the model is benchmarked, routed at the right price, tested, and a person approves the PR.`,
    labels: { kind: "run", run: runId, model: modelId },
  } as never);
  let prev: string | undefined;
  for (const [i, step] of STEPS.entries()) {
    const { task } = (await t.tasks.create(TASKS, {
      text: `${i + 1}. ${TITLES[step]} · \`${modelId}\``,
      labels: { run: runId, step, model: modelId },
      needs: prev ? [prev] : [],
    } as never)) as unknown as { task: { id: string } };
    prev = task.id;
  }
  return runId;
}

export type Launch = { id: string; model: string; released: number; text: string; createdAt: string };

/** Launches the scout agent posted that nobody has started yet. */
export function listLaunches(): Promise<Launch[]> {
  return cached("launches", 8000, listLaunchesNow);
}

async function listLaunchesNow(): Promise<Launch[]> {
  const { threads } = (await team().threads({ channel: CHANNEL, label: { kind: "launch" }, limit: 20 } as never)) as unknown as { threads: { message: Msg }[] };
  return threads
    .map(({ message: m }) => ({ id: m.id, model: m.labels.model, released: Number(m.labels.released ?? 0), text: m.text, createdAt: m.createdAt }))
    .sort((a, b) => b.released - a.released);
}

/** Start a run from a launch: reply `start` in its thread, the same as a person does in Slack. The worker turns the launch post into the run. */
export async function startLaunch(id: string) {
  const launches = await listLaunches();
  if (!launches.some((l) => l.id === id)) throw new Error("That launch is already running or gone.");
  // The worker does not see its own account's messages in the event feed, so the web marks the launch and the worker polls for it.
  await team().label(id, { set: { requested: "yes" } } as never);
  await team().reply(id, "start (Start run on routable.vercel.app)");
}

const CONFIG = "routable-config";
type ConfigMsg = { id: string; labels: Record<string, string> };

/** The scout's daily run time, "HH:MM" Pacific. Stored as a label on a Board post in a channel that does not sync to Slack. */
export async function getScoutSchedule(): Promise<{ at: string; id: string | null }> {
  const { threads } = (await team().threads({ channel: CONFIG, label: { kind: "scout-schedule" }, limit: 1 } as never)) as unknown as { threads: { message: ConfigMsg }[] };
  const m = threads[0]?.message;
  return { at: m?.labels.at ?? "08:00", id: m?.id ?? null };
}

export async function setScoutSchedule(at: string) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(at)) throw new Error("Use HH:MM.");
  const { id } = await getScoutSchedule();
  if (id) await team().label(id, { set: { at } } as never);
  else await team().post(CONFIG, { text: "Scout schedule: when the daily launch detector runs.", labels: { kind: "scout-schedule", at, tz: "America/Los_Angeles" } } as never);
}
