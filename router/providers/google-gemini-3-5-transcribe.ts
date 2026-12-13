import { gateway } from "@ai-sdk/gateway";
import { transcribe } from "ai";
import type { SttAdapter, TranscribeInput, TranscribeResult } from "../types.ts";

/**
 * Google Gemini 3.5 Transcribe, reached through Vercel AI Gateway.
 * Billing is per token: 32 audio tokens/sec * $0.000002 plus ~200 output tokens/min * $0.000012
 * = $0.00624 per audio minute. The API returns no duration, so we measure it from the bytes.
 */
const AUDIO_TOKENS_PER_SEC = 32;
const INPUT_PRICE_PER_TOKEN = 0.000002;
const OUTPUT_PRICE_PER_TOKEN = 0.000012;
const OUTPUT_TOKENS_PER_MIN = 200;

export type ReasoningEffort = "low" | "medium" | "high";

/** Audio length from the FLAC STREAMINFO block (sample rate + total samples), or WAV header. */
export function measureDurationSeconds(a: Uint8Array): number {
  const v = new DataView(a.buffer, a.byteOffset, a.byteLength);
  const tag = (o: number) => String.fromCharCode(...a.subarray(o, o + 4));
  if (a.length >= 42 && tag(0) === "fLaC") {
    // STREAMINFO data starts at byte 8; sample rate is 20 bits at offset 18, total samples 36 bits at 21.
    const sampleRate = (a[18] << 12) | (a[19] << 4) | (a[20] >> 4);
    const total = (a[21] & 0x0f) * 2 ** 32 + v.getUint32(22);
    if (sampleRate > 0 && total > 0) return total / sampleRate;
  }
  if (a.length >= 44 && tag(0) === "RIFF") {
    let o = 12;
    let byteRate = 0;
    while (o + 8 <= a.length) {
      const size = v.getUint32(o + 4, true);
      if (tag(o) === "fmt ") byteRate = v.getUint32(o + 16, true);
      else if (tag(o) === "data" && byteRate) return Math.min(size, a.length - o - 8) / byteRate;
      o += 8 + size + (size % 2);
    }
  }
  return 0;
}

export const googleGemini35Transcribe: SttAdapter = {
  id: "google/gemini-3.5-transcribe",
  async transcribe({ audio, language, reasoningEffort }: TranscribeInput & { reasoningEffort?: ReasoningEffort }): Promise<TranscribeResult> {
    const t0 = performance.now();
    const r = await transcribe({
      model: gateway.transcriptionModel("google/gemini-3.5-transcribe"),
      audio,
      providerOptions: {
        google: {
          ...(language ? { language } : {}),
          ...(reasoningEffort ? { reasoningEffort } : {}),
        },
      },
    });
    const latencyMs = Math.round(performance.now() - t0);
    const durationSeconds = r.durationInSeconds ?? measureDurationSeconds(audio);
    const minutes = durationSeconds / 60;
    const costUsd =
      durationSeconds * AUDIO_TOKENS_PER_SEC * INPUT_PRICE_PER_TOKEN +
      minutes * OUTPUT_TOKENS_PER_MIN * OUTPUT_PRICE_PER_TOKEN;
    return { text: r.text.trim(), durationSeconds, costUsd, latencyMs };
  },
};
