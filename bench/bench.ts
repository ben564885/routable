/**
 * Voxline benchmark: run each model on the same public clips (LibriSpeech test-clean sample)
 * and report WER, p50 latency and the effective price per minute.
 *
 *   node bench/bench.ts groq/whisper-large-v3-turbo elevenlabs/scribe-v2 [--clips 20] [--json out.json]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { adapters } from "../router/registry.ts";
import { wordErrors } from "../router/wer.ts";

const dir = new URL("./clips/", import.meta.url).pathname;
const refs: { file: string; text: string }[] = JSON.parse(readFileSync(join(dir, "references.json"), "utf8"));

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args.splice(i, 2)[1] : undefined;
};
const n = Number(flag("clips") ?? 20);
const out = flag("json");
const models = args;

export type BenchRow = {
  id: string;
  wer: number;
  latencyP50Ms: number;
  pricePerMinute: number;
  clips: number;
  failures: { file: string; error: string }[];
};

async function benchOne(id: string): Promise<BenchRow> {
  const adapter = adapters[id];
  if (!adapter) throw new Error(`no adapter registered for ${id}`);
  let errors = 0, words = 0, cost = 0, seconds = 0;
  const latencies: number[] = [];
  const failures: BenchRow["failures"] = [];
  const clips = refs.slice(0, n);
  const queue = [...clips];
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let c = queue.shift(); c; c = queue.shift()) {
        try {
          const r = await adapter.transcribe({ audio: readFileSync(join(dir, c.file)), language: "en" });
          const w = wordErrors(c.text, r.text);
          errors += w.errors; words += w.words;
          cost += r.costUsd; seconds += r.durationSeconds;
          latencies.push(r.latencyMs);
        } catch (e) {
          failures.push({ file: c.file, error: (e as Error).message.slice(0, 200) });
        }
      }
    }),
  );
  latencies.sort((a, b) => a - b);
  return {
    id,
    wer: words ? errors / words : 1,
    latencyP50Ms: latencies[Math.floor(latencies.length / 2)] ?? 0,
    pricePerMinute: seconds ? (cost / seconds) * 60 : 0,
    clips: clips.length - failures.length,
    failures,
  };
}

const rows: BenchRow[] = [];
for (const id of models) {
  const row = await benchOne(id);
  rows.push(row);
  console.log(
    `${id.padEnd(34)} WER ${(row.wer * 100).toFixed(2).padStart(6)}%  p50 ${String(row.latencyP50Ms).padStart(5)} ms  $${row.pricePerMinute.toFixed(5)}/min  ${row.clips}/${n} clips` +
      (row.failures.length ? `  (${row.failures.length} failed: ${row.failures[0].error})` : ""),
  );
}
if (out) writeFileSync(out, JSON.stringify(rows, null, 2));
