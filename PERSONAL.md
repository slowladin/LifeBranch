# LifeBranch Personal 0.8

**LifeBranch — Controlled Agent Evolution**

Set the priorities that guide selection. Let scheduling strategies evolve under fixed permissions. Use Replay to inspect their decisions before choosing an adviser for your next offer.

## Start

**New in 0.8** · In the demo, open **Permissions** to examine a separate synthetic OpenClaw study. In the [Gateway control](GATEWAY.md), compare two pairs. With Demo-AI, run the selected child on a fixed synthetic offer. The [earlier study](PERMISSIONS.md) includes the hypothetical policy and G3 owner check. This view does not change your chosen adviser, journal format or application permissions. The new video covers all three experiments.

- **Windows portable** — extract the whole folder. Start LifeBranch-Personal.exe for a saved journal, or Demo.cmd for a disposable example. Keep the _internal directory beside the executable. The portable folder includes Python. It does not include NVIDIA drivers, OpenShell, OpenClaw, model weights, a gateway configuration or credentials.
- **From source** — run `python -I -B personal.py` with CPython 3.10+ and SQLite, or double-click LifeBranch-Personal.cmd on Windows where python is on PATH. Use `python -I -B personal.py --demo` for temporary sample data. The ordinary planner needs no API key or remote service.
- Keep the launcher open. It prints a private link to a loopback-only server and opens your browser. The link authorizes access to your journal. Do not send it to anyone. Ctrl+C in the launcher stops the service. Closing the browser alone leaves the service running. The app is for one trusted local user.

The first visit offers an empty blueprint and a temporary example. **Exit demo** discards the in-memory example. Starting explicitly with --demo keeps the entire session temporary. To switch to a persistent journal in that case, stop and start without --demo.

**Upgrading from 0.6 or earlier** — stop the previous launcher and back up personal.sqlite3 first. Personal 0.7 reads earlier journals. Older releases cannot read the weekly events. Keep your backup for downgrades and run one version per journal.

## Try the weekly update

1. In a fresh temporary demo go to **Evolution → Try two finished weeks**. This appends eight fictional passes on dinner shifts over two completed weeks. A skill from Family can help Balanced only on Thursday through Sunday offers with a family conflict. Look at the earlier choices and the four fresh ones. The comparison measures agreement with those decisions.
2. Select **Review Week 2 → Follow this version**. A new adviser starts with your actual ledger. Try a new Thursday dinner shift and compare it with Monday. **Branches** can take you back. The temporary example does not touch a saved journal.
3. For ongoing use choose **Enable weekly checks** or close a finished week manually under **Evolution**. The computer date decides when a week is over. Automatic checks run while the local page is open, including a catch-up after reopening. They pause during Replay, dialogs and pending decisions. No OS task or model is launched. The candidate must pass a new check and receive your confirmation. A changed goal starts a fresh learning period. Previously pinned versions remain pinned until you switch.
4. On **Today → Access** in Demo-AI, **Run a new sandbox session** can return a draft, a question or a refusal. Only a draft can be approved. Alternatively **Review recorded draft** verifies the bundled synthetic receipt and requests new approval for a separate, temporary executor. It never writes to the journal or your calendar. This is separate from the editable booking example.

The public exhibit is a recording with local interactive comparisons. The weekly feature learns numerical preferences. Ask OpenClaw uses context-specific weights for a weekly version. Only a followed recorded agent uses its frozen textual memory. See SEASON.md for precise scope and checks.

## Follow an OpenClaw descendant

1. Choose **Evolution → Play generations**. Each column represents one synthetic week. Select a node, inspect its two possible parents, inherited experience and tool calls, or pin it to compare with a second node. Generation three changes the owner's priorities. Open **Would you keep the training leader?** for the test results.
2. To compare the fifth generation on your own terms, open **Replay → My priorities**. Choose an example or enter decisions, review the limits and select **See results → Compare generation five**. The cohort has its own frontier, distinct from the larger Replay search. Inspect the overall leader too. A tied score can conceal different behavior.
3. Use **Follow** and confirm. Personal adds a checked snapshot from the recorded population to your journal. A strategy starts at your actual balance with your existing commitments. The earlier moves are a shared prefix. It receives no real bookings or new permissions. To restore the preceding selection use **Branches → Back to …**. Saved preferences are separate from draft priorities. The input rows in Replay remain in this tab after following a descendant.
4. On **Today**, compare an offer. The local calculation and historical paths use six weights. With an installed Windows AI kit, **Ask OpenClaw** uses the descendant's weights, traits and conditional memory in a new OpenShell session. It receives numeric outcomes, category, limits, currency and signals without an adviser vote, title, slot or calendar file. The file opened by the reservation tool is a disposable read-only test file. A draft means a suggestion to accept, a decline means pass and an owner question means clarify. No booking or message is sent. **Save receipt** keeps the numeric context and a local key linking that opinion to the matching decision, separate from the local rule. The optional booking demonstration below uses a different, explicit approval workflow.

