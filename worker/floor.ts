/**
 * The factory floor: one loop per agent. Each claims only its own step from the Board,
 * does the work, posts what it did in the task thread, and completes the task so the next one is ready.
 *   node --env-file=.env.local worker/floor.ts
 */
import { readFileSync } from "node:fs";
import { generateText } from "ai";
import { gateway } from "@ai-sdk/gateway";
import {
  AGENTS, CHANNEL, TASKS, STEPS, ROOT, team, agent, slack, rebaseOnMain, loadRun, loadOrRebuildRun, saveRun, droid, ensureWorktree, commitAndPush, sh, worktree, pct, usd,
  type RunState, type Step, type Spec, type BenchRow,
} from "./lib.ts";
import { inSandbox } from "./sandbox.ts";

/** The end of a Droid's reply, cut at a line start so no word is split. */
const tail = (text: string, n: number) => {
  if (text.length <= n) return text;
  const cut = text.slice(-n);
  const nl = cut.indexOf("\n");
  return nl >= 0 ? cut.slice(nl + 1) : cut;
};

type Claim = Awaited<ReturnType<typeof team.tasks.claim>> & { task: { id: string; labels: Record<string, string> } };
type Ctx = { s: RunState; say: (text: string) => Promise<unknown>; announce: (text: string) => Promise<unknown> };

const catalog = () => JSON.parse(readFileSync(`${ROOT}/router/catalog.json`, "utf8")) as { id: string; status: string }[];

