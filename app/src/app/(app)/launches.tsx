"use client";

import { useEffect, useState } from "react";
import { Loader2, Play, Radar } from "lucide-react";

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
  if (!launches?.length) return null;
  return (
    <div className="p-card mb-4 overflow-hidden">
      <div className="flex items-center gap-2.5 px-4 pb-2 pt-3">
        <span className="grid size-7 place-items-center bg-[#36fba1] text-[#0a0a0a]"><Radar className="size-4" strokeWidth={2.2} /></span>
        <div>
          <div className="text-[13px] font-[650]">Launches detected · {launches.length}</div>
          <div className="text-[12px] text-[#616161]">The scout agent checks AI Gateway for new speech models. Start one here, or reply <span className="font-mono text-[11px]">start</span> in Slack.</div>
        </div>
      </div>
      <ul>
        {launches.map((l) => (
          <li key={l.id} className="flex items-center gap-3 border-t border-[#ebebeb] px-4 py-2">
            <span className="font-mono text-[12px] font-[550] text-[#303030]">{l.model}</span>
            <span className="text-[12px] text-[#8a8a8a]">Released {day(l.released)}</span>
            <span className="text-[12px] text-[#616161]">{price(l.text)}</span>
            <button onClick={() => start(l.id)} disabled={!!busy[l.id]} className="p-btn p-btn-primary ml-auto">
              {busy[l.id] === "starting" ? <Loader2 className="size-3.5 animate-spin" /> : <Play className="size-3.5" />}
              {busy[l.id] === "started" ? "Started" : "Start run"}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
