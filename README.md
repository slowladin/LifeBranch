# LifeBranch — Controlled Agent Evolution

Evolve an agent’s decision rules while its permissions stay fixed. Set the priorities, compare generations of scheduling strategies and choose which adviser to follow. Replay shows where their decisions diverge.

**Personal 0.6** · [Getting started](PERSONAL.md) · [Study protocol and reproduction](LINEAGE.md) · [Offline viewer file](docs/lineage.html)

Run `python -I -B personal.py --demo` and choose **Evolution**. Five generations of embedded OpenClaw agents made tool choices inside Windows MXC. Inspect what a child inherited, compare the leader with the other finalists, follow a checked agent and ask it about a new offer. Open the downloaded docs/lineage.html in a browser to explore recorded sessions without a server. Real model calls require the separate Windows AI kit.

Both the controlled and random-search training leaders missed the income target on the exam. Two other finalists in each group passed. The experiment demonstrates multigeneration inheritance. It cannot establish a general advantage for crossover or inherited advice.

**Personal Replay** — run `python -I -B personal.py` or double-click **LifeBranch-Personal.cmd**. Choose **Try a fictional week**, open **Replay** and try the fictional month. Replay up to 93 days of calendar events or journal decisions, compare alternative choices and follow an adviser. **My priorities** ranks feasible strategies by your chosen objective and tie-breaker. Select a point on the Pareto frontier to inspect its decisions or follow that strategy. Back up your journal before upgrading. Select **Learn from me** for agreement or **Help me change** for a goal-based trial. The local planner and SQLite journal work without a model. Optional OpenClaw sessions use an installed Windows OpenShell kit. The public browser demo and film below document earlier experiments.

