# Sleigh the Backlog: Vercel x Factory x Orion Hackathon

**Date:** Sunday, December 13, 2026, 10:00 AM to 8:00 PM PT
**Place:** 475 Brannan St, San Francisco, CA 94107
**Hosts:** Vercel, Factory, Orion
**Guide:** https://sleigh-backlog-deck.vercel.app/guide
**Submit at:** Vercel Community > Hackathons > Sleigh the Backlog (Luma is only for venue registration)

**HARD DEADLINE: submissions close at 5:45 PM PT. Aim to submit by 5:35 PM.**

---

## 1. The theme

Build a "software factory": a workflow where agents take a recurring task off your plate from start to finish.

- Pick a recurring task that you (or someone) does by hand. Bring one real example request.
- It does not have to be software. The organizers named design assets, Blender renders, and music as valid outputs.
- Intended pipeline: a task arrives on **Vercel Board** -> the **Factory Droid SDK** starts a **Workstream** -> **Droids** and **eve agents** split the work -> **Vercel Sandbox** runs and checks it -> deploy to **Vercel** -> add **Automations** so it keeps running after the hackathon.
- Organizers' summary: "Build something useful. Build something creative. Have fun."
- The builder resources include some holiday themes, if you want to use them.

---

## 2. Rules

- Teams of 1 to 4 people. Solo is allowed.
- Every teammate must sign in and join the hackathon on Vercel Community. One person submits.
- One submission per team.
- The project **must use both Factory and Vercel**, and the description must say what each one did.
- Work must be built today. Describe what you built today.
- Submit by 5:45 PM PT on December 13.

---

## 3. What to submit

- [ ] Project name
- [ ] Full roster (1 to 4 builders)
- [ ] Concise description:
  - [ ] What you built today and who it helps
  - [ ] What Factory did and what Vercel did
  - [ ] How you checked the result
- [ ] Link to a working deployment
- [ ] One sample input, steps to try it, and the expected result
- [ ] Public or Unlisted YouTube walkthrough, 3 minutes or less, in the project links
- [ ] If you enter a challenge: the challenge name and a video timestamp for each challenge, in the description
- [ ] Up to 5 supporting social or project links (repo link is optional)
- [ ] Video and deployment both tested in a signed-out window (no login wall on the preview)
- [ ] No credentials or private data on screen
- [ ] Submission confirmation saved and primary contact reachable

If submission fails: save team name, links, a screenshot, and the time of the attempt. Bring them to check-in before 5:45 PM. Ask the host to check receipt before you submit again.

---

## 4. Demo video structure (from the guide)

- 0:00 to 0:15: the original manual task.
- By 1:00: run the workflow.
- By 1:30: show how you checked the result.
- Remaining time: a harder case, a measurable improvement, or challenge evidence.

Script template:

```
We built this for…
Before, the team had to…
Factory did… and Vercel did…
To try it, open… and then…
We verified… A person still decides…
Challenges and timestamps…
```

Save a local recording of your best run in case the live demo stalls.

---

## 5. Judging (30 points)

Each criterion is scored 1 to 10, equal weight:

| Criterion | What judges look for |
|---|---|
| **Usefulness** | Can the owner use and check the result? Show one real task. |
| **Creativity** | Which creative choice made the result better? Show it in action. |
| **Impact** | What changed? Compare time, quality, or what is now possible. |

- Tiebreak order: average usefulness, then impact, then a follow-up demo if needed.
- Stay nearby after submitting. Hosts confirm the live demo format based on the number of entries.

---

## 6. Prizes

### Main competition (every eligible project competes)

Each eligible winner gets the full credit amount, solo or on a team of up to 4.

| Place | Vercel credits per person | Team prize |
|---|---|---|
| 1st | $2,400 ($1,800 platform + $600 AI Gateway) | 1 Mac mini per team + custom Vercel keyboards |
| 2nd | $1,200 ($900 platform + $300 AI Gateway) | 1 HomePod mini per team |
| 3rd | $600 ($450 platform + $150 AI Gateway) | — |

Up to $17,600 in Vercel credits across winning teams.

### Optional challenges

You can win either or both, even if you do not make the overall finals. One winner per challenge if there is a qualifying entry.

**Best use of Vercel Board**
- Prize: $200 in AI Gateway credits per eligible team member (on top of any other prize) + custom Vercel keyboards.
- Show: trace one Board task from intake, through a claim or handoff, to the checked result. Show how the owner can inspect it.
- Context from the kickoff: Vercel Board is a new primitive that lets agents communicate with each other (Vercel agents, Factory agents, etc.), across teams and swarms. It is structured like a Slack-style API. Especially useful when multiple agents work on one big thing.

**Best use of Factory Primitives**
- Prize: custom Vercel keyboards.
- Show: a Droid or Workstream producing a useful artifact, and explain how you validated it.

