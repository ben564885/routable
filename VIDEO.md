# Demo video script (3 minutes)

Record at 1470×900 or larger. Open tabs, in order: Slack #routable, routable.vercel.app/board, a run page, GitHub PR #2, /models.

| Time | Screen | Say |
|---|---|---|
| 0:00 to 0:20 | Landing page, scroll once | "Voxline routes speech-to-text across providers. About five new speech models come out every week. Adding one takes an engineer about a day, so most are never routed. Routable gives that work to agents." |
| 0:20 to 0:35 | Slack #models, then #routable | "Here is the team's Slack. Customers ask for new models. In #routable, I write `add fish-audio/transcribe-2-pro`." Post it. |
| 0:35 to 1:05 | Slack thread fills | "Seven agents on Vercel Board take it. Each agent claims its own Board task, posts evidence, and hands off to the next. #routable is mirrored with Board, so this Slack thread is the Board thread." |
| 1:05 to 1:35 | Gemini run page: Adapter step and diff | "The adapter and the wiring are Factory Droids, run headless with `droid exec` in a git worktree. Gemini bills per token and returns no duration, so the Droid measures duration from the FLAC header. When QA fails, the failing checks go back to the Droid." |
| 1:35 to 1:50 | Bench + Gate on the Fish run | "The benchmark runs in a Vercel Sandbox: 20 LibriSpeech clips, the new model against every routed model. Fish scored 14.96% WER against 1.56%, so the gate stopped it. No PR, no engineer time." |
| 1:50 to 2:20 | /board: ⌘K, Tabs, Pipeline view, Inbox | "This is our Board UI, built with UI SDK: the command palette, tabs, the view switch and the new-run form all work from the keyboard. The Inbox holds runs that wait for a person." |
| 2:20 to 2:45 | ElevenLabs run: Decision card, PR #2, reply `approve` in Slack | "Scribe v2 passed: 2.46% WER, 448 ms, QA 7 of 7. The PR waits for me. I reply approve in the thread." (Only if you choose to merge on camera.) |
| 2:45 to 3:00 | /models | "Vercel redeploys, and Scribe v2 is routed with its measured price and latency. About three minutes of agent time instead of a day." |
