/**
 * Contract test: is a model safe to route?
 *   node router/test/contract.ts <model-id> [--json out.json]
 *
 * Checks that a real call through the router works and that we bill it at the catalog price.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { adapters } from "../registry.ts";
import { wordErrors } from "../wer.ts";
import type { CatalogEntry } from "../types.ts";

const args = process.argv.slice(2);
const jsonAt = args.indexOf("--json");
const out = jsonAt >= 0 ? args.splice(jsonAt, 2)[1] : undefined;
const id = args[0];

const catalog: CatalogEntry[] = JSON.parse(readFileSync(new URL("../catalog.json", import.meta.url), "utf8"));
const clipsDir = new URL("../../bench/clips/", import.meta.url).pathname;
const refs: { file: string; text: string }[] = JSON.parse(readFileSync(clipsDir + "references.json", "utf8"));
const clip = refs[1];

type Check = { name: string; ok: boolean; detail: string };
const checks: Check[] = [];
const check = (name: string, ok: boolean, detail: string) => checks.push({ name, ok, detail });

const entry = catalog.find((c) => c.id === id);
check("listed in catalog.json", !!entry, entry ? `${entry.vendor} ${entry.name}, ${entry.status}` : "missing");
const adapter = adapters[id];
check("adapter registered in router", !!adapter, adapter ? "router/registry.ts" : "missing");

if (entry && adapter) {
  try {
    const r = await adapter.transcribe({ audio: readFileSync(clipsDir + clip.file), language: "en" });
    const w = wordErrors(clip.text, r.text);
    check("test call returns a transcript", r.text.length > 0, `"${r.text.slice(0, 80)}"`);
    check("transcript is accurate (WER < 15%)", w.errors / w.words < 0.15, `${w.errors}/${w.words} word errors`);
    check("audio duration is measured", r.durationSeconds > 0, `${r.durationSeconds.toFixed(2)} s`);
    const billedPerMin = r.durationSeconds > 0 ? (r.costUsd / r.durationSeconds) * 60 : 0;
    const drift = entry.pricePerMinute ? Math.abs(billedPerMin - entry.pricePerMinute) / entry.pricePerMinute : 1;
    check(
      "billed at the catalog price (±10%)",
      r.costUsd > 0 && drift <= 0.1,
      `billed $${billedPerMin.toFixed(5)}/min vs catalog $${entry.pricePerMinute.toFixed(5)}/min`,
    );
    check("latency under 5 s", r.latencyMs < 5000, `${r.latencyMs} ms`);
  } catch (e) {
    check("test call returns a transcript", false, (e as Error).message.slice(0, 200));
  }
}

for (const c of checks) console.log(`${c.ok ? "PASS" : "FAIL"}  ${c.name}: ${c.detail}`);
const ok = checks.every((c) => c.ok);
if (out) writeFileSync(out, JSON.stringify({ id, ok, checks }, null, 2));
process.exit(ok ? 0 : 1);
