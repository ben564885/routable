/**
 * Seed the Voxline demo Slack with a normal day at a fictional voice-AI startup.
 * Every person and number here is made up. Run: node --env-file=.env.local slack/seed.ts
 */
const TOKEN = process.env.SLACK_BOT_TOKEN!;

const P = (path: string) => `https://randomuser.me/api/portraits/${path}.jpg`;
const PEOPLE = {
  priya: { username: "Priya Raman", icon_url: P("women/44") },
  marcus: { username: "Marcus Webb", icon_url: P("men/32") },
  dana: { username: "Dana Okafor", icon_url: P("women/68") },
  kenji: { username: "Kenji Sato", icon_url: P("men/75") },
  sofia: { username: "Sofia Marin", icon_url: P("women/90") },
  leo: { username: "Leo Brandt", icon_url: P("men/85") },
  ava: { username: "Ava Lindqvist", icon_url: P("women/26") },
} as const;
type Who = keyof typeof PEOPLE;

/** A message, with optional thread replies and reactions. */
type M = [Who, string, ([Who, string][] | null)?, string[]?];

const CHANNELS: Record<string, { purpose: string; msgs: M[] }> = {
  "all-voxline": {
    purpose: "Company-wide news",
    msgs: [
      ["priya", "Morning all :wave: Board update is Thursday. Please add this week's wins to the doc by Wed EOD.", [["sofia", "Adding Lumen Health and the Northwind expansion."], ["kenji", "Infra: 99.98% uptime on the transcribe path this month."]], ["eyes"]],
      ["sofia", "Win: Lumen Health signed the annual plan. 40k minutes/month to start, mostly English + Spanish.", [["priya", "Huge. Leo, thanks for carrying that one."], ["leo", "They picked us because we could promise model failover in the contract. Routing is the product, again."]], ["tada", "rocket", "fire"]],
      ["kenji", "Heads up: staging DB maintenance tonight 9 to 9:30pm PT. Prod is not affected.", null, ["white_check_mark"]],
      ["priya", "Welcome Ava to the team! She joins support from Monday and owns the enterprise queue.", [["ava", "Thank you all! Very happy to be here :blush:"], ["dana", "Welcome Ava! Ping me for anything about billing."]], ["wave", "heart"]],
      ["marcus", "Q4 eng priorities are pinned in #eng. Short version: faster model onboarding, failover by default, and better latency dashboards.", null, ["+1"]],
      ["sofia", "Reminder: the Voxline user meetup is on the 18th. We have 42 RSVPs so far.", [["leo", "Bringing two people from Lumen."]], ["calendar"]],
    ],
  },
  eng: {
    purpose: "Engineering chatter",
    msgs: [
      ["dana", "PR for the retry budget on the router is up. Small one, I would like a review before lunch.", [["marcus", "Looks good. One nit on the backoff cap, approved."], ["dana", "Merged, thanks."]], ["eyes", "white_check_mark"]],
      ["marcus", "Can we stop copy-pasting provider adapters? We have 9 of them and 3 different ways to compute duration.", [["dana", "Agreed. Half of the price bugs last quarter were 'adapter returned 0 seconds, billed $0'."], ["kenji", "+1. One contract test for every adapter would catch most of it."]], ["100"]],
      ["kenji", "p95 on the transcribe path is 1.9s today, mostly AssemblyAI cold calls. Nothing on fire.", null, ["chart_with_upwards_trend"]],
      ["marcus", "Every new model touches catalog.json, the adapter, the bench sheet, the changelog and the models page. That is a day of someone's week, every week.", [["priya", "This is the thing I want gone by end of quarter."]], ["point_up"]],
      ["dana", "Bench clips are in the repo now: 20 LibriSpeech test-clean files with references. Same clips for every model from now on.", null, ["raised_hands"]],
      ["kenji", "Moved the bench runs into Vercel Sandbox. No more 'works on my laptop' numbers.", [["marcus", "Nice. How long does a full bench take?"], ["kenji", "About 40 seconds for 3 models x 20 clips."]], ["rocket"]],
      ["dana", "Deploy freeze Friday after 2pm, as usual.", null, ["ok_hand"]],
      ["marcus", "Q4 priorities: 1) onboard new models in hours, not days 2) failover by default 3) latency dashboard per customer.", null, ["pushpin"]],
    ],
  },
  models: {
    purpose: "New speech models: requests, benchmarks, routing",
    msgs: [
      ["leo", "Two prospects asked about Scribe v2 this week. Are we routing it?", [["dana", "Not yet. The last one (Universal-2) took us 4 days end to end: adapter, bench, pricing, QA, PR, models page."], ["marcus", "That is the backlog in one sentence. We get about 5 of these a week and route maybe 2."]], ["eyes"]],
      ["sofia", "Every week we are late, competitors put \"now supports X\" in their changelog first.", null, ["sweat_smile"]],
      ["ava", "Customer requests this week: Gemini transcription (x2), Scribe v2 (x3), Fish Audio (x1).", [["dana", "Adding all three to the queue."]], ["memo"]],
      ["priya", "Let's try the Routable flow on the next one. If it holds up, it's how we do every model.", [["marcus", "Agreed. Agents do the work, a person approves the PR."]], ["+1", "rocket"]],
      ["dana", "Model queue: elevenlabs/scribe-v2, google/gemini-3.5-transcribe, fish-audio/transcribe-2-pro, assemblyai/stt-3.7. Post `add <model>` in #routable to start one.", null, ["pushpin"]],
      ["leo", "Lumen asked if we can promise Spanish WER under 6%. Which of our routed models gets there?", [["dana", "Universal-2 on our bench. I will run the Spanish set this week to be sure."]], null],
    ],
  },
  support: {
    purpose: "Customer issues",
    msgs: [
      ["ava", "Ticket from Northwind Calls: \"Why was a 4-second clip billed as 10 seconds?\" Looks like the old Groq minimum.", [["dana", "Fixed in the adapter last week, billing is per second now. I will send them the credit."], ["ava", "Sent. They are happy :pray:"]], ["white_check_mark"]],
      ["ava", "Two customers asking for Gemini transcription. Adding to the request list in #models.", null, ["eyes"]],
      ["ava", "Lumen Health reports 2 failed requests at 10:14 PT. Both on AssemblyAI.", [["kenji", "AssemblyAI had a 4-minute blip. Failover sent the retries to Groq, so no lost audio."], ["ava", "Perfect, closing the ticket."]], ["rotating_light"]],
      ["ava", "Weekly: 31 tickets, median first reply 14 min, 0 escalations.", null, ["tada"]],
    ],
  },
  launches: {
    purpose: "Changelog and launch posts",
    msgs: [
      ["sofia", "Changelog draft for this week: Groq Whisper turbo pricing update, retry budget, new latency dashboard. Anything else?", [["marcus", "If Scribe v2 is routed by Friday, put it first."], ["sofia", "Will do."]], ["memo"]],
      ["sofia", "Blog post on failover is live. Thanks Kenji for the graphs.", null, ["tada", "chart_with_upwards_trend"]],
      ["leo", "Sales deck updated with the new models page link.", null, ["+1"]],
    ],
  },
  random: {
    purpose: "Non-work banter",
    msgs: [
      ["kenji", "Someone left 3 oat milks in the office fridge with no names. Claim them or they become infra property.", [["ava", "infra property is a slippery slope :eyes:"], ["dana", "they're mine, sorry!!"]], ["joy"]],
      ["leo", "Team lunch Friday? Thinking the dumpling place.", [["priya", "Yes!"], ["sofia", "In."], ["kenji", "In, if the deploy is green."]], ["dumpling", "+1"]],
      ["sofia", "Photo from the offsite is in the shared drive. We look very serious.", null, ["camera"]],
    ],
  },
  routable: {
    purpose: "Routable: post `add <vendor>/<model>` to start a run. Agents benchmark, wire and test it, then you reply `approve` or `reject` on the PR. Mirrored with Vercel Board.",
    msgs: [],
  },
};