**Earlier experiments** · [Watch the film](https://slowladin.github.io/LifeBranch/inside.html#film) · [Compare two permissions](https://slowladin.github.io/LifeBranch/inside.html) · [Try your own goals](https://slowladin.github.io/LifeBranch/#blueprint)

[Alex just became a parent](https://slowladin.github.io/LifeBranch/controlled.html). Compare 30 generations before and after the life event, change an offer yourself and trace planner #561 to its parents. The [study and replication](CONTROLLED.md) compare crossover against mutation alone. The apparent benefit shrank from +3.52 to +0.29 percentage points on 100 fresh seeds. The [five-day OpenClaw experiment](https://slowladin.github.io/LifeBranch/controlled.html#agents) records 49 unique sandboxes plus 36 follow-up sessions.

Can a better planner earn the right to edit your calendar? In the [original pilot](PILOT.md), the OpenClaw Agent SDK and its tools run inside Windows MXC under NVIDIA OpenShell. Compare a blocked booking and a saved draft with the same task under a writable calendar. Follow three generations through four groups, then inspect the receipts for all 98 synthetic sessions. The browser replays recorded actions. A short local demo can run two fresh sandboxes.

Open LifeBranch.html and choose **Life Blueprint** to set a monthly income floor, weekly time ranges and protected calendar rules. [See how the monthly simulation works](BLUEPRINT.md).

Open LifeBranch.html and choose Evolution to breed calendar policies on synthetic weeks. Trust Lab compares recorded OpenClaw choices under eight NVIDIA OpenShell permission profiles. [Experiment design, limits and reproduction](EVOLUTION.md).

**[Open the interactive demo](https://slowladin.github.io/LifeBranch/)** · [Try the day 15 decision](https://slowladin.github.io/LifeBranch/#choice) · [Explore Agent lab](https://slowladin.github.io/LifeBranch/#agents)

**What would your calendar look like if you had said no?**

LifeBranch replays a fictional month across seven starting policies. OpenClaw proposes five more as the month unfolds. Watch a single timeline split into twelve paths, then revisit the decision that changed an evening.

![LifeBranch showing eight paths on day 15, when Prime accepted a pitch and Trial 2 passed](docs/home.png)

## Follow the film

**[Watch the English film](https://slowladin.github.io/LifeBranch/inside.html#film)** or open [docs/inside.html](docs/inside.html) and choose Film in the extracted ZIP.

1. **0:13** · [Alex’s month](https://slowladin.github.io/LifeBranch/). Jump to day 15. Compare the pitch and the two paid jobs that arrive later.
2. **0:36** · [Evolution](https://slowladin.github.io/LifeBranch/#evolution). Open the adviser league and expand #12 in round three. The role came from #9 and the goal from #5. See [the recorded choices](gen-league.json) and [selection code](adviser_league.cjs).
3. **1:07** · [Life Blueprint](https://slowladin.github.io/LifeBranch/#blueprint). Select Example, keep seed 42 and both permissions. Confirm and evolve, then choose Final exam. Compare #608 and #615.
4. [Inside OpenShell](https://slowladin.github.io/LifeBranch/inside.html). Compare the two permissions, select any descendant, then change the week to inspect its decisions. [Method and reproduction](PILOT.md) · [Receipts](pilot.json).

5. **1:39** · [Controlled Evolution](https://slowladin.github.io/LifeBranch/controlled.html). Follow the new family limits and the larger confirmation study. At **2:00** the film summarizes the separate five-day OpenClaw runs.

The earlier [adviser #12 transfer](https://slowladin.github.io/LifeBranch/openshell.html#transfer) places the Python tool worker inside the sandbox and the model client on the host. [Method and reproduction](TRANSFER.md) · [Seven sandbox receipts](transfer.json).

The separate [24-invitation study](experiments/invitations/README.md) uses Qwen3 30B. The earlier eight-profile Trust Lab replay has its own [receipts](trust-demo.json).

## Try it in your browser

The [web demo](https://slowladin.github.io/LifeBranch/) runs entirely in your browser after loading. The Alex demo uses synthetic data and recorded OpenClaw sessions. You can also [simulate your own week](https://slowladin.github.io/LifeBranch/#mine). In this version, **Live** runs local rule search. For fresh OpenClaw proposals and OpenShell checks, use the Windows setup below.

## Try it offline

Choose **Code → Download ZIP**, extract the folder and open [LifeBranch.html](LifeBranch.html) in a browser. No sign-in, model or internet connection is needed. The page includes recorded OpenClaw experiments and a local simulator. Fresh OpenClaw decisions require the optional Windows setup below.

## Simulate my life

For a private offline copy, [download the ZIP](https://github.com/slowladin/LifeBranch/archive/refs/heads/main.zip), extract it and open **LifeBranch.html** in a recent browser. The single HTML file is portable. The same planner runs on [GitHub Pages](https://slowladin.github.io/LifeBranch/#mine). The static versions evaluate preset and user-defined rules locally. Fresh model reviews are an optional Windows feature.

1. Choose **Simulate my life**. Set a first day, weekday and weekend availability, cash, regular weekly income and costs, reserve and approximate value of an hour. Adjust the five priorities. **Try a fictional week** fills six offers under the default schedule. For a reproducible calendar test set the first day to December 21, 2026 and use [busy.ics](fixtures/busy.ics) with the Prague time zone.
2. Select a day to block time manually, or choose **Import .ics**. A new import replaces only the imported blocks in the current week. Add optional decisions separately so that the calendar and an accepted offer do not occupy the same interval. For a fixed appointment set its window equal to its length.
3. Enter offers in the order received, with a window on one day, a duration, a payment or cost and your own benefit estimates. Use **I accepted** or **I passed**. Reality follows those choices. Other paths accept only a positive weighted change and protect the reserve on purchases. They book the earliest continuous slot. No path knows the next offer. Alternatives may miss an earlier decision even if enough total minutes are free.
4. Choose a path to inspect the first disagreement. The report scores this week's changes using your weights. Each free hour and every five benefit points are worth one hour at the chosen rate before weighting. The best single change replays one different decision in hindsight and identifies any later accepted offers it displaces. This estimates a trade-off, never a future outcome. **Save report** includes dates and amounts but omits labels.
5. Choose a rule to blend into **My rule** next week or keep your priorities. Your original weights count twice and the new rule once. Each path carries its own cash forward. Weekly income and costs apply at the beginning of each week. Enter each new week's commitments separately. History is read-only except for **Edit profile**, which recalculates the entire file after confirmation. The start date and currency stay fixed. A file holds up to 52 weeks and 80 decisions per week.

**Privacy and recovery.** Use generic labels. The standalone planner works without accounts or background requests. Personal data stays in the tab by default. **Save file** exports an unencrypted JSON diary including labels, amounts and busy intervals. Check the download before closing. Use **Open file** to resume. Only the offline file has optional persistent browser storage, which can vary by browser and file location. The local service offers opt-in session storage for reloads in the same tab. GitHub Pages requires file export to resume. Avoid simultaneous editing. Reset removes the active profile and its matching browser copy. It cannot remove downloads, system backups or runtime logs.

**Calendar limits.** Import is an offline snapshot of busy minutes for one week. There is no calendar login, polling or write-back. The importer discards titles, links, notes and participants. It supports a subset of iCalendar up to 1 MB and 2,000 events, with UTC, floating and IANA zone times, all-day events, daily and weekly repeats, limited BYDAY and EXDATE. Cancelled and transparent events are skipped. Expand monthly series, recurrence overrides or unsupported time zones before import, or block the hours manually. Review the displayed blocks. The scheduling grid counts civil minutes. Avoid using time windows that cross daylight-saving changes. Ambiguous repeated clock times can stop an import.

### Optional personal review on Windows

After the setup below, use **Send summary to local agents** in a non-empty current week. Inspect the exact numbers first. The browser sends five priority weights and 25 signs of changes against Reality. No dates, amounts, names or calendar blocks enter the prompt. Two tool-free OpenClaw roles nominate different alternatives where possible. One stateless retry is allowed per role. At least one valid nomination and a verified OpenShell verdict are required. The sandbox worker checks the directional ranking and file permissions. The browser replays the proposed blend using the full amounts and recommends it only if it beats both Reality and the user's original rule on that week. Applying it next week is always manual.

The background task needs the local service running. It can take several minutes. Only one review runs at a time. Editing the week discards the recommendation in the UI and does not interrupt an active process. Results expire in memory after one hour or when the server stops. Role folders are temporary and cleaned up on a best-effort basis. Numeric inputs can appear in process arguments and local logs. OpenShell protects the verification worker. The model and OpenClaw run on the host.

### Optional Telegram input

This experimental adapter is off by default. It requires a dedicated bot. Telegram processes messages. The server polls getUpdates as soon as it starts with the flag and consumes the bot's queue, including updates it discards. Never share this bot with another integration. Use only synthetic or non-sensitive commands. Set LIFEBRANCH_BOT_TOKEN and LIFEBRANCH_OWNER_ID (the numeric private sender ID) in a private process environment. Never put secrets into files in the repository. Run `python -I -B serve.py --telegram` on a trusted single-user machine. Open the private link printed by that process. Keep it private.

    /offer 2026-12-21 18:00 20:00 60 120 2 0 0 pass

Fields are date, earliest start, finish by, minutes, signed payment, career, social, health and accept/pass. Only direct owner messages are eligible. The server keeps up to 50 valid rows in memory. **Check inbox** retrieves the displayed week. Select a row to preview and confirm manually. Repeated imports create separate decisions. The adapter sends no replies. **Clear server inbox** clears buffered offers. Stop the server with Ctrl+C to stop polling and discard the buffer. Closing a tab alone leaves the server running. Tests use mocked Telegram responses only.

## Five minutes with Alex

The home screen automatically replays the first experiment. Watch one shared line become twelve paths. Each step represents a real split in the recorded choices. Spacing is by split, not by elapsed time. Click a junction or use the slider to pause at a particular event. **Try this choice** replays one accepting policy with a single override. It can differ from another policy that declined the same offer. Click the LifeBranch wordmark to restart. When reduced motion is enabled, press Play to begin.

The recordings work offline. In the local server version choose **Live** to run new OpenClaw decisions. Direct links within the file use #mine, #choice, #experiment, #agents, #stress and #live.

1. **What if?** Start at the fork on day 15. Move one offer at a time. Compare the $176 cost of taking the pitch with the possible value of a contract two days later. Try a blind round or choose a different offer. Day 4 has an example where reordering the same offers reverses the result.
2. **Agent lab** opens on Trial 2 of the recorded two-role run. The ancestry view shows which policy had children. The decisions view starts with one path and splits on different choices. Use Replay, zoom, drag or the arrow keys on the focused map. Choose a child to inspect the profile and journal. Look at Trial 4 and its first split. Prior results, votes, file denials and the next five days are shown separately.
3. **First experiment** is an earlier OpenClaw run on the same events. Its Trial 2 is the source of the pitch story. Trial numbers are local to each experiment. The optional **Stress test** explores what happens to that rule in five different environments.
4. **Live** starts a fresh synthetic month. Send an offer, wait six seconds between events or choose Next review. Hiding the tab pauses automatic advances. Save run creates an HTML log without scripts. New month discards the active browser state. Try a rule in a new month to compare it from day one. Merge preview averages weights, resets the guard and replays the available events. A manual Mix and a stress-test comparison stay outside the parent pool. An adopted policy can become a parent.
5. **Replay** retains the original seven-policy demonstration on a separate event stream. Days 1–20 informed the original hybrid prompts. The later days were held out of those prompts. The untrusted email on day 8 of this replay is a zero-effect test event. No inbox is connected.

## Reading the numbers

Alex starts with $400. Each day starts with a mandatory event and five hours on weekdays or nine at weekends. Six optional offers follow. Free hours accumulate for reporting only. A cash reserve applies to optional spending. A policy has four weights and a reserve measured in hundreds of dollars. Feasible offers pass the value test when

    cashWeight × dollars + 20 × (careerWeight × career + socialWeight × social − timeWeight × hours) > 0

An additional guard can still decline an offer. The leaderboard rescales each cumulative metric to the current range of active branches and uses the visible sliders. Adding a branch can change that scale. The five-day trial uses a separate fixed score. One unit equals $100, two free hours, five career points or five social points. Multiply each change in units by its priority and divide the sum by the total priority. All-zero priorities default to equal weights at a review.

Every 35 events the best eligible policy over the last window gets a challenger. The child inherits the complete prior ledger and freezes the priorities for its next 35 events. A five-day retrospective score selects between proposals even when both scores are negative. A prospective score compares the child to its parent on the following window. The separate sensitivity check restarts each pair from the same opening with 100 new synthetic sequences using seed 21739. These checks do not select the challenger.

## Two recorded experiments

**First experiment** uses field.json, seed 91227. A one-shot local OpenClaw coach proposed numerical weights and a fixed guard. Trial 2 alone beat its parent, with $176 more, unchanged free time, two fewer career points and three more social points. Its 100 sensitivity tests yielded 53 wins, 25 ties and 22 losses.

**Agent lab** uses council-run.json. The two tool-free OpenClaw sessions share a run identifier and have separate role workspaces. A numeric packet includes the previous 35 events, a parent, a peer and completed results linked to prior policies. The broker supplies the roles with numbers from this packet and a retrospective single-skip analysis. The analyst chooses from up to four unused mutations. The critic sees the accepted analyst proposal, if any, and chooses from the remaining menu. Roles can change the time guard and copy at most one peer weight. OpenClaw chooses the rule. The simulator makes individual decisions. No model parameters are trained.

A format error, timeout or unsuccessful CLI turn can trigger one stateless OpenClaw inference retry with the same prompt. Unexpected agent metadata stops the review. The saved run has four direct session choices, five accepted retries and one discarded response. Three of five selected rules came directly from the critic session. The five prospective trials yielded one win, two ties and two losses. No conclusion about the effect of memory follows from one run.

In standalone Live, the browser searches local mutations. In server-backed Live, an empty candidate set, a failed check or an unavailable dependency pauses the simulation before a child is added. Retry review sends the same event window using the original priorities. New month starts over. A new review can take several minutes on a local model.

## Reproduce the offline tests

Run the following inside the source folder. The standard tests need Python 3.10 and Node.js 18 or newer. No packages are installed by these commands.

    python -I -B verify.py

The build produces both `LifeBranch.html` and `docs/index.html`. GitHub Pages serves the `docs` folder on `main`. Rebuild and commit both files when changing the interface or recordings.

This rebuilds LifeBranch.html, checks synthetic fixtures, replays both experiments, validates role menus and file-denial records, runs inconsistent-verdict tests and recomputes policy stress tests. The saved proof.json covers the first experiment and the stress study. The five council verdicts are in council-run.json. Replaying a recording checks the arithmetic and consistency of its recorded flags. It cannot certify how that recording was made.

For optional browser checks use Chrome and playwright-core available to Node. Run `node browser-check.cjs` and `node week-browser.cjs` offline. With a configured local AI stack, `python -I -B check-live.py` deliberately refuses the first review and tests a real retry using a temporary local server. No user browser profile is used.

### Reproduce the weekly verification

The earlier weekly vote test has two operations. The agents first nominated Wealth and Health for a fictional week. I then replayed those recorded votes in a fresh OpenShell MXC sandbox to show the file permission checks. The browser comparison uses the full results of the week, so a winning nomination can still leave the original rule unchanged.

With the Windows MXC setup below, run this from the extracted source directory. Use a new filename for each report.

    python -I -B check_week_mxc.py --report week-check.html

This test needs no model. It passes only the recorded numeric packet from [fixtures/week-review.json](fixtures/week-review.json) into the same verifier used by a personal review. It rejects a mismatch with the expected scores or any missing denial. Open the generated report after the command finishes. The host writes it only after the sandbox exits successfully and the input file passes the integrity check. The report shows a new sandbox ID on each run. The offline test suite checks the recorded arithmetic without claiming a fresh sandbox run.

To run the entire flow with **new** votes, configure the local AI stack and Chrome with playwright-core, then run `python -I -B check-live.py --week`. It submits a synthetic week to two roles, reloads the tab during the background check and waits for a verified verdict. Model choices can vary.

## Optional Windows development setup

The original workspace includes the runtime kits separately. The source archive deliberately excludes dependencies, private state, keys and model files. On another trusted Windows x64 development machine, use a short ASCII path without spaces and reproduce this layout.

    project/
      outputs/
        LifeBranch/                         extracted source folder
        OpenClaw/node-v24.24.0-win-x64/     node.exe
        OpenClaw/node_modules/openclaw/     OpenClaw 2026.12.16 with dependencies
        OpenShell/OpenShell-Windows-0.1.13-x64/
        OpenShell/x64/wxc-exec.exe          Microsoft MXC 1.2.0 kit
      work/os-state/                        private local gateway state

Use CPython 3.10 for Windows with its standard library and runtime DLLs, Node.js on PATH, OpenSSL and an Ollama server at 127.0.0.1:11434 with qwen3:1.7b. Install the matching OpenClaw package under outputs/OpenClaw. Initialize a fresh gateway state once using the kit's scripts/Initialize-OpenShell.ps1 with absolute -WxcExecPath and -StateDirectory arguments pointing to the locations above. The Windows MXC backend is experimental. Use a trusted single-user machine. The development gateway is loopback-only and unauthenticated. Other local processes are trusted.

Set the optional LIFEBRANCH_KIT_ROOT environment variable to the absolute project directory containing outputs and work when running the source from a different location. Run `python -I -B doctor.py` to check the layout and local model. **LifeBranch-AI.cmd** runs the same check and starts the server. Choose **Next review** in Live. Ctrl+C stops the server. It serves one page and accepts limited numeric requests with same-origin checks and an ephemeral page key. The OpenClaw role workspaces live under a dedicated project home. Normal server shutdown cleans up the temporary session folder. Abrupt termination and direct command-line recordings can leave synthetic session state in work/lifebranch-coach. Ollama and OpenClaw run on the host. Keep the runtime folders free of personal files and credentials.

At each server-backed checkpoint a fixed Python worker runs under an OpenShell MXC policy. Its inputs are read-only and its scratch directory is writable. It recomputes the window, compares candidate scores and tests denials of appending to the input, creating a neighboring file and reading an outside control file. The broker and browser validate the result. The test only addresses the stated file permissions. It makes no claim about full host or network isolation.

On the configured machine, `node protected.cjs` runs the five reviews with a fresh session identifier and the recorded event stream. The optional --save flag overwrites council-run.json. Model choices vary. Use a separate working copy for new recordings. `python -I -B month_probe.py --proof` regenerates the first-experiment proof using the configured loopback port. The other scripts generate legacy fixtures. The five-weight skill in skills/lifebranch documents the original policy format only. It is not loaded by the current role sessions.

## Sensitivity study

The day 15 fork fixes one decision and compares every permutation of the five remaining offers. Passing wins all 120 under default priorities. A separate three-day experiment uses the original order and adds one hour of follow-up on day 16 plus two hours on day 17 if the contract is won. At a $400 fee and 60% chance, taking the pitch yields $71 more in expected cash.

The Stress test uses 200 training windows and 1,000 validation windows per environment with different seeds. After three OpenClaw revisions, the best worst-environment result on training data exempted jobs paying $120 or more. A local grid search tried 25 thresholds. The first best threshold was $1. It exempts every positive payment. Many thresholds tie. The final validation has 15,000 comparisons across three policies and five environments. These are related synthetic pairs. They cannot estimate a real person's outcome.

## Credits

Built for the [OpenClaw Challenge, Round 2](https://dev.to/challenges/openclaw-2026-12-16), with help from OpenAI Codex for implementation, testing and documentation. The recorded experiments used [OpenClaw](https://github.com/openclaw/openclaw), [Qwen3 1.7B](https://ollama.com/library/qwen3:1.7b) via [Ollama](https://ollama.com/), [NVIDIA OpenShell](https://github.com/NVIDIA/OpenShell) and [Microsoft MXC](https://github.com/microsoft/mxc). Browser tests use [Playwright](https://playwright.dev/). All recordings and tests use synthetic data.
