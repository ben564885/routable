/** The scout's daily schedule, kept on the Board in a channel that does not sync to Slack. */
import { team } from "./lib.ts";

export const CONFIG = "routable-config";
export const DEFAULT_AT = "08:00";
export const TZ = "America/Los_Angeles";

type Msg = { id: string; labels: Record<string, string> };

export async function scheduleMessage(): Promise<Msg> {
  const { threads } = (await team.threads({ channel: CONFIG, label: { kind: "scout-schedule" }, limit: 1 } as never)) as unknown as { threads: { message: Msg }[] };
  if (threads[0]) return threads[0].message;
  const made = (await team.post(CONFIG, { text: "Scout schedule: when the daily launch detector runs.", labels: { kind: "scout-schedule", at: DEFAULT_AT, tz: TZ } } as never)) as unknown as Msg;
  return made;
}

/** "HH:MM" in Pacific time, now. */
export function nowAt(): { hm: string; day: string } {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { hm: `${p.hour}:${p.minute}`, day: `${p.year}-${p.month}-${p.day}` };
}