const handlers: Record<Step, (c: Ctx) => Promise<string>> = {
  /* 1 ─ Planner: read the model's listing and docs, write a routing spec. */
  async spec({ s, say }) {
    const models = (await (await fetch("https://ai-gateway.vercel.sh/v1/models")).json()).data as Record<string, unknown>[];
    const listing = models.find((m) => m.id === s.modelId);
    if (!listing) throw new Error(`${s.modelId} is not on Vercel AI Gateway`);
    await say(`Found \`${s.modelId}\` on Vercel AI Gateway. Reading its listing and pricing.`);
    const { text } = await generateText({
      model: gateway("google/gemini-3.6-flash"),
      prompt: `You write a routing spec for a speech-to-text router. Model listing (JSON): ${JSON.stringify(listing)}

Rules for price: convert to USD per audio minute.
- transcription_duration_cost_per_second → × 60.
- audio_input_token_cost (per token) → speech audio is 32 tokens/second, so 1,920 audio tokens per minute; add output text at ~200 tokens/minute × the "output" price.
Show the arithmetic in priceMath.
returnsDuration: false if billing is per token (the API then does not report audio duration), true if per second.

Answer ONLY with JSON: {"vendor":string,"name":string,"access":"ai-gateway","billingUnit":string,"pricePerMinute":number,"priceMath":string,"returnsDuration":boolean,"languages":string[],"notes":string[]}. notes: 2-4 short implementation gotchas for the adapter author.`,
    });
    const spec = JSON.parse(text.replace(/^[^{]*/, "").replace(/[^}]*$/, "")) as Spec;
    s.spec = spec;
    saveRun(s);
    await say(
      `**Spec**\n- ${spec.vendor} ${spec.name}, via ${spec.access}\n- Billing: ${spec.billingUnit} → **${usd(spec.pricePerMinute)}/min** (${spec.priceMath})\n- Returns audio duration: ${spec.returnsDuration ? "yes" : "**no**"}\n${spec.notes.map((n) => `- ${n}`).join("\n")}`,
    );
    return `spec: ${usd(spec.pricePerMinute)}/min, ${spec.billingUnit}`;
  },

  /* 2 ─ Adapter Droid: write router/providers/<slug>.ts and register it. */
  async adapter({ s, say }) {
    ensureWorktree(s);
    await say(`Starting a Factory Droid in a worktree on branch \`${s.branch}\`.`);
    const out = await droid(
      s,
      `You are adding a speech-to-text provider to the Voxline router in this repo.
Model id: ${s.modelId}. Spec: ${JSON.stringify(s.spec)}.

1. Read router/types.ts (the SttAdapter contract) and router/providers/assemblyai-universal-2.ts (an existing AI Gateway adapter).
2. Create router/providers/${s.slug}.ts exporting an SttAdapter for "${s.modelId}" via AI Gateway (transcribe from "ai", gateway.transcriptionModel).
   costUsd must follow the spec's billing. If the provider does not return durationInSeconds, measure the audio duration yourself from the audio bytes (e.g. parse the FLAC STREAMINFO header: sample rate and total samples) so durationSeconds is never 0.
3. Register it in router/registry.ts under the key "${s.modelId}".
4. Do NOT edit router/catalog.json. Do not add dependencies.
5. Smoke test: run \`node --env-file=../../../.env.local -e "const {adapters}=await import('./router/registry.ts'); const fs=await import('node:fs'); console.log(await adapters['${s.modelId}'].transcribe({audio: fs.readFileSync('bench/clips/1272-128104-0001.flac')}))"\` and fix until it prints a transcript with durationSeconds > 0 and costUsd > 0.
Reply with a 3-line summary of what you wrote.`,
    );
    const sha = commitAndPush(s, `Add ${s.modelId} adapter (written by Factory Droid)`);
    const diff = sh("git", ["diff", "--stat", "origin/main...HEAD"], worktree(s));
    await say(`**Adapter written** · commit \`${sha}\`\n\`\`\`\n${diff}\n\`\`\`\n${tail(out, 800)}`);
    return `adapter at ${sha}`;
  },

  /* 3 ─ Bench: run the new model and every routed model on the same 20 clips, in a Vercel Sandbox. */
  async bench({ s, say }) {
    const incumbents = catalog().filter((c) => c.status === "routed").map((c) => c.id);
    const ids = [s.modelId, ...incumbents];
    await say(`Starting a Vercel Sandbox on \`${s.branch}\`. Benchmarking ${ids.map((i) => `\`${i}\``).join(", ")} on 20 LibriSpeech clips.`);
    const { sandboxId, results } = await inSandbox(
      s.branch,
      [
        { cmd: "node", args: ["bench/bench.ts", ...ids, "--clips", "20", "--json", "bench-out.json"] },
        { cmd: "cat", args: ["bench-out.json"] },
      ],
      (l) => console.log(`[bench] ${l}`),
    );
    if (results[0].exitCode !== 0) throw new Error(`bench failed: ${results[0].stderr.slice(-400)}`);
    const rows = JSON.parse(results[1].stdout) as BenchRow[];
    s.bench = rows;
    saveRun(s);
    const table = rows
      .map((r) => `| \`${r.id}\`${r.id === s.modelId ? " **(new)**" : ""} | ${pct(r.wer)} | ${r.latencyP50Ms} ms | ${usd(r.pricePerMinute)} | ${r.clips}/20 |`)
      .join("\n");
    await say(`**Benchmark** · sandbox \`${sandboxId}\`\n| Model | WER | p50 latency | $/min | Clips |\n|---|---|---|---|---|\n${table}`);
    return `bench done in ${sandboxId}`;
  },

  /* 4 ─ Gate: a fixed, visible rule. */
  async gate({ s, say, announce }) {
    const rows = s.bench!;
    const mine = rows.find((r) => r.id === s.modelId)!;
    const others = rows.filter((r) => r.id !== s.modelId);
    const bestWer = Math.min(...others.map((r) => r.wer));
    const rule = "Route if WER is within 1.5 points of the best routed model, and it is faster or cheaper than at least one routed model.";
    const accurate = mine.wer <= bestWer + 0.015 && mine.clips >= 18;
    const better = others.some((o) => mine.latencyP50Ms < o.latencyP50Ms || mine.pricePerMinute < o.pricePerMinute);
    const pass = accurate && better;
    await say(`**Gate:** ${pass ? "✅ route it" : "⛔ do not route"}\nRule: ${rule}\n- WER ${pct(mine.wer)} vs best ${pct(bestWer)} → ${accurate ? "ok" : "too high"}\n- Faster or cheaper than a routed model → ${better ? "yes" : "no"}`);
    if (!pass) {
      for (const st of ["wiring", "qa", "review"] as const) await team.tasks.cancel(s.tasks[st]!, "gate said do not route").catch(() => {});
      await announce(`⛔ Not routing \`${s.modelId}\`: it did not pass the gate.`);
    }
    return pass ? "pass" : "fail";
  },

  /* 5 ─ Wiring Droid: catalog entry, price, changelog. */
  async wiring({ s, say }) {
    const mine = s.bench!.find((r) => r.id === s.modelId)!;
    await say(`Starting a Factory Droid to wire \`${s.modelId}\` into the catalog.`);
    const today = new Date().toISOString().slice(0, 10);
    const out = await droid(
      s,
      `Wire the new model into the Voxline router catalog.
1. Append to router/catalog.json (keep the JSON valid, 2-space indent) an entry: {"id":"${s.modelId}","vendor":"${s.spec!.vendor}","name":"${s.spec!.name}","access":"ai-gateway","pricePerMinute":${Number(s.spec!.pricePerMinute.toFixed(6))},"languages":${JSON.stringify(s.spec!.languages.slice(0, 6))},"status":"routed","bench":{"wer":${Number(mine.wer.toFixed(4))},"latencyP50Ms":${mine.latencyP50Ms},"clips":${mine.clips},"date":"${today}"},"addedAt":"${today}"}.
2. Add the same bench object to the existing routed entries ONLY if you are given numbers for them: ${JSON.stringify(s.bench!.filter((r) => r.id !== s.modelId).map((r) => ({ id: r.id, wer: Number(r.wer.toFixed(4)), latencyP50Ms: r.latencyP50Ms, clips: r.clips, date: today })))}.
3. Prepend a line to CHANGELOG.md (create it with a "# Changelog" heading if missing): "- ${today}: Added ${s.spec!.vendor} ${s.spec!.name} (\`${s.modelId}\`) at $${s.spec!.pricePerMinute.toFixed(4)}/min. Benchmark WER ${pct(mine.wer)}, p50 ${mine.latencyP50Ms} ms."
4. Run \`node -e "JSON.parse(require('fs').readFileSync('router/catalog.json','utf8'))"\` to check the JSON.
Reply with a 2-line summary.`,
    );
    const sha = commitAndPush(s, `Route ${s.modelId}: catalog, price, changelog (written by Factory Droid)`);
    await say(`**Wired** · commit \`${sha}\`\n${tail(out, 600)}`);
    return `wired at ${sha}`;
  },

  /* 6 ─ QA: a real call through the router + a billing check, in a fresh Sandbox. Fails go back to the adapter Droid. */
  async qa({ s, say }) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      await say(`QA attempt ${attempt}: fresh Vercel Sandbox, contract test on \`${s.branch}\`.`);
      const { sandboxId, results } = await inSandbox(s.branch, [
        { cmd: "node", args: ["router/test/contract.ts", s.modelId, "--json", "qa.json"] },
        { cmd: "cat", args: ["qa.json"] },
      ]);
      const qa = JSON.parse(results[1].stdout || '{"ok":false,"checks":[]}');
      s.qa = qa;
      saveRun(s);
      const lines = qa.checks.map((c: { ok: boolean; name: string; detail: string }) => `${c.ok ? "✅" : "❌"} ${c.name}: ${c.detail}`).join("\n");
      await say(`**QA ${qa.ok ? "passed" : "failed"}** · sandbox \`${sandboxId}\`\n${lines}`);
      if (qa.ok) return `qa passed on attempt ${attempt}`;
      if (attempt === 3) throw new Error("QA failed 3 times");
      await agent(AGENTS.adapter.profile).reply(s.tasks.qa!, `Handing back to the adapter Droid with the failing checks.`);
      const fix = await droid(
        s,
        `The contract test for ${s.modelId} failed. Failing checks:\n${lines}\nRun \`node --env-file=../../../.env.local router/test/contract.ts ${s.modelId}\` yourself, fix the adapter in router/providers/${s.slug}.ts (or the catalog price only if the spec price ${s.spec!.pricePerMinute}/min is clearly wrong), and rerun until it passes. Reply with one line on the root cause.`,
      );
      const sha = commitAndPush(s, `Fix ${s.modelId} after QA (Factory Droid)`);
      await agent(AGENTS.adapter.profile).reply(s.tasks.qa!, `**Fix pushed** · \`${sha}\`\n${tail(fix, 500)}`);
    }
    return "unreachable";
  },

  /* 7 ─ Release: open the PR and hold for a person. */
  async review({ s, say, announce }) {
    const mine = s.bench!.find((r) => r.id === s.modelId)!;
    const body = `Opened by Routable run \`${s.runId}\`.\n\n- Spec: ${s.spec!.billingUnit} → $${s.spec!.pricePerMinute.toFixed(4)}/min\n- Bench: WER ${pct(mine.wer)}, p50 ${mine.latencyP50Ms} ms, ${mine.clips}/20 clips\n- QA: ${s.qa!.checks.filter((c) => c.ok).length}/${s.qa!.checks.length} checks passed\n\nMerge to make \`${s.modelId}\` routable.`;
    let pr: string;
    try {
      pr = sh("gh", ["pr", "create", "--repo", "ben564885/routable", "--head", s.branch, "--base", "main", "--title", `Route ${s.modelId}`, "--body", body], worktree(s));
    } catch {
      pr = sh("gh", ["pr", "view", s.branch, "--repo", "ben564885/routable", "--json", "url", "-q", ".url"], worktree(s));
    }
    s.pr = pr;
    saveRun(s);
    await say(`**Ready for review:** ${pr}\nA person approves in Routable; the worker merges and Vercel redeploys the Models page.`);
    await announce(`🟡 \`${s.modelId}\` passed bench and QA. Waiting for approval: ${pr}`);
    return "__hold__";
  },
};

