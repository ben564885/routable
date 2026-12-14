import { board } from "@vercel/board";
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The venue network sometimes drops a request without an error, and fetch has no time limit, so one Board call
// could hang a step forever. Every request gets 60 s, except the Board's long-lived event stream.
const plainFetch = globalThis.fetch;
globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (/events|stream/i.test(url)) return plainFetch(input, init);
  const limit = AbortSignal.timeout(60_000);
  return plainFetch(input, { ...init, signal: init?.signal ? AbortSignal.any([init.signal, limit]) : limit });
}) as typeof fetch;

/**
 * The project's OIDC token is for AI Gateway and Sandbox only. Board must act as the person
 * running the floor (their \`vercel login\`), with one profile per agent, so take it out of the env.
 */
export const OIDC = process.env.VERCEL_OIDC_TOKEN ?? "";
delete process.env.VERCEL_OIDC_TOKEN;
process.env.AI_GATEWAY_API_KEY ??= OIDC;

export const ROOT = new URL("..", import.meta.url).pathname.replace(/\/$/, "");
export const CHANNEL = "routable";
/** Tasks live in their own channel, so the Slack mirror of #routable shows one thread per run. */
export const TASKS = "routable-tasks";
export const team = board({ team: "ben564885s-projects" } as Parameters<typeof board>[0]);

export const STEPS = ["spec", "adapter", "bench", "gate", "wiring", "qa", "review"] as const;
export type Step = (typeof STEPS)[number];

/** An agent's Board profile, with its own avatar (Slack shows it through the Board mirror). */
export const agent = (name: string) => team.as({ name, avatar: `https://routable.vercel.app/avatars/${name}.png` } as never);

/** Who does each step: the Board profile it acts as, and what kind of worker it is. */
export const AGENTS: Record<Step, { profile: string; title: string; kind: string }> = {
  spec: { profile: "planner", title: "Read the docs, write the spec", kind: "AI SDK · AI Gateway" },
  adapter: { profile: "adapter-droid", title: "Write the provider adapter", kind: "Factory Droid" },
  bench: { profile: "bench", title: "Benchmark against the router", kind: "Vercel Sandbox" },
  gate: { profile: "gate", title: "Decide: route or not", kind: "Rule" },
  wiring: { profile: "wiring-droid", title: "Add to catalog, pricing, changelog", kind: "Factory Droid" },
  qa: { profile: "qa", title: "Test call + billing check", kind: "Vercel Sandbox" },
  review: { profile: "release", title: "Open the PR, wait for approval", kind: "Human gate" },
};

export type RunState = {
  runId: string;
  rootId: string;
  modelId: string;
  slug: string;
  branch: string;
  tasks: Partial<Record<Step, string>>;
  spec?: Spec;
  bench?: BenchRow[];
  qa?: { ok: boolean; checks: { name: string; ok: boolean; detail: string }[] };
  pr?: string;
  slackTs?: string;
};

export type Spec = {
  vendor: string;
  name: string;
  access: "ai-gateway" | "vendor-direct";
  billingUnit: string;
  pricePerMinute: number;
  priceMath: string;
  returnsDuration: boolean;
  languages: string[];
  notes: string[];
};

export type BenchRow = {
  id: string;
  wer: number;
  latencyP50Ms: number;
  pricePerMinute: number;
  clips: number;
  failures: { file: string; error: string }[];
};

const runsDir = join(ROOT, "runs");
export const runFile = (runId: string) => join(runsDir, runId, "state.json");
export function loadRun(runId: string): RunState {
  return JSON.parse(readFileSync(runFile(runId), "utf8"));
}
/** A run started from the website has no local state yet: rebuild it from the Board's root post and tasks. */
export async function loadOrRebuildRun(runId: string): Promise<RunState> {
  if (existsSync(runFile(runId))) return loadRun(runId);
  const { threads } = (await team.threads({ channel: CHANNEL, label: { kind: "run", run: runId } } as never)) as unknown as {
    threads: { message: { id: string; labels: Record<string, string> } }[];
  };
  const root = threads[0]?.message;
  if (!root) throw new Error(`no run root for ${runId}`);
  const list = async (channel: string) => ((await team.tasks.list({ channel, label: { run: runId }, state: "all", limit: 20 } as never)) as unknown as { tasks: unknown[] }).tasks;
  const found = await list(TASKS);
  const { tasks } = { tasks: found.length ? found : await list(CHANNEL) } as unknown as {
    tasks: { message: { id: string; labels: Record<string, string> } }[];
  };
  const modelId = root.labels.model;
  const slug = modelId.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
  const s: RunState = {
    runId, rootId: root.id, modelId, slug, branch: `add/${slug}`,
    tasks: Object.fromEntries(tasks.map((t) => [t.message.labels.step, t.message.id])),
  } as RunState;
  saveRun(s);
  return s;
}

export function saveRun(s: RunState) {
  mkdirSync(join(runsDir, s.runId), { recursive: true });
  writeFileSync(runFile(s.runId), JSON.stringify(s, null, 2));
}
export const worktree = (s: RunState) => join(runsDir, s.runId, "repo");

