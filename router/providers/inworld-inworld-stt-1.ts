import { gateway } from "@ai-sdk/gateway";
import { transcribe } from "ai";
import type { SttAdapter, TranscribeInput, TranscribeResult } from "../types.ts";

/**
 * Inworld STT-1, reached through Vercel AI Gateway.
 * Billing: per audio second ($0.0000416666/sec * 60 = $0.0025/min).
 */
const PRICE_PER_SECOND = 0.0000416666;

/** Duration from a FLAC STREAMINFO block (sample rate + total samples), or 0 if not FLAC. */
function flacDurationSeconds(a: Uint8Array): number {
  if (a.length < 26 || a[0] !== 0x66 || a[1] !== 0x4c || a[2] !== 0x61 || a[3] !== 0x43) return 0;
  // STREAMINFO data starts at byte 8; sample rate is 20 bits at offset 10 of it.
  const o = 8 + 10;
  const sampleRate = (a[o] << 12) | (a[o + 1] << 4) | (a[o + 2] >> 4);
  const total = (a[o + 3] & 0x0f) * 2 ** 32 + ((a[o + 4] << 24) >>> 0) + (a[o + 5] << 16) + (a[o + 6] << 8) + a[o + 7];
  return sampleRate > 0 ? total / sampleRate : 0;
}

export const inworldInworldStt1: SttAdapter = {
  id: "inworld/inworld-stt-1",
  async transcribe({ audio }: TranscribeInput): Promise<TranscribeResult> {
    const t0 = performance.now();
    const r = await transcribe({ model: gateway.transcriptionModel("inworld/inworld-stt-1"), audio });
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