async function api(method: string, body: Record<string, unknown>) {
  const r = await fetch(`https://slack.com/api/${method}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(body),
  });
  const d = (await r.json()) as { ok: boolean; error?: string } & Record<string, unknown>;
  if (!d.ok && d.error !== "name_taken" && d.error !== "already_in_channel") throw new Error(`${method}: ${d.error}`);
  return d;
}

async function channelId(name: string): Promise<string> {
  const list = (await api("conversations.list", { limit: 200, types: "public_channel" })) as unknown as { channels: { id: string; name: string }[] };
  const found = list.channels.find((c) => c.name === name);
  if (found) return found.id;
  const made = (await api("conversations.create", { name })) as unknown as { channel: { id: string } };
  return made.channel.id;
}

export async function say(channel: string, who: Who | "routable", text: string, thread_ts?: string) {
  const id = await channelId(channel);
  await api("conversations.join", { channel: id }).catch(() => {});
  const as = who === "routable" ? { username: "Routable", icon_url: "https://routable.vercel.app/avatars/routable.png" } : PEOPLE[who];
  return (await api("chat.postMessage", { channel: id, text, thread_ts, unfurl_links: false, ...as })) as unknown as { ts: string };
}

/** Start a channel fresh: rename the old one, archive it (it can be restored), and make a new one with the same name. */
async function fresh(name: string): Promise<string> {
  const old = await channelId(name);
  await api("conversations.rename", { channel: old, name: `${name}-old-${Date.now() % 10000}` });
  await api("conversations.archive", { channel: old }).catch(() => {});
  const made = (await api("conversations.create", { name })) as unknown as { channel: { id: string } };
  return made.channel.id;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const [name, c] of Object.entries(CHANNELS)) {
    const reset = process.argv.includes("--reset") && !["routable", "all-voxline"].includes(name);
    const id = reset ? await fresh(name) : await channelId(name);
    await api("conversations.join", { channel: id }).catch(() => {});
    await api("conversations.setPurpose", { channel: id, purpose: c.purpose }).catch(() => {});
    if (reset) await api("conversations.invite", { channel: id, users: process.env.SLACK_DEMO_USER ?? "" }).catch(() => {});
    if (process.argv.includes("--reset") && !reset) continue;
    for (const [who, text, replies, reactions] of c.msgs) {
      const root = await say(name, who, text);
      for (const r of reactions ?? []) await api("reactions.add", { channel: id, timestamp: root.ts, name: r }).catch(() => {});
      for (const [w, t] of replies ?? []) await say(name, w, t, root.ts);
      await new Promise((r) => setTimeout(r, 300));
    }
    console.log(`#${name}: ${c.msgs.length} messages`);
  }
}
