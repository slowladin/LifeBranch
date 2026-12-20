# LifeBranch

**[Open the interactive demo](https://slowladin.github.io/LifeBranch/)** · [Try the day 15 decision](https://slowladin.github.io/LifeBranch/#choice) · [Explore Agent lab](https://slowladin.github.io/LifeBranch/#agents)

**What would your calendar look like if you had said no?**

LifeBranch replays a fictional month across seven starting policies. OpenClaw proposes five more as the month unfolds. Watch a single timeline split into twelve paths, then revisit the decision that changed an evening.

![LifeBranch showing eight paths on day 15, when Prime accepted a pitch and Trial 2 passed](docs/home.png)

## Try it in your browser

The [web demo](https://slowladin.github.io/LifeBranch/) runs entirely in your browser after loading. It uses synthetic data and recorded OpenClaw sessions. In this version, **Live** runs local rule search. For fresh OpenClaw proposals and OpenShell checks, use the Windows setup below.

## Try it offline

Choose **Code → Download ZIP**, extract the folder and open [LifeBranch.html](LifeBranch.html) in a browser. No sign-in, model or internet connection is needed. The page includes recorded OpenClaw experiments and a local simulator. Fresh OpenClaw decisions require the optional Windows setup below.

## Five minutes with Alex

The home screen automatically replays the first experiment. Watch one shared line become twelve paths. Each step represents a real split in the recorded choices. Spacing is by split, not by elapsed time. Click a junction or use the slider to pause at a particular event. **Try this choice** replays one accepting policy with a single override. It can differ from another policy that declined the same offer. Click the LifeBranch wordmark to restart. When reduced motion is enabled, press Play to begin.

The recordings work offline. In the local server version choose **Live** to run new OpenClaw decisions. Direct links within the file use #choice, #experiment, #agents, #stress and #live.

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

For optional browser checks use Chrome and playwright-core available to Node. Run `node browser-check.cjs` offline. With a configured local AI stack, `python -I -B check-live.py` deliberately refuses the first review and tests a real retry using a temporary local server. No user browser profile is used.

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

Open **LifeBranch-AI.cmd** in its original folder. Choose **Next review** in Live. Ctrl+C stops the server. It serves one page and accepts limited numeric requests with same-origin checks and an ephemeral page key. The OpenClaw role workspaces live under a dedicated project home. Normal server shutdown cleans up the temporary session folder. Abrupt termination and direct command-line recordings can leave synthetic session state in work/lifebranch-coach. Ollama and OpenClaw run on the host. Do not put credentials or personal data in this setup.

At each server-backed checkpoint a fixed Python worker runs under an OpenShell MXC policy. Its inputs are read-only and its scratch directory is writable. It recomputes the window, compares candidate scores and tests denials of appending to the input, creating a neighboring file and reading an outside control file. The broker and browser validate the result. The test only addresses the stated file permissions. It makes no claim about full host or network isolation.

On the configured machine, `node protected.cjs` runs the five reviews with a fresh session identifier and the recorded event stream. The optional --save flag overwrites council-run.json. Model choices vary. Use a separate working copy for new recordings. `python -I -B month_probe.py --proof` regenerates the first-experiment proof using the configured loopback port. The other scripts generate legacy fixtures. The five-weight skill in skills/lifebranch documents the original policy format only. It is not loaded by the current role sessions.

## Sensitivity study

The day 15 fork fixes one decision and compares every permutation of the five remaining offers. Passing wins all 120 under default priorities. A separate three-day experiment uses the original order and adds one hour of follow-up on day 16 plus two hours on day 17 if the contract is won. At a $400 fee and 60% chance, taking the pitch yields $71 more in expected cash.

The Stress test uses 200 training windows and 1,000 validation windows per environment with different seeds. After three OpenClaw revisions, the best worst-environment result on training data exempted jobs paying $120 or more. A local grid search tried 25 thresholds. The first best threshold was $1. It exempts every positive payment. Many thresholds tie. The final validation has 15,000 comparisons across three policies and five environments. These are related synthetic pairs. They cannot estimate a real person's outcome.

## Credits

Built for the [OpenClaw Challenge, Round 2](https://dev.to/challenges/openclaw-2026-12-16), with help from OpenAI Codex for implementation, testing and documentation. The recorded experiments used [OpenClaw](https://github.com/openclaw/openclaw), [Qwen3 1.7B](https://ollama.com/library/qwen3:1.7b) via [Ollama](https://ollama.com/), [NVIDIA OpenShell](https://github.com/NVIDIA/OpenShell) and [Microsoft MXC](https://github.com/microsoft/mxc). Browser tests use [Playwright](https://playwright.dev/). The simulation data is synthetic.