async function loop(step: Step) {
  const me = agent(AGENTS[step].profile);
  for (;;) {
    let claim: Claim | null = null;
    try {
      // List the ready tasks for this step, then claim one by its id. A claim by id answers at once,
      // so no claim is ever granted after this loop has stopped waiting for it.
      const { tasks: ready } = (await team.tasks.list({ channel: TASKS, label: { step }, state: "ready", limit: 5 } as never)) as unknown as {
        tasks: { message: { id: string } }[];
      };
      if (!ready.length) {
        await new Promise((r) => setTimeout(r, 3000));
        continue;
      }
      claim = (await me.tasks.claim(ready[0].message.id, { lease: 900 } as never).catch(() => null)) as Claim | null;
      if (!claim) continue;
      const s = await loadOrRebuildRun(claim.task.labels.run);
      const say = (text: string) => me.reply(claim!.task.id, text);
      const announce = async (text: string) => { await me.reply(s.rootId, text); };
      console.log(`[${step}] claimed #${claim.task.id} (${s.modelId})`);
      const renew = setInterval(() => claim!.renew(900).catch(() => {}), 240_000);
      try {
        const result = await handlers[step]({ s, say, announce });
        if (result === "__hold__") await claim.block("Waiting for a person to approve the PR", { kind: "approval" });
        else await claim.complete(result.slice(0, 900));
        if (result !== "__hold__") await slack(s, `:white_check_mark: *${AGENTS[step].title}* (${AGENTS[step].kind}): ${result.slice(0, 300)}`, AGENTS[step].profile);
        console.log(`[${step}] done: ${result}`);
      } finally {
        clearInterval(renew);
      }
    } catch (e) {
      console.error(`[${step}]`, e);
      if (claim) {
        await me.reply(claim.task.id, `❌ ${(e as Error).message.slice(0, 900)}`).catch(() => {});
        await claim.fail((e as Error).message.slice(0, 900)).catch(() => {});
      } else await new Promise((r) => setTimeout(r, 5000));
    }
  }
}

