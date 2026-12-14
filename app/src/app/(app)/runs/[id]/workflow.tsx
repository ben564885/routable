"use client";

import { useState } from "react";
import { Check, ChevronDown, Circle, ExternalLink, Loader2, Sparkles, X } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { KIND, LABEL } from "../../../board-view";
import { VendorLogo } from "../../../vendor-logo";

type Msg = { id: string; text: string; createdAt: string; by: { handle?: string; name?: string; profile?: string | null } };
type Thread = { step: string; state: string; result: string | null; thread: { message: Msg; replies: Msg[] } | null };
type Item = { label: string; value?: React.ReactNode; mono?: boolean; ok?: boolean | null };

const AGENT: Record<string, string> = { spec: "planner", adapter: "adapter-droid", bench: "bench", gate: "gate", wiring: "wiring-droid", qa: "qa", review: "release" };
const TITLE: Record<string, string> = { spec: "Read the listing, write the spec", adapter: "Write the provider adapter", bench: "Benchmark against the router", gate: "Decide: route or not", wiring: "Wire catalog, pricing and changelog", qa: "Test call and billing check", review: "Open the PR, wait for approval" };

const Chip = ({ children, mono = true }: { children: React.ReactNode; mono?: boolean }) => (
  <span className={`inline-flex max-w-full items-center gap-1.5 truncate border border-[#e3e3e3] bg-[#f7f7f7] px-2 py-0.5 text-[12px] text-[#303030] ${mono ? "font-mono" : ""}`}>{children}</span>
);

const all = (t: Thread) => (t.thread?.replies ?? []).map((m) => m.text).join("\n");
const strip = (s: string) => s.replace(/\*\*|`/g, "").trim();

/** Turn each agent's posts into short facts. The raw posts stay one click away. */
function items(t: Thread): Item[] {
  const x = all(t);
  const out: Item[] = [];
  const sha = (t.result ?? x).match(/\b([0-9a-f]{7})\b/)?.[1];
  const files = [...x.matchAll(/^\s*(router\/\S+|CHANGELOG\.md)\s*\|\s*(\d+)/gm)].map((m) => `${m[1]} +${m[2]}`);
  switch (t.step) {
    case "spec": {
      if (/Found/.test(x)) out.push({ label: "Found on Vercel AI Gateway", ok: true });
      const price = x.match(/\$[\d.]+\/min/)?.[0] ?? t.result?.match(/\$[\d.]+\/min/)?.[0];
      if (price) out.push({ label: "Price", value: <Chip>{price}</Chip> });
      const unit = x.match(/Billing:\s*([a-z ]+?)\s*→/i)?.[1];
      if (unit) out.push({ label: "Billed per", value: <Chip>{unit}</Chip> });
      const dur = x.match(/Returns audio duration:\s*(\w+)/i)?.[1];
      if (dur) out.push({ label: "Returns audio duration", value: <Chip>{dur}</Chip> });
      const notes = (x.split("**Spec**")[1] ?? "").split("\n").filter((l) => l.startsWith("- ")).length - 3;
      if (notes > 0) out.push({ label: `${notes} notes for the adapter author` });
      break;
    }
    case "adapter":
    case "wiring": {
      if (/Factory Droid/.test(x)) out.push({ label: "Factory Droid in its own git worktree", value: <Chip>{x.match(/branch `([^`]+)`/)?.[1] ?? "droid exec"}</Chip> });
      if (sha) out.push({ label: "Commit", value: <Chip>{sha}</Chip> });
      files.slice(0, 3).forEach((f) => out.push({ label: "Changed", value: <Chip>{f}</Chip> }));
      if (t.step === "wiring" && /catalog\.json/.test(x)) out.push({ label: "Added to", value: <Chip>router/catalog.json</Chip> });
      if (/Fix pushed/.test(x)) out.push({ label: "Fixed the failing QA checks", ok: true });
      break;
    }
    case "bench": {
      const sandbox = x.match(/sandbox `([^`]+)`/)?.[1];
      if (sandbox) out.push({ label: "Vercel Sandbox", value: <Chip>{sandbox}</Chip> });
      const rows = x.split("\n").filter((l) => /^\|\s*`/.test(l)).map((l) => l.split("|").map((c) => c.trim()));
      rows.forEach((r) => {
        const id = strip(r[1]).replace("(new)", "").trim(), isNew = r[1].includes("(new)");
        out.push({ label: "", value: (
          <span className={`flex flex-wrap items-center gap-1.5 ${isNew ? "" : "opacity-70"}`}>
            <Chip mono={false}><VendorLogo model={id} size={14} />{id}{isNew && <b className="text-[#29845a]">new</b>}</Chip>
            <Chip>WER {r[2]}</Chip><Chip>{r[3]}</Chip><Chip>{r[4]}/min</Chip>
          </span>) });
      });
      if (rows.length) out.unshift({ label: `${rows.length} models on the same 20 LibriSpeech clips` });
      break;
    }
    case "gate": {
      const pass = t.result === "pass";
      out.push({ label: pass ? "Route it" : "Do not route", ok: pass });
      x.split("\n").filter((l) => l.startsWith("- ")).forEach((l) => out.push({ label: strip(l.slice(2)).replace(/→.*$/, "").trim(), value: <Chip>{strip(l.split("→")[1] ?? "")}</Chip> }));
      break;
    }
    case "qa": {
      const sandbox = x.match(/sandbox `([^`]+)`/g)?.at(-1)?.match(/`([^`]+)`/)?.[1];
      if (sandbox) out.push({ label: "Fresh Vercel Sandbox", value: <Chip>{sandbox}</Chip> });
      [...x.matchAll(/(✅|❌)\s*([^:\n]+):?\s*([^\n✅❌]*)/g)].slice(-7).forEach((m) => out.push({ label: m[2].trim(), value: m[3].trim() ? <Chip>{m[3].trim().slice(0, 48)}</Chip> : undefined, ok: m[1] === "✅" }));
      break;
    }
    case "review": {
      const pr = x.match(/https:\/\/github\.com\/\S+\/pull\/(\d+)/);
      if (pr) out.push({ label: "Pull request", value: <a href={pr[0]} target="_blank" className="inline-flex items-center gap-1 border border-[#e3e3e3] bg-[#f7f7f7] px-2 py-0.5 font-mono text-[12px] text-[#303030] hover:bg-white">#{pr[1]}<ExternalLink className="size-3" /></a> });
      if (t.state === "blocked") out.push({ label: "Waiting for a person to approve", ok: null });
      if (/Rebased/.test(x)) out.push({ label: "Rebased on main", ok: true });
      if (/merged/.test(t.result ?? "")) out.push({ label: "Merged · Vercel redeployed the Models page", ok: true });
      break;
    }
  }
  return out;
}

