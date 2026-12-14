import { gateway } from "@ai-sdk/gateway";
import { transcribe } from "ai";
import type { SttAdapter, TranscribeInput, TranscribeResult } from "../types.ts";

/**
 * Mistral Voxtral Small Transcribe 3, reached through Vercel AI Gateway.
 * Billing: per audio second ($0.00006667/sec = $0.0040002/min).
 */
const PRICE_PER_SECOND = 0.00006667;

/** Duration from a FLAC STREAMINFO block (sample rate + total samples), or 0 if not FLAC. */
function flacDurationSeconds(b: Uint8Array): number {
  if (b.length < 42 || b[0] !== 0x66 || b[1] !== 0x4c || b[2] !== 0x61 || b[3] !== 0x43) return 0;
  // STREAMINFO data starts at byte 8; sample rate is 20 bits at offset 18, total samples 36 bits at offset 21.
  const sampleRate = (b[18] << 12) | (b[19] << 4) | (b[20] >> 4);
  const total = (b[21] & 0x0f) * 2 ** 32 + ((b[22] << 24) >>> 0) + (b[23] << 16) + (b[24] << 8) + b[25];
  return sampleRate > 0 ? total / sampleRate : 0;
}

export const mistralVoxtralSmallTranscribe3: SttAdapter = {
  id: "mistral/voxtral-small-transcribe-3",
  async transcribe({ audio, language }: TranscribeInput): Promise<TranscribeResult> {
    const t0 = performance.now();
    const r = await transcribe({
      model: gateway.transcriptionModel("mistral/voxtral-small-transcribe-3"),
      audio,
      providerOptions: language ? { mistral: { language } } : undefined,
    });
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
