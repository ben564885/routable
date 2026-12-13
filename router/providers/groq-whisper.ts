import type { SttAdapter, TranscribeInput, TranscribeResult } from "../types.ts";

/**
 * Groq Whisper, vendor-direct over Groq's OpenAI-compatible REST API.
 * Billing: per audio second.
 */
const PRICE_PER_HOUR: Record<string, number> = {
  "whisper-large-v3-turbo": 0.04,
  "whisper-large-v3": 0.111,
};

export function groqWhisper(model: keyof typeof PRICE_PER_HOUR): SttAdapter {
  return {
    id: `groq/${model}`,
    async transcribe({ audio, language }: TranscribeInput): Promise<TranscribeResult> {
      const key = process.env.GROQ_API_KEY;
      if (!key) throw new Error("GROQ_API_KEY is not set");
      const form = new FormData();
      form.append("file", new Blob([audio]), "audio.flac");
      form.append("model", model);
      form.append("response_format", "verbose_json");
      if (language) form.append("language", language);

      const t0 = performance.now();
      const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}` },
        body: form,
      });
      const latencyMs = Math.round(performance.now() - t0);
      if (!res.ok) throw new Error(`groq ${res.status}: ${(await res.text()).slice(0, 200)}`);
      const body = (await res.json()) as { text: string; duration: number };

      return {
        text: body.text.trim(),
        durationSeconds: body.duration,
        costUsd: (body.duration / 3600) * PRICE_PER_HOUR[model],
        latencyMs,
      };
    },
  };
}
