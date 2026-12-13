import { gateway } from "@ai-sdk/gateway";
import { transcribe } from "ai";
import type { SttAdapter, TranscribeInput, TranscribeResult } from "../types.ts";

/**
 * Fish Audio Transcribe 2 Pro, reached through Vercel AI Gateway.
 * Billing: per audio second; the catalog lists it at $0.00/min.
 */
const PRICE_PER_MINUTE = 0;

/** Duration in seconds from a FLAC STREAMINFO header (sample rate and total samples). */
export function flacDurationSeconds(audio: Uint8Array): number {
  const magic = String.fromCharCode(...audio.subarray(0, 4));
  if (magic !== "fLaC" || audio.length < 26) return 0;
  const bytes = audio.subarray(18, 26);
  let v = 0n;
  for (const b of bytes) v = (v << 8n) | BigInt(b);
  const sampleRate = Number((v >> 44n) & 0xfffffn);
  const totalSamples = Number(v & ((1n << 36n) - 1n));
  if (sampleRate === 0) return 0;
  return totalSamples / sampleRate;
}

function isEmptyTranscript(err: unknown): boolean {
  return err instanceof Error && err.name === "AI_NoTranscriptGeneratedError";
}

export const fishAudioTranscribe2Pro: SttAdapter = {
  id: "fish-audio/transcribe-2-pro",
  async transcribe({ audio }: TranscribeInput): Promise<TranscribeResult> {
    const t0 = performance.now();
    let text = "";
    let providerDuration = 0;
    try {
      const r = await transcribe({ model: gateway.transcriptionModel("fish-audio/transcribe-2-pro"), audio });
      text = r.text.trim();
      providerDuration = r.durationInSeconds ?? 0;
    } catch (err) {
      if (!isEmptyTranscript(err)) throw err;
    }
    const latencyMs = Math.round(performance.now() - t0);
    const durationSeconds = providerDuration > 0 ? providerDuration : flacDurationSeconds(audio);
    if (!(durationSeconds > 0)) throw new Error("fish-audio/transcribe-2-pro: could not determine audio duration");
    return {
      text,
      durationSeconds,
      costUsd: (durationSeconds / 60) * PRICE_PER_MINUTE,
      latencyMs,
    };
  },
};
