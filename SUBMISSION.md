# Sleigh the Backlog submission: Routable

**Project name:** Routable
**Roster:** Ben Nisevich
**Deployment:** https://routable.vercel.app (no login)
**Repo:** https://github.com/ben564885/routable
**Challenges:** Best use of Vercel Board (video [BOARD_TS]); Best use of Factory Primitives (video [FACTORY_TS])

## What we built today, and who it helps

Voice-AI routers (Voxline in our demo, a fictional company) must add each new speech-to-text model by hand: an adapter, a benchmark, the price, a catalog entry, QA, a PR, and the models page. About 5 new models come out each week. Each takes about a day of an engineer's time, so most are never routed.

Routable is a software factory for that backlog. A new model goes in. Seven agents on Vercel Board hand it from one to the next: spec → adapter → benchmark → gate → wiring → QA → review. A routed model comes out, with evidence for each step. One person reads the evidence and clicks **Approve & merge**. Vercel then redeploys the Models page with the new model and its measured price, WER and latency.

## What Factory did and what Vercel did

- **Factory:** Droids (`droid exec`, headless, one git worktree per run) write the provider adapter and its smoke test. They wire the catalog entry, the price and the changelog. When QA fails, the failing checks go back to the adapter Droid, which fixes the code.
- **Vercel Board:** the factory floor. Each run is a root post with 7 tasks, and each task `needs` the task before it. Each agent claims only its own step as its own profile, posts its evidence in the task thread, and completes the task. The review task is held as `blocked/approval` until a person approves. The website reads the same threads.
- **Vercel Sandbox:** runs the benchmark (20 LibriSpeech clips: the new model against every routed model) and the QA contract test on the PR branch. Nothing runs on the laptop.
- **AI Gateway:** the planner model, the Droids' model, and the speech models under test.
- **Vercel hosting:** the board, the run timelines, the approve button and the Models page. The Models page redeploys on merge.

## How we checked the result

- **Benchmark:** word error rate (WER) on 20 LibriSpeech test-clean clips (CC BY 4.0), plus p50 latency and price per minute, for the new model and every routed model on the same clips.
- **Gate:** a fixed rule. WER must be within 1.5 points of the best routed model, with at least 18 clips. The model must also be faster or cheaper than at least one routed model.
- **QA contract test (7 checks):** the model is in the catalog, the adapter is registered, a transcript comes back, WER < 15%, duration > 0, the billed cost is the catalog price ±10%, and latency < 5 s.
- A person still decides: nothing merges without the approve click.

## Try it

1. Open https://routable.vercel.app and scroll to **The board**.
2. Click a run to see each agent's evidence: spec, diff stat, benchmark table, gate decision, QA checks and PR.
3. Sample input: `elevenlabs/scribe-v2`. Expected result: the model passes the gate (WER [WER] vs. [BEST] best routed, [LAT] p50). QA passes, and the PR waits for approval. After approval, `/models` lists Scribe v2 at $0.00367/min.
4. Harder case: `google/gemini-3.5-transcribe` bills per token and returns no audio duration. The spec agent converts the token price to a price per minute. The adapter must measure the duration itself, from the FLAC header. Without that, QA's billing check fails.

## Results

- Elapsed time per model: [RUN_MIN] minutes from "new model" to a PR that waits for approval, against about 1 day by hand.
- [fill after runs]