export function sh(cmd: string, args: string[], cwd = ROOT): string {
  // GitHub over this venue's network sometimes times out: network git commands get 60 s and three tries.
  const network = cmd === "git" && ["push", "fetch", "pull"].includes(args.find((a) => !a.startsWith("-")) ?? "");
  for (let i = 1; ; i++) {
    try {
      return execFileSync(cmd, args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: network ? 60_000 : undefined }).trim();
    } catch (e) {
      if (!network || i >= 3) throw e;
      execFileSync("sleep", [String(3 * i)]);
    }
  }
}

/** Run a Factory Droid headless in the run's worktree, with a time limit and one retry on a faster model. */
export async function droid(s: RunState, prompt: string, onLine?: (l: string) => void): Promise<string> {
  const models = [process.env.DROID_MODEL ?? "anthropic/claude-sonnet-5.5", "anthropic/claude-haiku-5.5"];
  let last: Error | undefined;
  for (const model of models) {
    try {
      return await droidOnce(s, prompt, model, 12 * 60_000, onLine);
    } catch (e) {
      last = e as Error;
      console.error(`[droid] ${model} failed: ${last.message.slice(0, 200)}`);
    }
  }
  throw last;
}

function droidOnce(s: RunState, prompt: string, model: string, timeoutMs: number, onLine?: (l: string) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const bin = join(process.env.HOME!, ".local/bin/droid");
    const p = spawn(bin, ["exec", "-m", model, "-r", process.env.DROID_REASONING ?? "low", "--auto", "high", "--cwd", worktree(s), prompt], {
      env: { ...process.env, AI_GATEWAY_API_KEY: OIDC },
      stdio: ["ignore", "pipe", "pipe"],
    });
    const timer = setTimeout(() => p.kill("SIGTERM"), timeoutMs);
    let out = "", err = "";
    p.stdout.on("data", (d) => { out += d; onLine?.(String(d)); });
    p.stderr.on("data", (d) => (err += d));
    p.on("close", (code) => {
      clearTimeout(timer);
      code === 0 ? resolve(out.trim()) : reject(new Error(`droid (${model}) exited ${code}: ${(err || out).slice(-500)}`));
    });
  });
}

export function ensureWorktree(s: RunState) {
  if (existsSync(worktree(s))) return;
  sh("git", ["fetch", "-q", "origin", "main"]);
  sh("git", ["worktree", "add", "-q", "-B", s.branch, worktree(s), "origin/main"]);
  sh("ln", ["-s", join(ROOT, "node_modules"), join(worktree(s), "node_modules")]);
}

export function commitAndPush(s: RunState, message: string): string {
  const wt = worktree(s);
  sh("git", ["add", "-A"], wt);
  const dirty = sh("git", ["status", "--porcelain"], wt);
  if (dirty) sh("git", ["-c", "user.name=Routable", "-c", "user.email=routable@users.noreply.github.com", "commit", "-qm", message], wt);
  sh("git", ["push", "-q", "-f", "origin", s.branch], wt);
  return sh("git", ["rev-parse", "--short", "HEAD"], wt);
}

export const pct = (x: number) => `${(x * 100).toFixed(2)}%`;
export const usd = (x: number) => `$${x.toFixed(4)}`;

/**
 * Progress for people: a reply in the run's thread on #routable.
 * Vercel Board mirrors #routable to Slack both ways, so this shows in Slack too.
 */
export async function slack(s: RunState, text: string, who = "routable"): Promise<void> {
  try {
    const md = text.replace(/:white_check_mark:/g, "✅").replace(/(^|\s)\*([^*\n]+)\*/g, "$1**$2**");
    await agent(who).reply(s.rootId, md);
  } catch (e) {
    console.error("[thread]", (e as Error).message);
  }
}

/** Before a merge: rebase the run's branch on the latest main. On a conflict, a Droid resolves it (keep both models). */
export async function rebaseOnMain(s: RunState): Promise<string> {
  const wt = worktree(s);
  sh("git", ["fetch", "-q", "origin", "main"], wt);
  try {
    sh("git", ["-c", "user.name=Routable", "-c", "user.email=routable@users.noreply.github.com", "rebase", "origin/main"], wt);
    sh("git", ["push", "-q", "--force", "origin", `HEAD:${s.branch}`], wt);
    return "rebased cleanly";
  } catch {
    const conflicted = sh("git", ["diff", "--name-only", "--diff-filter=U"], wt).trim();
    await droid(
      s,
      `A git rebase of this branch onto origin/main stopped with conflicts in: ${conflicted}.
Another model was routed on main while this branch was open. Resolve every conflict by KEEPING BOTH sides: both catalog entries in router/catalog.json (valid JSON), both imports and both keys in router/registry.ts, both lines in CHANGELOG.md.
Then run: git add -A && GIT_EDITOR=true git -c user.name=Routable -c user.email=routable@users.noreply.github.com rebase --continue
Repeat until the rebase is done. Check that router/catalog.json parses with node -e "JSON.parse(require('fs').readFileSync('router/catalog.json','utf8'))". Reply with one line.`,
    );
    sh("git", ["push", "-q", "--force", "origin", `HEAD:${s.branch}`], wt);
    return `a Droid resolved conflicts in ${conflicted.replace(/\n/g, ", ")}`;
  }
}