/* Approvals: the UI labels the run root approved=yes; the worker merges and completes the review task. */
async function approvals() {
  for (;;) {
    await new Promise((r) => setTimeout(r, 5000));
    try {
      const { threads } = await team.threads({ channel: CHANNEL, label: { kind: "run", approved: "yes" } } as never);
      for (const t of threads as { message: { id: string; labels: Record<string, string> } }[]) {
        if (t.message.labels.merged) continue;
        try {
          const s = await loadOrRebuildRun(t.message.labels.run);
          if (!s.pr) continue;
          if (!s.tasks.review) {
            // An older copy of the state can lack the review task: find it on the Board.
            const find = async (channel: string) => ((await team.tasks.list({ channel, label: { run: s.runId, step: "review" }, state: "all", limit: 5 } as never)) as unknown as { tasks: { message: { id: string } }[] }).tasks[0]?.message.id;
            s.tasks.review = (await find(TASKS)) ?? (await find(CHANNEL));
            if (!s.tasks.review) throw new Error(`no review task for ${s.runId}`);
            saveRun(s);
          }
          const rel = agent(AGENTS.review.profile);
          const rebased = await rebaseOnMain(s);
          await rel.reply(s.tasks.review, `Rebased \`${s.branch}\` on main before the merge: ${rebased}.`);
          try { sh("gh", ["pr", "merge", s.pr, "--squash", "--repo", "ben564885/routable"]); } catch (e) { if (!/already merged|MERGED/i.test(String((e as { stderr?: string }).stderr ?? e))) throw e; }
          await team.tasks.unblock(s.tasks.review).catch(() => {});
          const c = await rel.tasks.claim(s.tasks.review).catch(() => null);
          await c?.complete(`merged ${s.pr}`);
          await team.label(s.rootId, { set: { merged: "yes" } } as never);
          await rel.reply(s.rootId, `🟢 Merged ${s.pr}. \`${s.modelId}\` is routable. Vercel is redeploying the Models page.`);
          console.log(`[approvals] merged ${s.pr}`);
        } catch (e) {
          console.error("[approvals]", t.message.labels.run, (e as Error).message.slice(0, 200));
        }
      }
    } catch (e) {
      console.error("[approvals]", (e as Error).message);
    }
  }
}

