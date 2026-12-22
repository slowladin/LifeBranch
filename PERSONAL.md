# LifeBranch Personal 0.1

**Which version of you should advise on the next decision?** Compare a paid shift against your actual commitments. Follow a different strategy without touching a booking or rewriting a choice.

## Start

- **Windows portable** — extract the whole folder. Start LifeBranch-Personal.exe for a saved journal, or Demo.cmd for a disposable example. Keep the _internal directory beside the executable. The portable folder includes Python. It does not include NVIDIA drivers, OpenShell, OpenClaw, model weights, a gateway configuration or credentials.
- **From source** — run `python -I -B personal.py` with CPython 3.10+ and SQLite, or double-click LifeBranch-Personal.cmd on Windows where python is on PATH. Use `python -I -B personal.py --demo` for temporary sample data. The ordinary planner needs no API key or remote service.
- Keep the launcher open. It prints a private link to a loopback-only server and opens your browser. The link authorizes access to your journal. Do not send it to anyone. Ctrl+C in the launcher stops the service. Closing the browser alone leaves the service running. The app is for one trusted local user.

The first visit offers an empty blueprint and a temporary example. **Exit demo** discards the in-memory example. Starting explicitly with --demo keeps the entire session temporary. To switch to a persistent journal in that case, stop and start without --demo.

## Try a decision in two minutes

1. Choose **Try a fictional week**. The baseline and seven events are fictional. The date picker controls the week and month displayed. The branches split at actual disagreements. Dotted guides at the edge connect labels that are still sharing a path.
2. Open **Saturday example** and choose **Compare outcomes**. The eight-hour offer pays €350. It increases planned monthly income from €4,240 to €4,590 and cuts family time from 22 to 14 hours. These figures assume the sample events and Saturday fall in the same calendar month. For a reproducible snapshot use a week that does not straddle a month boundary.
3. Expand **Other advisers on the same facts**, then **Follow Financial**. Confirm and the same offer is evaluated again. **Follow Family** will change the recommendation. Neither action records an acceptance. **Branches** shows each strategy’s history, the first disagreement, the previous lead and the option to return to the goal default.
4. Choose **Record pass** or **Record acceptance**. This records your choice locally. The app cannot book, send a reply or change a connected calendar. To correct an unrecorded offer use **Edit offer**. Decisions already recorded cannot be edited in this version.
5. Under **Evolution**, run a trial and inspect its parents and held-out agreement. Following a child is always a separate decision. Under **Privacy**, import a busy interval or inspect a saved local AI receipt.

## Boundaries and arithmetic

**Reality** is the journal you entered. Branches see offers in arrival order. Each keeps its own accepted calendar, payments and time. A branch born later inherits Reality through its birth decision. All branches receive the same later offers. The model cannot know which of those would actually arrive after an alternative choice. A comparison starts from the real journal regardless of the path followed. Following changes the first recommendation and the strategy used for local AI review. It does not import an alternative balance, undo work or grant access.

- The blueprint describes a recurring baseline. Enter work, family and study hours before optional activities. The hour totals do not reserve specific times. Import busy intervals separately to reserve specific windows. Monday starts a week. Amounts are whole currency units. Regular income contributes to the calendar month. Opening cash plus accepted payments and costs determines the reserve. The app does not project recurring income into cash. Costs count against the monthly net target. A pending invoice is not a guaranteed payment.
- An offer has a fixed time on a single civil day. The duration is charged to its category. Specify how many planned family minutes it displaces. Busy time, work cut-off, weekly work cap, available family minutes, total weekly capacity and cash reserve constrain acceptance. A later receipt cannot fund an earlier cost. Study and family minimums are goals. A strategy may trade them away in a recommendation and the comparison shows the shortfall.
- Each journal event records what was known at that point. Changing goals resets the training window. Historical comparisons use the original targets. The current view applies the current baseline to accumulated choices. The display is a conditional plan, not a financial forecast. Do not double-count an imported appointment as a new offer.
- **Privacy → Import .ics** reads a bounded one-week snapshot through the existing calendar.js parser. Only merged busy intervals in the browser time zone reach the server. Title, participants and links are discarded. The optional local watcher checks the selected file about once a minute while the page is open and available. It watches the originally selected week only. Re-import replaces the active snapshot for that week. Old intervals remain in the journal and exports for historical replay until the journal is erased.
- **Fill locally** uses English and Russian patterns for explicit amounts, weekdays and times. Review all fields. It is not a general language parser. Pick an explicit category and supply any missing family cost. Input in another currency requires manual conversion. An AI draft is optional and can contain errors.
- **Evolution** considers the latest 64 feasible choices under the current goals. It needs at least six. It holds out the latest quarter, at least two decisions. Only the earlier choices seed and rank candidates. There are 128 proposals in each of 16 generations. Founders, new random candidates, one-point crossover and single-coordinate mutation change six bounded weights. The first four govern income, family, learning and rest, the other two price time and set a minimum threshold. A held-out score measures agreement with recorded actions. This can reward existing habits and does not establish improved wellbeing. Each further trial requires a new feasible decision. At most 24 trials and 1,200 journal entries fit a journal.
- **Storage** is local and unencrypted in %LOCALAPPDATA%\LifeBranch\personal.sqlite3 on Windows or ~/.local/share/LifeBranch/ on other systems. Journal exports contain labels, busy intervals, amounts and any saved numeric comparisons. JSON is for inspection, not a restore format. For a restorable backup stop the service and copy the SQLite file. Restore only your own trusted copy while stopped. **Erase journal** clears the current database, not backups, browser downloads or third-party chat history.

