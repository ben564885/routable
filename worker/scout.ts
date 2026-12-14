/**
 * Scout: watches AI Gateway for speech-to-text launches that Voxline does not route and has not run.
 * Each new one becomes a "Launch detected" post in Board #routable (and so in Slack #routable).
 * A person starts the run by replying `start` in that thread, or with Start run on the web.
 */
import { readFileSync } from "node:fs";
import { CHANNEL, agent, team } from "./lib.ts";
import { nowAt, scheduleMessage } from "./schedule.ts";

const WINDOW_DAYS = 60;
const SKIP = /live|realtime|streaming/i; // the bench sends whole files; streaming models need another harness

type GatewayModel = { id: string; name: string; type: string; released?: number; created?: number; pricing?: Record<string, string> };

function pricePerMinute(p: Record<string, string> = {}): string {
  if (p.transcription_duration_cost_per_second) return `$${(Number(p.transcription_duration_cost_per_second) * 60).toFixed(4)}/min`;
  if (p.audio_input_token_cost) return `per token ($${p.audio_input_token_cost}/audio token)`;
  return "price not listed";
}

async function known(kind: string): Promise<Set<string>> {
  const { threads } = (await team.threads({ channel: CHANNEL, label: { kind }, limit: 20 } as never)) as unknown as { threads: { message: { labels: Record<string, string> } }[] };
  return new Set(threads.map((t) => t.message.labels.model));
}

export async function scoutOnce(): Promise<number> {
  const models = ((await (await fetch("https://ai-gateway.vercel.sh/v1/models")).json()) as { data: GatewayModel[] }).data;
  const routed = new Set((JSON.parse(readFileSync(new URL("../router/catalog.json", import.meta.url), "utf8")) as { id: string }[]).map((c) => c.id));
  const [runs, launches] = await Promise.all([known("run"), known("launch")]);
  const since = Date.now() / 1000 - WINDOW_DAYS * 86400;
  const fresh = models
    .filter((m) => m.type === "transcription" && !SKIP.test(m.id) && (m.released ?? m.created ?? 0) >= since)
    .filter((m) => !routed.has(m.id) && !runs.has(m.id) && !launches.has(m.id))
    .sort((a, b) => (a.released ?? 0) - (b.released ?? 0));
  const scout = agent("scout");
  for (const m of fresh) {
    const day = new Date((m.released ?? m.created ?? 0) * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
    await scout.post(CHANNEL, {
      text: `🛰️ **Launch detected: \`${m.id}\`** (${m.name})\nReleased ${day} on Vercel AI Gateway · ${pricePerMinute(m.pricing)} · not routed yet.\nReply \`start\` to benchmark it against the router, or press Start run on https://routable.vercel.app/inbox`,
      labels: { kind: "launch", model: m.id, released: String(m.released ?? m.created ?? 0) },
    } as never);
    console.log(`[scout] launch detected: ${m.id}`);
  }
  return fresh.length;
}

/** Check once on start, then every day at the time set on the Board (Pacific time). The web app changes that time. */
export async function scout() {
  try { await scoutOnce(); } catch (e) { console.error("[scout]", (e as Error).message); }
  let lastDay = "";
  for (;;) {
    await new Promise((r) => setTimeout(r, 30_000));
    try {
      const at = (await scheduleMessage()).labels.at ?? "08:00";
      const { hm, day } = nowAt();
      if (hm >= at && day !== lastDay && hm < `${String(Number(at.slice(0, 2)) + 1).padStart(2, "0")}${at.slice(2)}`) {
        lastDay = day;
        console.log(`[scout] daily run at ${at} PT: ${await scoutOnce()} new launch(es)`);
      }
    } catch (e) { console.error("[scout]", (e as Error).message); }
  }
}

/** Launches started from the web: the web labels them requested=yes, and this starts the run in the launch's own thread. */
export async function requested() {
  for (;;) {
    await new Promise((r) => setTimeout(r, 5000));
    try {
      const { threads } = (await team.threads({ channel: CHANNEL, label: { kind: "launch" }, limit: 20 } as never)) as unknown as { threads: { message: { id: string; labels: Record<string, string> } }[] };
      for (const { message: m } of threads.filter((t) => t.message.labels.requested === "yes")) {
        console.log(`[scout] start requested on the web: ${m.labels.model}`);
        const { startRun } = await import("./start.ts");
        await startRun(m.labels.model, "", "Start run on the web", m.id);
      }
    } catch (e) { console.error("[scout] requested", (e as Error).message); }
  }
}