/*
 * Commands: what people write in #routable, in Slack (through the Board's Slack mirror) or on the web.
 *   a new message "add <vendor>/<model>"  → starts a run in that message's thread
 *   a reply "approve" in a run's thread   → the release agent merges the PR
 *   a reply "reject" in a run's thread    → the PR is closed and the run stops
 */
type Ev = { type: string; message?: { id: string; re: string | null; text: string; labels?: Record<string, string>; author?: { name?: string; handle?: string } | null } };
const ADD = /^\s*(?:add|route|bench(?:mark)?)\s+`?([a-z0-9][\w.-]*\/[\w.-]+)`?\s*$/i;
const APPROVE = /^\s*(approve|approved|lgtm|ship it|merge it)\b/i;
const START = /^\s*(start|start run|run it|go|add it)\b/i;
const REJECT = /^\s*(reject|rejected|don't merge|do not merge)\b/i;

async function command(m: NonNullable<Ev["message"]>) {
  const who = m.author?.name ?? m.author?.handle ?? "someone";
  const text = m.text.replace(/<@[^>]+>|@\[[^\]]+\]/g, "").trim();
  if (!m.re) {
    const add = text.match(ADD);
    if (!add) return;
    console.log(`[commands] ${who}: add ${add[1]}`);
    const { startRun } = await import("./start.ts");
    await startRun(add[1], "", who, m.id);
    return;
  }
  const start = START.test(text);
  const yes = APPROVE.test(text), no = REJECT.test(text);
  if (!yes && !no && !start) return;
  const root = (await team.thread(m.re)) as unknown as { message: { id: string; labels: Record<string, string> } };
  const l = root.message.labels ?? {};
  if (l.kind === "launch") {
    if (!start) return;
    console.log(`[commands] ${who}: start ${l.model}`);
    const { startRun } = await import("./start.ts");
    await startRun(l.model, "", who, root.message.id);
    return;
  }
  if (start) return;
  if (l.kind !== "run" || l.merged || l.rejected) return;
  const s = await loadOrRebuildRun(l.run);
  const review = s.tasks.review ? ((await team.thread(s.tasks.review)) as unknown as { message: { task?: { state: string } } }).message.task?.state : undefined;
  const rel = agent(AGENTS.review.profile);
  if (review !== "blocked" || !s.pr) {
    await rel.reply(s.rootId, `Not ready for a decision yet. The PR opens when bench, gate and QA pass.`);
    return;
  }
  if (yes) {
    console.log(`[commands] ${who}: approve ${s.runId}`);
    await team.label(s.rootId, { set: { approved: "yes" } } as never);
    await rel.reply(s.rootId, `Approved by ${who}. Rebasing and merging ${s.pr}…`);
  } else {
    console.log(`[commands] ${who}: reject ${s.runId}`);
    try { sh("gh", ["pr", "close", s.pr, "--repo", "ben564885/routable", "--comment", `Rejected by ${who} in #routable.`]); } catch {}
    await team.tasks.cancel(s.tasks.review!, `Rejected by ${who}`).catch(() => {});
    await team.label(s.rootId, { set: { rejected: "yes" } } as never);
    await rel.reply(s.rootId, `Rejected by ${who}. Closed ${s.pr}. \`${s.modelId}\` stays out of the router.`);
  }
}

async function commands() {
  for (;;) {
    try {
      for await (const ev of team.events({ channel: CHANNEL } as never) as AsyncIterable<Ev>) {
        if (ev.type !== "message.posted" || !ev.message) continue;
        await command(ev.message).catch((e) => console.error("[commands]", (e as Error).message));
      }
    } catch (e) {
      console.error("[commands] feed", (e as Error).message);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

console.log(`factory floor up: ${STEPS.join(", ")} + approvals + commands + scout`);
const { scout, requested } = await import("./scout.ts");
await Promise.all([...STEPS.map(loop), approvals(), commands(), scout(), requested()]);
