"use client";

import { VendorLogo } from "../vendor-logo";

import { useEffect, useState } from "react";
import { Check, Clock, Loader2, Play, Radar } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@ui-sdk/react/select";

const TIMES = ["05:00", "06:00", "07:00", "08:00", "09:00", "10:00", "12:00", "17:00"];
const label12 = (hm: string) => { const h = Number(hm.slice(0, 2)); return `${h % 12 || 12}:${hm.slice(3)} ${h < 12 ? "AM" : "PM"}`; };

/** "Daily launch detector runs at 8:00 AM": the time is a UI SDK Select, saved on the Board, read by the worker. */
function Schedule() {
  const [at, setAt] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  useEffect(() => { fetch("/api/scout").then((r) => r.json()).then((d) => setAt(d.at ?? "08:00")).catch(() => setAt("08:00")); }, []);
  async function change(v: string) {
    setAt(v);
    setSaved(false);
    const r = await fetch("/api/scout", { method: "POST", body: JSON.stringify({ at: v }) }).then((x) => x.json()).catch(() => ({ ok: false }));
    if (r.ok) { setSaved(true); setTimeout(() => setSaved(false), 2000); }
  }
  if (!at) return null;
  return (
    <div className="ml-auto flex items-center gap-1.5 text-[12px] text-[#616161]">
      <Clock className="size-3.5" strokeWidth={2.2} />
      <span>Daily launch detector runs at</span>
      <Select value={at} onValueChange={(v) => v && change(v as string)}>
        <SelectTrigger aria-label="Daily run time" className="flex h-6 cursor-pointer items-center gap-1 rounded-md px-1.5 text-[12px] font-[650] text-[#303030] underline decoration-[#b5b5b5] decoration-dotted underline-offset-4 outline-none hover:bg-[rgba(0,0,0,0.05)] data-[open]:bg-[rgba(0,0,0,0.06)]">
          <SelectValue>{label12(at)}</SelectValue>
        </SelectTrigger>
        <SelectContent className="p-card z-40 min-w-[140px] p-1 shadow-[0_0_0_1px_rgba(0,0,0,0.07),0_8px_24px_-6px_rgba(26,26,26,0.25)] outline-none">
          {(TIMES.includes(at) ? TIMES : [...TIMES, at].sort()).map((t) => (
            <SelectItem key={t} value={t} className="flex h-8 cursor-pointer items-center justify-between gap-3 rounded-md px-2 text-[13px] outline-none data-[highlighted]:bg-[#f1f1f1] data-[selected]:font-[650]">
              {label12(t)}{t === at && <Check className="size-3.5" />}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <span className="text-[#8a8a8a]">PT</span>
      {saved && <span className="text-[#29845a]">Saved</span>}
    </div>
  );
}

type Launch = { id: string; model: string; released: number; text: string };

const day = (s: number) => new Date(s * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const price = (text: string) => text.match(/\$[\d.]+\/min|per token/)?.[0] ?? "";

/** Launches the scout agent found on AI Gateway. Start run replies `start` in the launch's Board thread, as Slack does. */
export function Launches() {
  const [launches, setLaunches] = useState<Launch[] | null>(null);
  const [busy, setBusy] = useState<Record<string, "starting" | "started">>({});
  useEffect(() => {
    let live = true;
    const load = () => fetch("/api/launches").then((r) => r.json()).then((d) => live && setLaunches(d.launches ?? [])).catch(() => {});
    load();
    const t = setInterval(load, 6000);
    return () => { live = false; clearInterval(t); };
  }, []);
  async function start(id: string) {
    setBusy((b) => ({ ...b, [id]: "starting" }));
    const r = await fetch(`/api/launches/${encodeURIComponent(id)}/start`, { method: "POST" }).then((x) => x.json()).catch(() => ({ ok: false }));
    setBusy((b) => ({ ...b, [id]: r.ok ? "started" : (undefined as never) }));
  }
  if (!launches) return null;
  return (
    <div data-tour="launches" className="p-card mb-4 overflow-hidden">
      <div className="flex items-center gap-2.5 px-4 pb-2 pt-3">
        <span className="grid size-7 place-items-center bg-[#36fba1] text-[#0a0a0a]"><Radar className="size-4" strokeWidth={2.2} /></span>
        <div>
          <div className="text-[13px] font-[650]">Launches detected{launches.length ? ` · ${launches.length}` : ""}</div>
          <div className="text-[12px] text-[#616161]">The scout agent checks AI Gateway for new speech models. Start one here, or reply <span className="font-mono text-[11px]">start</span> in Slack.</div>
        </div>
        <Schedule />
      </div>
      {launches.length === 0 && <div className="border-t border-[#ebebeb] px-4 py-3 text-[12px] text-[#616161]">No new launches. Every speech model on AI Gateway from the last 60 days is routed, running or checked.</div>}
      <ul>
        {launches.map((l, i) => (
          <li key={l.id} className="flex items-center gap-3 border-t border-[#ebebeb] px-4 py-2">
            <VendorLogo model={l.model} /><span className="font-mono text-[12px] font-[550] text-[#303030]">{l.model}</span>
            <span className="text-[12px] text-[#8a8a8a]">Released {day(l.released)}</span>
            <span className="text-[12px] text-[#616161]">{price(l.text)}</span>
            <button data-tour={i === 0 ? "first-start" : undefined} onClick={() => start(l.id)} disabled={!!busy[l.id]} className="p-btn p-btn-primary ml-auto">
              {busy[l.id] === "starting" ? <Loader2 className="size-3.5 animate-spin" /> : <Play className="size-3.5" />}
              {busy[l.id] === "started" ? "Started" : "Start run"}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
