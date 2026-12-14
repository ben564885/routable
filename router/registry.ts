import type { SttAdapter } from "./types.ts";
import { groqWhisper } from "./providers/groq-whisper.ts";
import { mistralVoxtralMiniTranscribe3 } from "./providers/mistral-voxtral-mini-transcribe-3.ts";
import { mistralVoxtralSmallTranscribe3 } from "./providers/mistral-voxtral-small-transcribe-3.ts";
import { assemblyaiUniversal2 } from "./providers/assemblyai-universal-2.ts";
import { assemblyaiStt37 } from "./providers/assemblyai-stt-3-7.ts";
import { elevenlabsScribeV2 } from "./providers/elevenlabs-scribe-v2.ts";
import { googleGemini35Transcribe } from "./providers/google-gemini-3-5-transcribe.ts";

/**
 * Every adapter the router can call, by catalog id.
 * A new provider is routable only when it is here AND in catalog.json.
 */
export const adapters: Record<string, SttAdapter> = {
  "groq/whisper-large-v3-turbo": groqWhisper("whisper-large-v3-turbo"),
  "assemblyai/universal-2": assemblyaiUniversal2,
  "assemblyai/stt-3.7": assemblyaiStt37,
  "mistral/voxtral-mini-transcribe-3": mistralVoxtralMiniTranscribe3,
  "mistral/voxtral-small-transcribe-3": mistralVoxtralSmallTranscribe3,
  "elevenlabs/scribe-v2": elevenlabsScribeV2,
  "google/gemini-3.5-transcribe": googleGemini35Transcribe,
};
