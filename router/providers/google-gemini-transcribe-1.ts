import { gateway } from "@ai-sdk/gateway";
import { transcribe } from "ai";
import type { SttAdapter, TranscribeInput, TranscribeResult } from "../types.ts";

/**
 * Google Gemini Transcribe 1, reached through Vercel AI Gateway.
 * Billing: per token. 1,920 audio tokens/min x $0.00000125 + 200 text tokens/min x $0.0000075
 * = $0.0039/min. The API returns no duration, so we measure it from the audio bytes.
 */
const PRICE_PER_MINUTE = 0.0039;

/** Duration from a FLAC STREAMINFO block or a PCM WAV header; 0 if unknown. */
function measureDurationSeconds(a: Uint8Array): number {
  const v = new DataView(a.buffer, a.byteOffset, a.byteLength);
  const tag = (o: number) => String.fromCharCode(...a.subarray(o, o + 4));
  if (a.length >= 42 && tag(0) === "fLaC") {
    // STREAMINFO data starts at byte 8: sample rate (20 bits) at +10, total samples (36 bits) at +13.
    const rate = (a[18] << 12) | (a[19] << 4) | (a[20] >> 4);
    const total = (a[21] & 0x0f) * 2 ** 32 + v.getUint32(22);
    return rate > 0 ? total / rate : 0;
  }
  if (a.length >= 44 && tag(0) === "RIFF" && tag(8) === "WAVE") {
    let o = 12;
    let byteRate = 0;
    while (o + 8 <= a.length) {
      const size = v.getUint32(o + 4, true);
      if (tag(o) === "fmt ") byteRate = v.getUint32(o + 16, true);
      else if (tag(o) === "data") return byteRate > 0 ? Math.min(size, a.length - o - 8) / byteRate : 0;
      o += 8 + size + (size & 1);
    }
  }
  return 0;
}

export const googleGeminiTranscribe1: SttAdapter = {
  id: "google/gemini-transcribe-1",
  async transcribe({ audio }: TranscribeInput): Promise<TranscribeResult> {
    const t0 = performance.now();
    const r = await transcribe({ model: gateway.transcriptionModel("google/gemini-transcribe-1"), audio });
    const latencyMs = Math.round(performance.now() - t0);
    const durationSeconds = r.durationInSeconds ?? measureDurationSeconds(audio);
    return {
      text: r.text.trim(),
      durationSeconds,
      costUsd: (durationSeconds / 60) * PRICE_PER_MINUTE,
      latencyMs,
    };
  },
};