## Enable local OpenClaw

The AI path requires a prepared Windows x64 environment. See the [Windows kit layout](https://github.com/slowladin/LifeBranch/blob/main/README.md#optional-windows-development-setup) and [original sandbox notes](https://github.com/slowladin/LifeBranch/blob/main/PILOT.md). Set LIFEBRANCH_KIT_ROOT to a directory containing outputs/OpenClaw, outputs/OpenShell and work/os-state. Use dedicated runtime folders. The private journal must not be in the SDK or Node directories. The **With-AI.cmd** launcher checks the existing adjacent project kit if no root was configured. Use **With-AI.cmd --demo** for a disposable live test.

The live workflow needs CPython 3.10 or the portable runtime, Node 24.24.0, OpenClaw 2026.12.16 with its AI dependency, NVIDIA OpenShell Windows 0.1.13, Microsoft MXC and local Ollama with qwen3:1.7b on 127.0.0.1 port 11434. In the full source kit, run `python -I -B doctor.py` for diagnostics. A missing kit leaves the planning rules available. A failed AI check returns no verified AI advice.

**Ask OpenClaw** is explicit. For extraction this stages only the note you choose to submit, the task type and the reference date. For a comparison this stages numeric limits, votes, strategy, category and outcomes. The title, actual calendar file, other events and Telegram credentials never enter the sandbox. The embedded OpenClaw Agent runs inside a new OpenShell MXC sandbox, reads goals, compares both outcomes, evaluates the strongest inherited priority and writes a private draft. For a rest-oriented strategy the margin is the remaining work allowance. The owner selects the actual outcome. Reply templates are prepared locally and never sent.

The host checks the effective policy before and after the session, probes access to isolated controls, verifies the ordered tools and compares protected bytes. A denied write probe concerns a disposable calendar test file. It is not an attempted modification of your real calendar. Runtime and selected inputs are read-only. Scratch and private draft locations are writable. No user-controlled tool paths are provided. The gateway, host, local Ollama and installed code are trusted. This is a filesystem check, not a claim of full network or OS isolation. After a crash, staging folders in work/lf-private-* may remain. Closing a dialog discards pending results in that view without cancelling the bounded background task. Edited or stale reviews are rejected. Saving a receipt explicitly includes the numeric comparison. Model inference and strategy search are separate. No model weights or permissions are trained.

## Optional input and checks

Use --telegram only with a **dedicated** bot and your own private sender ID configured in LIFEBRANCH_BOT_TOKEN and LIFEBRANCH_OWNER_ID. Telegram processes messages. The existing pull-only adapter consumes the bot queue and accepts only the owner's structured /offer commands. It does not send anything. Under Privacy, select a row to open its first time slot. Verify and confirm it manually. Repeated entries are not deduplicated. There is no live mail, Google or Microsoft account connection. The demo flag excludes Telegram.

```text
/offer 2026-12-26 10:00 18:00 480 350 0 0 0 pass
```

From the source folder run the following with synthetic inputs. Browser tests use an installed Chrome and playwright-core. Commands marked live require the optional kit.

```powershell
python -I -B test_personal.py
node test-personal-agent.cjs
python -I -B test_personal_restart.py
node personal-browser.cjs
python -I -B check_personal_ai.py
node personal-browser.cjs --ai
```

The last two commands perform live sessions. To build the Windows portable folder use a clean CPython 3.10 installation with PyInstaller 6.11 and run `python -I -B pack_personal.py path-to-new-output`. The app is unsigned. The portable folder contains the Python runtime and its license. Keep it intact.
