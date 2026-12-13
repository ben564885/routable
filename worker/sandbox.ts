import { Sandbox } from "@vercel/sandbox";
import { readFileSync } from "node:fs";
import { OIDC } from "./lib.ts";

const project = JSON.parse(readFileSync(new URL("../app/.vercel/project.json", import.meta.url), "utf8"));

const REPO = "https://github.com/ben564885/routable.git";

/** Run router commands in a fresh Vercel Sandbox on one branch of the repo. Returns stdout of each step. */
export async function inSandbox(
  revision: string,
  steps: { cmd: string; args: string[] }[],
  log: (line: string) => void = () => {},
) {
  const env: Record<string, string> = {
    GROQ_API_KEY: process.env.GROQ_API_KEY ?? "",
    VERCEL_OIDC_TOKEN: OIDC,
    AI_SDK_LOG_WARNINGS: "false",
  };
  const sandbox = await Sandbox.create({
    source: { type: "git", url: REPO, revision, depth: 1 },
    runtime: "node24",
    timeout: 10 * 60_000,
    env,
    token: OIDC,
    teamId: project.orgId,
    projectId: project.projectId,
  } as Parameters<typeof Sandbox.create>[0]);
  const sandboxId = (sandbox as unknown as { name?: string }).name ?? sandbox.sandboxId;
  log(`sandbox ${sandboxId} started on ${revision}`);
  try {
    const cwd = "/vercel/routable"; // the git source is cloned into a folder named after the repo
    const install = await sandbox.runCommand({ cmd: "npm", args: ["install", "--no-audit", "--no-fund", "--omit=dev"], cwd });
    if (install.exitCode !== 0) throw new Error(`npm install failed: ${(await install.stderr()).slice(-400)}`);
    const results: { exitCode: number; stdout: string; stderr: string }[] = [];
    for (const s of steps) {
      const r = await sandbox.runCommand({ cmd: s.cmd, args: s.args, cwd });
      const out = { exitCode: r.exitCode, stdout: await r.stdout(), stderr: await r.stderr() };
      results.push(out);
      log(`${s.cmd} ${s.args.join(" ")} → exit ${out.exitCode}`);
    }
    return { sandboxId, results };
  } finally {
    await sandbox.stop().catch(() => {});
  }
}
