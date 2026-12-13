/** Voxline router: the contract every speech-to-text provider adapter implements. */

export type TranscribeInput = {
  /** Raw audio bytes (flac, wav, mp3). */
  audio: Uint8Array;
  /** BCP-47 language hint, e.g. "en". */
  language?: string;
};

export type TranscribeResult = {
  text: string;
  /** Audio length in seconds, as the provider measured it (or our own measurement). */
  durationSeconds: number;
  /** What this request cost us, in USD. Must match the catalog price. */
  costUsd: number;
  /** Wall time of the provider call, in ms. */
  latencyMs: number;
};

export interface SttAdapter {
  /** Catalog id, e.g. "groq/whisper-large-v3-turbo". */
  id: string;
  transcribe(input: TranscribeInput): Promise<TranscribeResult>;
}

export type CatalogEntry = {
  id: string;
  vendor: string;
  name: string;
  /** How Voxline reaches the model. */
  access: "vendor-direct" | "ai-gateway";
  /** Price we pay, normalized to USD per audio minute. */
  pricePerMinute: number;
  languages: string[];
  status: "routed" | "pinned-only" | "retired";
  /** Results from the last benchmark run, if any. */
  bench?: { wer: number; latencyP50Ms: number; clips: number; date: string };
  addedAt: string;
};