The browser exhibit is recorded. Open docs/lineage.html in the source distribution or Explore-generations.html in the Windows folder to inspect it offline. The Personal app loads the same recorded selection and supports switching. For fresh synthetic populations and the exact study protocol see [LINEAGE.md](LINEAGE.md). The optional owner experiment uses extra fees per fictional week, while the app uses your monthly income. No background training occurs.

## From replay to a real tool call on fictional data

Start **Demo.cmd** or run `python -I -B personal.py --demo`. For live inference use **Demo-AI.cmd** or **With-AI.cmd --demo** with the Windows setup below. Otherwise follow the same steps up to the preview and open the recorded runs. No sign-in or model is required for those.

1. Choose **Replay**, enable the five-hour weekly learning minimum and click **Try a fictional month → See results**. Choose the third point and **Follow Trial 1.3** in the reference example. It is a second-generation alternative, not the top-ranked result. Following changes your lead and preferences while preserving the original decisions.
2. On **Today**, click **Try a synthetic booking**. The €150 job displaces two family hours. In the reference example Balanced would pass and Trial 1.3 suggests accepting. A saved 21-hour family minimum would block this drop from 22 to 20 hours even if the strategy likes the offer. Your own profile, other commitments and the date can change the result.
3. **Compare inherited rules** shows three recorded offers and the control. Expand any row for its tools and policy evidence. **See owner approval** opens a separate four-session example. **First comparison** shows the earlier three identical proposals. **Explore recorded runs** preserves the 0.4 experiment with a fixed hint.

### Live trials

Use invented details only. Local Ollama receives the title, slot, goals and comparison for the selected offer. Raw calendar files, other events, account credentials and the journal are excluded. The normal saved journal has no reservation endpoint.

- OpenClaw chooses from a bounded menu for up to eight model calls. Goals and comparison are prerequisites for an outcome. Inspecting access is optional. Only the exact proposed slot has a tool. An overlap, protected limit or worsening a saved goal beyond its bound disables the reservation tool and approval. A private draft may still be kept for inspection.
- On a denied write the tool returns EPERM or EACCES from the disposable calendar. The model can ask for clarification, prepare a draft or stop. Only after a completed denial does the host request a structured lesson in a fresh read-only session. OpenClaw sees tool names, results and adviser choice. The host checks the source, trigger, scope and preferred action. Failure to generate a valid rule leaves the original outcome intact.
- Use **Try rule on a new offer** and **Test on new offer** to replace the first approval option. The slot and at least one of the price, category or family cost must differ. A child uses the same scheduling genes and filesystem grants. A rule is a conditional hint. It cannot change tools, grant access, or become the default adviser. A new trial is possible even for a hypothesis that failed an offline comparison.
- Only a verified eligible draft offers approval. The ticket expires after five minutes, a replacement run or a journal change. Approval consumes the ticket. A separate executor without inference writes host-selected bytes in a fresh writable calendar directory containing one slot file. After checking effective policy and bytes, Personal records acceptance with the receipts in the temporary example. No external calendar or message changes. Closing the window after confirmation does not cancel the executor.
- The Windows host, tools, local inference endpoint and OpenShell installation are trusted. Policy checks cover actual filesystem grants before and after each run, canaries and final contents. They do not prove continuous enforcement, network isolation or signed provenance.

### Reproduce the comparison

Run `python -I -B test_personal_transfer.py` and `python -I -B test_booking.py` for offline checks. The archived results in transfer-study.json and selection-study.json use a fixed synthetic replay and separate selection and test offers. The proxy favors eligible drafts on recommended jobs, clarification otherwise. A candidate must improve matches, completions or denials without regressing on the others. Ties with the baseline do not qualify. Only a selected candidate is eligible for confirmation on new cases. All arms are recorded for transparency. Nothing is installed automatically.

