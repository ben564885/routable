# Routable — build plan

**One line:** A new speech AI model is announced. Agents test it, and if it is good, they make it live on the router with the correct price. A person clicks approve.

**Deadline:** submit by 5:35 PM PT (hard close 5:45).

---

## 1. Demo world (all public, all fake company data)

| Piece | What | Where |
|---|---|---|
| Fake company | "Voxline", a small voice-AI routing startup. Fake people, fake customers, fake numbers. No Speko names or data. | — |
| Slack copy | New Slack workspace for Voxline, seeded with ~1 week of normal startup chatter + the trigger message ("new model out, let's add it") | slack.com, signed up with the user's Google account |
| Mini-router repo | Small public TypeScript router: provider adapters, `catalog.json` (model, price/min, languages), a Models page, a contract test | GitHub `ben564885/voxline-router` |
| Audio set | 20 LibriSpeech test-clean clips with reference transcripts | `bench/clips/` in the router repo |

**Providers**
- Already on the router (incumbents): Groq `whisper-large-v3-turbo`, OpenAI `gpt-4o-mini-transcribe` (whichever keys we can get for free)
- New model for the live demo: **Google Gemini Transcribe** (the real launch from this week; free AI Studio key)
- Harder case for the video: **AssemblyAI** (different API shape: upload, then poll)

## 2. Pipeline (one Board task, six handoffs)

```
Slack trigger / UI button
  → Board task "Add <model>"                    (Vercel Board)
  1. Planner      reads the docs, posts a spec    (AI SDK via AI Gateway)
  2. Adapter Droid writes providers/<x>.ts         (Factory Droid SDK, in a git branch)
  3. Bench        runs 20 clips: WER, latency, $  (Vercel Sandbox)
  4. Gate         better/worse than incumbents?   (plain code, rule shown in UI)
  5. Wiring Droid  catalog.json + Models page + changelog (Factory Droid SDK)
  6. QA           test call through the router + price check; fail → back to step 2 with the error
  → Pull request on GitHub + report on Board
  → Human clicks "Approve & merge" in the UI
```

Every step claims the Board task, posts its result to the task thread, and hands off. The Board thread is the audit log.

**Where things run**
- Droid steps run in a local "factory floor" worker (the Droid CLI is logged in here, using AI Gateway BYOK).
- Planner, gate, UI and API run on Vercel. Bench and QA run in Vercel Sandbox.

## 3. The UI (Next.js on Vercel, team ben564885's projects)

Clean, Vercel-style (Geist font, black/white, one accent).
- **Board view:** columns Intake → Spec → Adapter → Bench → Wiring → QA → Review. Each run is a card that moves live.
- **Run page:** timeline of every agent handoff (from the Board thread), scoreboard table (new model vs incumbents: WER, latency p50, $/min), code diff, QA test call result, and one **Approve & merge** button.
- **Models page** of the fake router (shows the new model after merge).

## 4. Build order and checkpoints

| By | Done |
|---|---|
| 2:00 | Droid CLI runs headless. Board CLI works. Keys for Gemini + one incumbent. Audio clips downloaded. |
| 2:45 | Mini-router repo with 1–2 incumbents, bench script, contract test. |
| 3:30 | Pipeline happy path end to end for Gemini (local), Board thread shows all handoffs. **Record a backup run.** |
| 4:15 | UI deployed: board view + run page + approve. Retry loop shown. |
| 4:30 | Slack copy seeded, trigger from Slack. Signed-out test of the deploy link. |
| 5:00 | Second provider (AssemblyAI) run. Video recorded (user). |
| 5:35 | Submitted. |

**Cut order if late:** Slack copy → AssemblyAI case → launch-post draft. Never cut bench, routing, or the Board trace.

## 5. Risks
- Droid SDK may need a paid `FACTORY_API_KEY`. Fallback: call `droid exec` (CLI) from the worker.
- Board is experimental. Fallback: CLI `vercel board` from the worker.
- Free API tiers can rate-limit. Keep the bench at 20 short clips.
- No real keys, Speko names or Speko data on screen.

## 6. Submission text (draft later)
"Factory did: Droids wrote and fixed the provider adapter and the router wiring in a Workstream. Vercel did: Board (intake + handoffs + audit trail), Sandbox (bench + QA), AI Gateway (planner models), hosting (UI)."