/** One short line with what the step found, shown on the closed card. */
function summary(t: Thread): string | null {
  const x = all(t);
  const sha = (t.result ?? "").match(/\b([0-9a-f]{7})\b/)?.[1];
  const files = [...x.matchAll(/^\s*(router\/\S+|CHANGELOG\.md)\s*\|/gm)].length;
  switch (t.step) {
    case "spec": {
      const price = (t.result ?? x).match(/\$[\d.]+\/min/)?.[0];
      const unit = (t.result ?? "").split(",")[1]?.trim() || x.match(/Billing:\s*([a-z ]+?)\s*→/i)?.[1];
      return price ? `${price}${unit ? ` · billed per ${unit}` : ""}` : null;
    }
    case "adapter": case "wiring": return sha ? `commit ${sha}${files ? ` · ${files} file${files > 1 ? "s" : ""}` : ""}` : null;
    case "bench": {
      const row = x.split("\n").find((l) => l.includes("(new)"))?.split("|").map((c) => c.trim());
      const best = Math.min(...x.split("\n").filter((l) => /^\|\s*`/.test(l) && !l.includes("(new)")).map((l) => parseFloat(l.split("|")[2])).filter((n) => !isNaN(n)));
      return row ? `WER ${row[2]} · ${row[3]}${isFinite(best) ? ` · best routed ${best.toFixed(2)}%` : ""}` : null;
    }
    case "gate": return t.result === "pass" ? "Route it" : t.result ? "Not routed" : null;
    case "qa": {
      const ok = (x.match(/✅/g) ?? []).length, bad = (x.match(/❌/g) ?? []).length;
      const last = x.split("QA passed").length > 1 ? "passed" : bad ? "failed" : "";
      return ok || bad ? `${Math.min(ok, 7)}/7 checks ${last || "passed"}` : null;
    }
    case "review": {
      const pr = x.match(/\/pull\/(\d+)/)?.[1];
      if (/merged/.test(t.result ?? "")) return `PR #${pr} · merged`;
      return pr ? `PR #${pr} · waiting for you` : null;
    }
  }
  return null;
}

function duration(t: Thread): string | null {
  const r = t.thread?.replies ?? [];
  if (r.length < 2) return null;
  const s = (new Date(r.at(-1)!.createdAt).getTime() - new Date(r[0].createdAt).getTime()) / 1000;
  return s < 60 ? `${s.toFixed(1)}s` : `${Math.floor(s / 60)}m ${Math.round(s % 60)}s`;
}

function StateIcon({ state }: { state: string }) {
  if (state === "completed") return <span className="grid size-[18px] place-items-center rounded-full bg-[#29845a] text-white"><Check className="size-3" strokeWidth={3} /></span>;
  if (state === "claimed") return <Loader2 className="size-[18px] animate-spin text-[#005bd3]" />;
  if (state === "blocked") return <span className="grid size-[18px] place-items-center rounded-full bg-[#ffb800] text-[#5e4200]"><span className="size-1.5 rounded-full bg-[#5e4200]" /></span>;
  if (state === "failed") return <span className="grid size-[18px] place-items-center rounded-full bg-[#e51c00] text-white"><X className="size-3" strokeWidth={3} /></span>;
  if (state === "canceled") return <Circle className="size-[18px] text-[#b5b5b5]" strokeDasharray="3 3" />;
  return <Circle className="size-[18px] text-[#d4d4d4]" />;
}

function Step({ t, last }: { t: Thread; last: boolean }) {
  const list = items(t);
  // By default only the active step is open; a click overrides that for this card.
  const active = t.state === "claimed" || t.state === "blocked" || t.state === "failed";
  const [manual, setManual] = useState<boolean | null>(null);
  const open = manual ?? active;
  const setOpen = (v: boolean) => setManual(v);
  const sum = t.state === "completed" || t.state === "blocked" ? summary(t) : null;
  const [log, setLog] = useState(false);
  const d = duration(t);
  return (
    <li className="relative pl-12">
      {!last && <span className="absolute bottom-[-14px] left-[17px] top-10 border-l border-dashed border-[#d4d4d4]" />}
      <img src={`/avatars/${AGENT[t.step]}.png`} alt="" className="absolute left-0 top-1 size-9 border border-[#ebebeb]" />
      <div className="overflow-hidden border border-[#e3e3e3] bg-white">
        <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 bg-[#fafafa] px-4 py-2.5 text-left">
          <StateIcon state={t.state} />
          <span className="text-[14px] font-[600] text-[#303030]">{TITLE[t.step]}</span>
          {sum ? (
            <span className="hidden min-w-0 items-center gap-1.5 truncate text-[12px] font-[500] text-[#616161] sm:flex"><Sparkles className="size-3.5 shrink-0" strokeWidth={2.2} /><span className="truncate">{sum}</span></span>
          ) : (
            <span className="hidden text-[12px] text-[#8a8a8a] sm:inline">{AGENT[t.step]} · {KIND[t.step]}</span>
          )}
          <span className="ml-auto text-[12px] tabular-nums text-[#8a8a8a]">{d ?? (t.state === "claimed" ? "working…" : "")}</span>
          <ChevronDown className={`size-4 text-[#8a8a8a] transition ${open ? "rotate-180" : ""}`} />
        </button>
        {open && (
          <div className="border-t border-[#ebebeb] px-4 py-3">
            {list.length === 0 ? (
              <p className="text-[13px] text-[#8a8a8a]">{t.state === "waiting" || t.state === "ready" ? `Waits for ${LABEL[t.step] === "Spec" ? "the launch" : "the step before it"}.` : "Working…"}</p>
            ) : (
              <ul className="ml-1 space-y-2 border-l border-[#e3e3e3]">
                {list.map((it, i) => (
                  <li key={i} className="relative flex flex-wrap items-center gap-2 pl-5 text-[13px] text-[#616161] before:absolute before:left-0 before:top-1/2 before:w-3 before:border-t before:border-[#e3e3e3]">
                    {it.ok === true && <Check className="size-3.5 text-[#29845a]" strokeWidth={3} />}
                    {it.ok === false && <X className="size-3.5 text-[#e51c00]" strokeWidth={3} />}
                    {it.label && <span>{it.label}{it.value ? ":" : ""}</span>}
                    {it.value}
                  </li>
                ))}
              </ul>
            )}
            {(t.thread?.replies.length ?? 0) > 0 && (
              <button onClick={() => setLog(!log)} className="mt-3 text-[12px] text-[#8a8a8a] hover:text-[#303030]">{log ? "Hide" : "Show"} agent log ({t.thread!.replies.length})</button>
            )}
            {log && (
              <div className="mt-2 space-y-2">
                {t.thread!.replies.map((m) => (
                  <div key={m.id} className="post bg-[#f7f7f7] px-3 py-2 text-[12px] leading-5 text-[#303030]"><ReactMarkdown remarkPlugins={[remarkGfm]}>{m.text}</ReactMarkdown></div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

/** The run as a workflow: one card per agent, its facts as chips, its raw log one click away. */
export function Workflow({ threads, model }: { threads: Thread[]; model: string }) {
  return (
    <div data-tour="workflow" className="p-card p-4">
      <div className="mb-4 flex items-center gap-2.5">
        <VendorLogo model={model} size={22} />
        <span className="text-[14px] font-[650]">Workflow</span>
        <span className="text-[12px] text-[#8a8a8a]">7 agents · each claims its own Vercel Board task</span>
      </div>
      <ol className="space-y-3.5">
        {threads.map((t, i) => <Step key={t.step} t={t} last={i === threads.length - 1} />)}
      </ol>
    </div>
  );
}