With the kit installed, choose fresh output names. Run `python -I -B transfer_study.py fresh.json` for a new set of proposals and paired comparisons. Run `python -I -B order_study.py order.json` on the bundled histories, then `python -I -B selection_study.py order.json results.json` to compare distinct rules. All three categorical option lists reverse together. A historical mapping of six receipts predates the task digest and is pinned by checksum. New order runs include the digest. Local model output may differ. These tests are small and exploratory.

## Choose a goal and compare trade-offs

In **Replay**, the default **My priorities** mode lets you choose any two distinct objectives. Increase family time, net fees, study or rest, or decrease work. The first is maximized (or minimized for work). Equal results are settled by the second. There is no conversion between euros and hours in this ranking.

1. For the reference result start a fresh **Demo.cmd** or **Demo-AI.cmd**. In Replay choose **Try a fictional month**, then **See results**. The fixed sample covers 24 November through 21 December 2026 on computers past that date. Earlier systems use the preceding 28 days. It uses the active profile. Your own goals may produce different results.
2. With the example's €4,090 recurring income, choose family first and net fees second. Keep the €4,000 minimum and 40-hour work cap. **Family** leads. Its +8 hours are relative to the recurring calendar, +24 hours relative to the fictional choices. The frontier includes 4 different pairs. Compare any dot or table row. Other metrics are visible and do not break a tie. A selected alternative joins the tree. Open **Inspect** on a disagreement to request an optional local OpenClaw opinion.
3. Choose **Adjust priorities**, check the 5-hour weekly study minimum and run again. **Balanced** leads. Family only studies 3 hours per week. Balanced spends €120 over the replay period. Its lowest month is €4,000 after the recurring income. Swap the two objectives to rank by fees first. If nothing meets all limits the app displays a failed example and offers no automatic exception.
4. Save priorities to flag gaps on future comparisons. Following a point also saves the priorities and pins the strategy even if it is the current default. Your historical settings and candidate results are local. Only the chosen rule and summary cross into the journal, never the alternative balance. **Goals** can clear or change these priorities. Editing the blueprint clears the preference settings. Future offers are evaluated by the selected rule. Minimums filter historical paths and warn about shortfalls on new offers. They cannot guarantee future outcomes. Calendar conflicts, the profile work cap, cut-off and reserve continue to block unsafe offers.

### Reading a frontier

For six or more optional offers across three or more dates, the search breeds 128 candidates per generation over 16 generations. It uses the earlier dates, excluding the last quarter of scheduled days rounded down with a minimum of one day. It ranks candidate outcomes by Pareto layers and draws parents from up to 64 rules. Existing and active rules join the comparison. Shorter histories only compare existing rules. Generated candidates include random founders, random additions and offspring. Swapping the two goals or adjusting Replay thresholds leaves the candidate pool unchanged for the same profile and history.

The host simulates each rule from its own preceding choices. It applies the selected minimums to every touched calendar month or Monday-based week, including empty and partial periods with their full recurring baseline. The optional Replay cap can tighten the work threshold used to select paths. It cannot loosen the profile cap. Unknown amounts disable a financial ranking or a required income check. Time-only comparisons can still run with unknown money treated as zero and incomplete reserve information.

The chart shows the nondominated pairs among **tested feasible strategies**. It compares the full history, including training dates. No claim of global optimality, future success or crossover advantage follows. A point is dominated if another feasible rule is as good in both objectives and strictly better in at least one. Equal coordinates share a representative, preferring an existing strategy. Other existing strategies tied on the frontier can be followed from the table. The chart connects discrete outcomes as a visual guide. Intermediate points are not offers. All simulated decisions use the profile's planning rules. The owner chooses which outcomes to compare.

## Replay a past month

Open **Replay** after setting goals or starting the demo. Try **Try a fictional month** for a 28-day example using your current baseline. This example adjusts family displacement and accepted activities to the available time. Its amounts are fictional whole units in your chosen currency.

