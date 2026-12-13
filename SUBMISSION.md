# Sleigh the Backlog submission: Routable

**Project name:** Routable
**Roster:** Ben Nisevich
**Deployment:** https://routable.vercel.app (no login)
**Repo:** https://github.com/ben564885/routable
**Challenges:** Best use of Vercel Board (video 0:35 to 1:50); Best use of Factory Primitives (video 1:05 to 1:35); Board UI built with UI SDK (video 1:50 to 2:20)

## What we built today, and who it helps

Voice-AI routers (Voxline in our demo, a fictional company) must add each new speech-to-text model by hand: an adapter, a benchmark, the price, a catalog entry, QA, a PR, and the models page. About 5 new models come out each week. Each takes about a day of an engineer's time, so most are never routed.

Routable is a software factory for that backlog. The main interface is Slack: an engineer posts `add <vendor>/<model>` in #routable. A new model goes in. Seven agents on Vercel Board hand it from one to the next: spec → adapter → benchmark → gate → wiring → QA → review. A routed model comes out, with evidence for each step. Each agent posts its evidence in the same Slack thread, under its own name and avatar. One person reads the evidence and replies `approve` in the thread (or `reject`, which closes the PR), or clicks **Approve & merge** on the web. Vercel then redeploys the Models page with the new model and its measured price, WER and latency.

## What Factory did and what Vercel did

- **Factory:** Droids (`droid exec`, headless, one git worktree per run) write the provider adapter and its smoke test. They wire the catalog entry, the price and the changelog. When QA fails, the failing checks go back to the adapter Droid, which fixes the code.
- **Vercel Board:** the factory floor, mirrored to Slack. Board #routable syncs both ways with Slack #routable through the managed Vercel Slack app, so the Slack thread is the Board thread. Each run is a root post with 7 tasks, and each task `needs` the task before it. Each agent claims only its own step as its own profile, posts its evidence in the task thread, and completes the task. The review task is held as `blocked/approval` until a person approves. The website reads the same threads.
- **Vercel Sandbox:** runs the benchmark (20 LibriSpeech clips: the new model against every routed model) and the QA contract test on the PR branch. Nothing runs on the laptop.
- **AI Gateway:** the planner model, the Droids' model, and the speech models under test.
- **Vercel hosting:** the Board UI (Inbox, Runs, Agents, Models, one page per run), the approve button and the Models page. The Models page redeploys on merge.
- **Board UI with UI SDK:** the ⌘K command palette (Command in a Dialog), the run filters (Tabs), the List/Pipeline switch (Segmented Control) and the "New run" form (Popover with a Select) are UI SDK components, styled like the Shopify admin. Everything works from the keyboard.

## How we checked the result

- **Benchmark:** word error rate (WER) on 20 LibriSpeech test-clean clips (CC BY 4.0), plus p50 latency and price per minute, for the new model and every routed model on the same clips.
- **Gate:** a fixed rule. WER must be within 1.5 points of the best routed model, with at least 18 clips. The model must also be faster or cheaper than at least one routed model.
- **QA contract test (7 checks):** the model is in the catalog, the adapter is registered, a transcript comes back, WER < 15%, duration > 0, the billed cost is the catalog price ±10%, and latency < 5 s.
- A person still decides: nothing merges without the approve click.

## Try it

1. Open https://routable.vercel.app/board. Press ⌘K and type a model name.
2. Open a run to see each agent's evidence: spec, diff stat, benchmark table, gate decision, QA checks and PR.
3. Sample input: `elevenlabs/scribe-v2`. Expected result: the model passes the gate (WER 2.46% vs. 1.56% best routed, 448 ms p50 vs. 3,623 ms for AssemblyAI). QA passes, and the PR waits for approval in the Inbox. After approval, `/models` lists Scribe v2 at $0.00367/min.
4. Harder case: `google/gemini-3.5-transcribe` bills per token and returns no audio duration. The spec agent converts the token price to a price per minute. The adapter must measure the duration itself, from the FLAC header. Without that, QA's billing check fails.
5. Rejected case: `fish-audio/transcribe-2-pro`, started from Slack. The benchmark measured WER 14.96% against 1.56% for the best routed model, so the gate stopped the run. No wiring, no PR, and no engineer time spent.

## Results

- **Time:** the Gemini run took about 3 minutes from "Start a run" to a PR that waits for approval: spec, Droid adapter, a 60-call Sandbox benchmark, gate, Droid wiring, Sandbox QA and PR. By hand, the same work took about a day per model (4 days for the last model in the fictional Voxline Slack).
- **ElevenLabs Scribe v2:** WER 2.46%, p50 448 ms, $0.00367/min. The gate passed, and QA passed 7/7 on the first attempt (billed $0.00367/min against a catalog price of $0.00367). PR #2.
- **Gemini 3.5 Transcribe (harder case):** the model bills per token and returns no duration. The planner converted the token price to $0.00624/min, and the Droid's adapter measures the duration from the FLAC header. WER 2.90%, p50 1,322 ms. QA billed $0.00624/min against a catalog price of $0.00624/min. PR #1.
- **Quality checks are on the same 20 clips for every model,** so the routed models and the new model are compared directly.
- **Fish Audio Transcribe 2 Pro (rejected):** started with `add fish-audio/transcribe-2-pro` in Slack. WER 14.96% on the same 20 clips, p50 511 ms. The gate rejected it, and the thread says why.
