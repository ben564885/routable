import { gateway } from "@ai-sdk/gateway";
import { transcribe } from "ai";
import type { SttAdapter, TranscribeInput, TranscribeResult } from "../types.ts";

/**
 * Microsoft MAI-Transcribe-2.5, reached through Vercel AI Gateway.
 * Billing: per audio second ($0.00002778 / s, i.e. $0.0016668 / min).
 */
const PRICE_PER_SECOND = 0.00002778;

/** Reads total duration from a FLAC STREAMINFO block (sample rate and total samples). */
export function flacDurationSeconds(audio: Uint8Array): number {
  const magic = String.fromCharCode(...audio.subarray(0, 4));
  if (magic !== "fLaC") throw new Error("not a FLAC stream: cannot measure duration");
  const dv = new DataView(audio.buffer, audio.byteOffset, audio.byteLength);
  const sampleRate = (audio[18] << 12) | (audio[19] << 4) | (audio[20] >> 4);
  const totalSamples = (audio[21] & 0x0f) * 2 ** 32 + dv.getUint32(22);
  if (sampleRate === 0 || totalSamples === 0) throw new Error("FLAC STREAMINFO has no sample rate or length");
  return totalSamples / sampleRate;
}

export const microsoftMaiTranscribe25: SttAdapter = {
  id: "microsoft/mai-transcribe-2.5",
  async transcribe({ audio }: TranscribeInput): Promise<TranscribeResult> {
    const t0 = performance.now();
    const r = await transcribe({ model: gateway.transcriptionModel("microsoft/mai-transcribe-2.5"), audio });
    const latencyMs = Math.round(performance.now() - t0);
    const durationSeconds = r.durationInSeconds && r.durationInSeconds > 0 ? r.durationInSeconds : flacDurationSeconds(audio);
    return {
      text: r.text.trim(),
      durationSeconds,
      costUsd: durationSeconds * PRICE_PER_SECOND,
      latencyMs,
    };
  },
};