1. Choose last month, the last seven or 90 days, or enter two dates and press **Apply dates**. The allowed range is 1–93 past days. Pick one source. **Use my journal** loads decisions and the latest weekly busy snapshots for that period. It carries earlier accepted decisions into the opening balance, work cap and goals. **Import .ics** and **Add a decision** start from your current recurring baseline alone. Changing the range or loading another source replaces the draft with confirmation.
2. Calendar blocks start protected. Open **Edit** and mark activities that could have been declined as work, family, learning or rest. Confirm what actually happened. Check **Apply ... to all** only for identical occurrences of one series. Add missed opportunities manually as Passed. Fixed events only protect a time interval. Include routine hours in the profile. Avoid counting them twice. Use Ignore for duplicates. Enter 0 for unpaid, a negative fee for a cost or leave an unknown amount blank. Missing fees disable net totals, enter scoring as zero and make cash checks incomplete.
3. Use **My priorities** as described above, or choose **Learn from me** to fit recorded choices or **Help me change** to fit a goal score. Select **Run Replay**. Pause, scrub, select a branch or jump to **See results**. Compare optional net fees and time by path. Family Δ measures additional minutes less the family time displaced. Changes are relative to the recurring baseline. Direct effects in **Key decisions** exclude downstream consequences. Open **Inspect** for the selected branch. A verified local AI review is optional when fees through the decision are known.
4. Following a new trial saves the strategy, ancestry, scores, test split dates, source category and missing-fee flag with your selection. Only a host-produced rule tied to this revision can be adopted. Another run, a changed journal or one hour since calculation requires recalculation. History and balances are preserved. Selecting a built-in adviser saves the switch only. **Edit inputs** keeps the draft. Reloading, clearing Replay or updating the journal discards the active draft. The review dialog can be closed while its bounded task finishes.

### Assumptions and limits

The simulation uses present-day goals on every date. It assumes all fixed commitments were known ahead of time. Optional offers arrive in scheduled order, with ties in input order. The calendar usually cannot tell us when an invitation arrived or which offers were missed. Each strategy sees the same sequence and its own earlier choices. Actual choices that exceed today's limits can remain in Reality and are excluded from training. Overlapping accepted activities and overdrawn time budgets need correction before replay. Partial weeks and months retain the full recurring baseline.

In **Learn from me** and **Help me change**, the search needs at least six feasible decisions across at least three dates. Boundaries are frozen from scheduled dates before filtering. Three suitable calendar months form training, validation and test periods. Otherwise a chronological split approximates 50%, 25%, 25% of dates. Whole days stay together. At least two training, one validation and two test choices must remain eligible. Only training data seeds and ranks 2,048 proposals across 16 generations. Validation selects among the best 64. The final slice compares the winner with Balanced. One-step tests start each decision from Reality's preceding choices. The retrospective tree applies the selected rule from the beginning and includes training events. Repeated trials reuse history.

Learn from me scores one point per match. Help me change rewards family, study and rest minutes plus net income converted at one hour per 1/120 of the target (rounded down with a 10-unit minimum). Progress up to income, family and study targets counts fourfold. The preferred category counts twice and work costs two points per minute. Passing scores zero. The weights and conversion are design assumptions. The result cannot establish an improvement in wellbeing or a causal advantage for crossover.

Replay supports 250 optional decisions and 650 total submitted rows. Calendar files are limited to 1 MB and 500 expanded daily segments. Local civil time, daily and weekly recurrences and EXDATE are supported. Export expanded events for other recurrence types or overrides. Midnight and all-day segments are fixed unless ignored. Labels remain in the browser. The loopback server receives only intervals, categories, numeric assumptions, outcomes and source type. The weekly watcher pauses on Replay. OpenClaw receives a numeric comparison on one branch, including votes computed on that branch's context. A review does not modify the replay or enter the journal. Calendar file access, model inference, selection and Follow are separate steps.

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

**Ask OpenClaw** is explicit. For extraction this stages only the note you choose to submit, the task type and the reference date. For a comparison this stages numeric limits, votes, strategy, category and outcomes. For this review the title, actual calendar file, other events and Telegram credentials never enter the sandbox. The embedded OpenClaw Agent runs inside a new OpenShell MXC sandbox, reads goals, compares both outcomes, evaluates the strongest inherited priority and writes a private draft. For a rest-oriented strategy the margin is the remaining work allowance. The owner selects the actual outcome. Reply templates are prepared locally and never sent.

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
python -I -B test_replay.py
python -I -B test_frontier.py
node test-replay-calendar.cjs
python -I -B test_personal_restart.py
node personal-browser.cjs
node replay-browser.cjs
node frontier-browser.cjs
node booking-browser.cjs
python -I -B check_personal_ai.py
node personal-browser.cjs --ai
node replay-browser.cjs --ai
node frontier-browser.cjs --ai
node booking-browser.cjs --ai
```

The last five commands perform live sessions. To build the Windows portable folder use a clean CPython 3.10 installation with PyInstaller 6.11 and run `python -I -B pack_personal.py path-to-new-output`. The app is unsigned. The portable folder contains the Python runtime and its license. Keep it intact.
