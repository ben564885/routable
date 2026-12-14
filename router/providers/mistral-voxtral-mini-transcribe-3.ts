import { gateway } from "@ai-sdk/gateway";
import { transcribe } from "ai";
import type { SttAdapter, TranscribeInput, TranscribeResult } from "../types.ts";

/**
 * Mistral Voxtral Mini Transcribe 3, reached through Vercel AI Gateway.
 * Billing: exact audio duration, $0.00005834 per second.
 */
const PRICE_PER_SECOND = 0.00005834;

/** Duration from the FLAC STREAMINFO block (sample rate and total samples), or 0 if not FLAC. */
function flacDurationSeconds(a: Uint8Array): number {
  if (a.length < 26 || String.fromCharCode(a[0], a[1], a[2], a[3]) !== "fLaC") return 0;
  // Header(4) + block header(4) puts STREAMINFO at 8; sample rate is 20 bits at offset 18.
  const sampleRate = (a[18] << 12) | (a[19] << 4) | (a[20] >> 4);
  const totalSamples = (a[21] & 0x0f) * 2 ** 32 + (a[22] * 2 ** 24 + a[23] * 2 ** 16 + a[24] * 2 ** 8 + a[25]);
  return sampleRate > 0 ? totalSamples / sampleRate : 0;
}

export const mistralVoxtralMiniTranscribe3: SttAdapter = {
  id: "mistral/voxtral-mini-transcribe-3",
  async transcribe({ audio }: TranscribeInput): Promise<TranscribeResult> {
    const t0 = performance.now();
    const r = await transcribe({ model: gateway.transcriptionModel("mistral/voxtral-mini-transcribe-3"), audio });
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
