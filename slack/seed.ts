/**
 * Seed the Voxline demo Slack with a normal day at a fictional voice-AI startup.
 * Every person and number here is made up. Run: node --env-file=.env.local slack/seed.ts
 */
const TOKEN = process.env.SLACK_BOT_TOKEN!;

const PEOPLE = {
  priya: { username: "Priya Raman (CEO)", icon_emoji: ":woman_technologist:" },
  marcus: { username: "Marcus Webb (CTO)", icon_emoji: ":man_technologist:" },
  dana: { username: "Dana Okafor (Platform)", icon_emoji: ":wrench:" },
  kenji: { username: "Kenji Sato (Infra)", icon_emoji: ":gear:" },
  sofia: { username: "Sofia Marin (Growth)", icon_emoji: ":chart_with_upwards_trend:" },
  leo: { username: "Leo Brandt (Solutions)", icon_emoji: ":handshake:" },
  ava: { username: "Ava Lindqvist (Support)", icon_emoji: ":headphones:" },
} as const;
type Who = keyof typeof PEOPLE;

const CHANNELS: Record<string, { purpose: string; msgs: [Who, string][] }> = {
  "all-voxline": {
    purpose: "Company-wide news",
    msgs: [
      ["priya", "Morning all :wave: Quick reminder: board update is Thursday. Please drop wins from this week in the doc by Wed EOD."],
      ["sofia", "Win: Lumen Health signed the annual plan. 40k minutes/month to start, mostly English + Spanish."],
      ["priya", ":tada: huge. Leo, thanks for carrying that one."],
      ["leo", "They mainly picked us because we could promise model failover in the contract. Routing is the product, again."],
      ["kenji", "Heads up: staging DB maintenance tonight 9–9:30pm PT. Prod not affected."],
    ],
  },
  eng: {
    purpose: "Engineering chatter",
    msgs: [
      ["dana", "PR for the retry budget on the router is up. Small one, would love a review before lunch."],
      ["marcus", "Looking. Also: can we stop copy-pasting provider adapters? We have 9 of them and 3 different ways to compute duration."],
      ["dana", "Agreed. Half of the price bugs last quarter were 'adapter returned 0 seconds, billed $0'."],
      ["kenji", "p95 on the transcribe path is 1.9s today, mostly AssemblyAI cold calls. Nothing on fire."],
      ["marcus", "Reminder that every new model touches catalog.json, the adapter, the bench sheet, the changelog and the models page. That's a day of someone's week, every week."],
    ],
  },
  models: {
    purpose: "New speech models: requests, benchmarks, routing",
    msgs: [
      ["leo", "Two prospects asked about Scribe v2 this week. Are we routing it?"],
      ["dana", "Not yet. Last one (Universal-2) took us 4 days end to end: adapter, bench, pricing, QA, PR, models page."],
      ["marcus", "That's the backlog in one sentence. We get ~5 of these a week and route maybe 2."],
      ["sofia", "Every week we're late, competitors put \"now supports X\" in their changelog first."],
      ["priya", "Let's try the Routable flow on the next one. If it holds up, it's how we do every model."],
    ],
  },
  support: {
    purpose: "Customer issues",
    msgs: [
      ["ava", "Ticket from Northwind Calls: \"Why was a 4-second clip billed as 10 seconds?\" Looks like the old Groq minimum."],
      ["dana", "Fixed in the adapter last week, billing is per second now. I'll send them the credit."],
      ["ava", "Thanks! Also two customers asking for Gemini transcription. Adding to the request list in #models."],
    ],
  },
  launches: {
    purpose: "Changelog and launch posts",
    msgs: [
      ["sofia", "Changelog draft for this week: Groq Whisper turbo pricing update, retry budget, new latency dashboard. Anything else?"],
      ["marcus", "If Scribe v2 gets routed by Friday, lead with that."],
    ],
  },
  random: {
    purpose: "Non-work banter",
    msgs: [
      ["kenji", "Someone left 3 oat milks in the office fridge with no names. Claim them or they become infra property."],
      ["ava", ":eyes: infra property is a slippery slope"],
      ["leo", "Team lunch Friday? Thinking the dumpling place."],
    ],
  },
  routable: {
    purpose: "Routable: agents take a new speech model from announcement to routed. Live board: https://routable.vercel.app",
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
  const as = who === "routable" ? { username: "Routable", icon_emoji: ":satellite_antenna:" } : PEOPLE[who];
  return (await api("chat.postMessage", { channel: id, text, thread_ts, unfurl_links: false, ...as })) as unknown as { ts: string };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const [name, c] of Object.entries(CHANNELS)) {
    const id = await channelId(name);
    await api("conversations.join", { channel: id }).catch(() => {});
    await api("conversations.setPurpose", { channel: id, purpose: c.purpose }).catch(() => {});
    for (const [who, text] of c.msgs) {
      await say(name, who, text);
      await new Promise((r) => setTimeout(r, 400));
    }
    console.log(`#${name}: ${c.msgs.length} messages`);
  }
}
