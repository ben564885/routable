import { gateway } from "@ai-sdk/gateway";
import { transcribe } from "ai";
import type { SttAdapter, TranscribeInput, TranscribeResult } from "../types.ts";

/**
 * ElevenLabs Scribe v2, reached through Vercel AI Gateway.
 * Billing: per audio second ($0.000061112/sec * 60 = $0.00366672/min).
 * Diarization, word timestamps and audio-event tags (e.g. "(laughter)") come back
 * inside the gateway's normalized transcript; we only use the plain text.
 */
const PRICE_PER_SECOND = 0.000061112;

/** Audio length from a FLAC STREAMINFO block (sample rate + total samples), or a PCM WAV header. */
function measureDurationSeconds(audio: Uint8Array): number {
  const view = new DataView(audio.buffer, audio.byteOffset, audio.byteLength);
  const tag = (o: number) => String.fromCharCode(...audio.subarray(o, o + 4));

  if (audio.length >= 26 && tag(0) === "fLaC") {
    // STREAMINFO is the first metadata block: 4-byte block header, then the body.
    const sampleRate = (audio[18] << 12) | (audio[19] << 4) | (audio[20] >> 4);
    const totalSamples = (audio[21] & 0x0f) * 2 ** 32 + view.getUint32(22);
    if (sampleRate > 0 && totalSamples > 0) return totalSamples / sampleRate;
  }

  if (audio.length >= 44 && tag(0) === "RIFF" && tag(8) === "WAVE") {
    let byteRate = 0;
    for (let o = 12; o + 8 <= audio.length; ) {
      const size = view.getUint32(o + 4, true);
      if (tag(o) === "fmt ") byteRate = view.getUint32(o + 16, true);
      else if (tag(o) === "data" && byteRate > 0) {
        return Math.min(size, audio.length - o - 8) / byteRate;
      }
      o += 8 + size + (size % 2);
    }
  }

  return 0;
}

export const elevenlabsScribeV2: SttAdapter = {
  id: "elevenlabs/scribe-v2",
  async transcribe({ audio }: TranscribeInput): Promise<TranscribeResult> {
    const t0 = performance.now();
    const r = await transcribe({ model: gateway.transcriptionModel("elevenlabs/scribe-v2"), audio });
    const latencyMs = Math.round(performance.now() - t0);
    const durationSeconds = r.durationInSeconds || measureDurationSeconds(audio);
    if (!(durationSeconds > 0)) {
      throw new Error("elevenlabs/scribe-v2: could not determine audio duration, refusing to report zero cost");
    }
    return {
      text: r.text.trim(),
      durationSeconds,
      costUsd: durationSeconds * PRICE_PER_SECOND,
      latencyMs,
    };
  },
};
