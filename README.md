<img src="app/public/logo.svg" alt="Routable" width="64" height="64" />

# Routable

**Benchmark and deploy new speech models as soon as they release.**

Routable is a software factory for a voice-AI router. When a new speech-to-text model ships, a team of agents on **Vercel Board** takes it from "announced" to "routed": they write the spec, write the adapter, benchmark it against every routed model on real audio, decide with a fixed rule, wire the catalog and price, test a real call with a billing check, and open a PR. One person reads the evidence and clicks **Approve & merge**.

Live: https://routable.vercel.app · Voxline (the router's company) is fictional.

## The pipeline

| # | Step | Agent | Runs on |
|---|---|---|---|
| 1 | Spec: docs, price, billing unit | `planner` | AI SDK + AI Gateway |
| 2 | Adapter: `router/providers/<model>.ts` + smoke test | `adapter-droid` | **Factory Droid** (`droid exec`) |
| 3 | Bench: 20 LibriSpeech clips, new model vs. every routed model | `bench` | **Vercel Sandbox** |
| 4 | Gate: WER within 1.5 pts of the best, and faster or cheaper than one | `gate` | a rule, not a model |
| 5 | Wiring: catalog entry, price, bench data, changelog | `wiring-droid` | **Factory Droid** |
| 6 | QA: contract test, a real call, billed at catalog price ±10% | `qa` | **Vercel Sandbox**; on a fail it hands the failing checks back to the adapter Droid |
| 7 | Review: PR, then a person approves | `release` | Board task held in `blocked/approval` |

Each step is a Board task that **needs** the one before it. Each agent claims only its own step (`team.as(profile).tasks.claim`), posts its evidence in the task thread, and completes it. The website reads the same threads, and the **Approve & merge** button labels the run `approved=yes`; the release agent merges and completes the last task. Every run is also mirrored to Slack `#routable`.

## Layout

- `router/` the router: `types.ts` (adapter contract), `providers/`, `registry.ts`, `catalog.json`, `wer.ts`, `test/contract.ts`
- `bench/` benchmark runner + 20 LibriSpeech test-clean clips (CC BY 4.0)
- `worker/` the factory floor: `start.ts` (open a run), `floor.ts` (one claim loop per agent + approvals), `sandbox.ts`, `lib.ts`
- `app/` Next.js site on Vercel: landing, live board, run timeline with approve, models page (reads `router/catalog.json`, so a merge redeploys it)
- `slack/seed.ts` the fictional Voxline Slack workspace

## Run it

```bash
node --env-file=.env.local worker/start.ts elevenlabs/scribe-v2   # or "Start a run" on the website
node --env-file=.env.local worker/floor.ts                         # the agents
```

`.env.local` needs `VERCEL_OIDC_TOKEN` (`vercel env pull`, for AI Gateway and Sandbox), `GROQ_API_KEY`, and optionally `SLACK_BOT_TOKEN`. Board uses your `vercel login`. Droids run through `droid exec` with AI Gateway as a custom model.
