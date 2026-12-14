import { gateway } from "@ai-sdk/gateway";
import { transcribe } from "ai";
import type { SttAdapter, TranscribeInput, TranscribeResult } from "../types.ts";

/**
 * AssemblyAI STT-3.7, reached through Vercel AI Gateway.
 * Billing: per audio second ($0.00005834 / s = $0.0035004 / min).
 */
const PRICE_PER_SECOND = 0.00005834;

/** Duration from the FLAC STREAMINFO block (sample rate + total samples), or 0 if not FLAC. */
function flacDurationSeconds(a: Uint8Array): number {
  if (a.length < 26 || a[0] !== 0x66 || a[1] !== 0x4c || a[2] !== 0x61 || a[3] !== 0x43) return 0;
  // STREAMINFO data starts at byte 8; sample rate is 20 bits at offset 10, total samples 36 bits at offset 13.
  const sampleRate = (a[18] << 12) | (a[19] << 4) | (a[20] >> 4);
  const total = (a[21] & 0x0f) * 2 ** 32 + ((a[22] << 24) >>> 0) + (a[23] << 16) + (a[24] << 8) + a[25];
  return sampleRate > 0 ? total / sampleRate : 0;
}

export const assemblyaiStt37: SttAdapter = {
  id: "assemblyai/stt-3.7",
  async transcribe({ audio }: TranscribeInput): Promise<TranscribeResult> {
    const t0 = performance.now();
    const r = await transcribe({ model: gateway.transcriptionModel("assemblyai/stt-3.7"), audio });
    const latencyMs = Math.round(performance.now() - t0);
    const durationSeconds = r.durationInSeconds || flacDurationSeconds(audio);
    return {
      text: r.text.trim(),
      durationSeconds,
      costUsd: durationSeconds * PRICE_PER_SECOND,
      latencyMs,
    };
  },
};
