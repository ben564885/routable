import { gateway } from "@ai-sdk/gateway";
import { transcribe } from "ai";
import type { SttAdapter, TranscribeInput, TranscribeResult } from "../types.ts";

/**
 * AssemblyAI Universal-2, reached through Vercel AI Gateway.
 * Billing: per audio second ($0.15 / hour), as AI Gateway lists it.
 */
const PRICE_PER_SECOND = 0.00004167;

export const assemblyaiUniversal2: SttAdapter = {
  id: "assemblyai/universal-2",
  async transcribe({ audio }: TranscribeInput): Promise<TranscribeResult> {
    const t0 = performance.now();
    const r = await transcribe({ model: gateway.transcriptionModel("assemblyai/universal-2"), audio });
    const latencyMs = Math.round(performance.now() - t0);
    const durationSeconds = r.durationInSeconds ?? 0;
    return {
      text: r.text.trim(),
      durationSeconds,
      costUsd: durationSeconds * PRICE_PER_SECOND,
      latencyMs,
    };
  },
};