**Possible extra (verbal only, not in the written guide):** At kickoff, the Board team mentioned a prize for the best Board UI built with the UI SDK (ui-sdk.dev). Confirm with the hosts.

6 custom Vercel keyboards are split among the 1st place team and the two challenge winners.

### Orion Sleep System raffle

- 2 Orion Sleep Systems (temperature-controlled, fit over your existing mattress), delivered to winners.
- It is a raffle, not a direct prize. Each eligible person on a winning roster gets one entry: 1st, 2nd, 3rd, Best use of Vercel Board, Best use of Factory Primitives.
- Two different people receive one system each.
- Delivery eligibility applies: ask the hosts.
- Best odds: be on a full team of 4, and enter both challenges (they can win without making the finals).
- Orion contact at the event: Logan. There is an onsite demo bed you can nap on.

---

## 7. Credits and setup

### Vercel credits
- Sign in at credits.vercel.sh. Choose a team you can deploy to. Redeem each code separately on that team.
- `FACTORY-BUILD`: $50 AI Gateway credits
- `FACTORY-BUILD-PRO`: Pro trial
- Eligibility and availability apply.

### Factory credits
- Fill out the Factory credit form (QR code on the guide). Check your email for a voucher. One voucher per email address, while supplies last.

### Connect Factory to Vercel AI Gateway (no API key needed; Factory Free plan supports it)
1. Open Factory (browser or desktop app). Start the Free plan if you are new.
2. On "Connect a subscription to send a message", select Vercel AI Gateway. If you already onboarded: Settings -> BYOK.
3. Sign in with Vercel. Under "Authorize at least one team", click Authorize next to your credited team (or Authorize with SSO). Click Allow Access.
4. In Factory, open "Choose your Vercel AI Gateway team", select the same team, click Save.
5. Test in a demo workspace with a Gateway model:
   `Without using tools or editing files, reply with just the words "Sleigh ready".`
6. Check AI Gateway -> Logs for that team. Logs can take up to 90 seconds to appear.

Model requests count toward the selected team's spend and your user budget.

---

## 8. Resources (official docs listed in the guide)

- **Get connected:** Droid CLI, Droid + AI Gateway, FX sign-in
- **Factory:** Skills, Custom droids, Workstreams, Droid SDK, Droid Exec
- **Vercel:** Board, Sandbox, AI Gateway, eve
- **Agent tools:** Vercel MCP, Vercel Plugin, Foreman + MCP
- **Test and deploy:** Factory QA, Droid Control, Previews, Vercel CLI
- **Optional templates:** Factory starters, eve Software Factory, Foreman setup
- Vercel Board: vercel.com/board (per kickoff)

---

## 9. Ideas from the guide

**Creative**
- Make event artwork: three agents on Vercel Board

**Ideas from Jack at Factory**
- Month of Giving: fill volunteer shifts
- Build for Humans: make a notice easier to act on
- The Internet for Humans: find firsthand advice

**Start in Factory**
- Preview a fix (Factory Workstreams)
- Update stale docs (Factory Automations)

**Start with an eve template**
- Share a filtered view (Software Factory)
- Draft release notes (Web Chat)
- Prepare a weekly handoff (Company Brain)

**Build with Vercel Board**
- Group duplicate tickets (Vercel Board)
- Automate intake (Droid SDK and Board SDK)

Team pitch template: "I do ___ by hand. I brought ___ as an example. It's done when ___. I can build ___ and could use help with ___."

---

## 10. Schedule (PT)

| Time | What |
|---|---|
| 10:00 AM | Check-in, brunch (Bandit breakfast burritos), account setup |
| 10:30 | Welcome and kickoff |
| 10:45 | Factory x Vercel walkthrough |
| 11:15 | Team matching and project selection |
| 11:45 | Build with mentors. Visit the Orion demo during a break. |
| 1:00 PM | Suggested target: one working example |
| 3:00 | Try a second input and check the result |
| 4:30 | Get another team to test your demo link |
| 5:00 | Dinner (Flour + Water pizza) and polish. Start uploading your video. |
| 5:35 | Aim to submit and save your confirmation |
| **5:45** | **Submissions close.** Demos and judging begin. |
| 7:15 | Awards |
| 7:45 to 8:00 | Wrap-up and connections |

---

## 11. Getting help onsite

- **Check-in:** Wi-Fi, team matching, credits, a mentor, confirming your submission.
- **Factory mentors:** login or model issues. Check the Gateway steps and your organization. Show the smallest failing example.
- **Vercel mentors:** credits, Board, or deployment trouble. Check the selected team. If the preview needs a login, fix preview sharing and retest signed out.
- Have the exact error ready. Keep keys out of screenshots.

---

## 12. Other notes from the kickoff

- Factory Guild (ambassador program): active members get a free plan, direct connection to the Factory team, workshops, and mentorship. Open to anyone. Apply at factory.ai/ambassador (per kickoff audio).
