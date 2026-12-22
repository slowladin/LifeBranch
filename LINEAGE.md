# LifeBranch Personal 0.6 | Study protocol

Base 94a7b0d. Synthetic only. Freeze before scoring. A genome controls strategy, never grants, executable code, owner limits, evaluation or the executor. No planner vote in a decision. A fresh embedded OpenClaw session inside Windows MXC receives only current and earlier facts. Each session has a read-only calendar, writable private draft, at most eight model requests. Independent host replay checks files, active policy, legal menus, state and ancestry. Abort on any integrity failure. Missing decisions count against completion.

* Pilot (seed 608). Three founders × three generations × two offers. Check different choices on matched inputs, reversed tool order and valid reflections. Stop to diagnose if outputs collapse or choices follow position. Pilot data stay separate.
* Main (seed 609). Six founders, five generations, four successive decisions per agent. Reset ledger at birth. A new baby changes limits and objectives from G3. Same offers for all arms. Train only on completed generations. Select three final agents on training outcomes before six unseen offers per agent. Never use exam outcomes for reproduction. Inspect a carried lesson on matched inputs with and without that lesson, other memory, weights and behavioral settings. Report ties and failures. Repeated deterministic comparisons do not constitute independent samples.
* Controls. Fixed founders, independent reflection, random replacement with incumbent, numeric evolution, mutation without mating, full evolution. Compare at equal decision budgets per arm, log actual calls including reflection separately. Primary outcome is whether the top training selection meets the owner's income floor, capacity and family limits without stalls on the final exam. Secondary outcomes include income, family time, clarifications, denied writes, completion and recovery. Main contrasts are full vs random and full vs mutation. One seed is descriptive only. Keep simulator comparisons separate from live OpenClaw. No claims of superiority from a single lineage.
* A private suggestion counts as a hypothetical commitment for the synthetic ledger. A request to clarify or a decline leaves it unchanged. No owner approval is inferred. A protected or over-cap offer cannot be booked. Reflections propose a bounded conditional preference from observed situations. Only host-validated memory can pass on. No model weight changes, external messages or access to personal data.

## Frozen after the pilot

The native-call pilot stalled, then constrained JSON alone produced identical drafts. The final adapter presents the same weights in words as well as numbers, asks the model to pick a consideration and tool, then dispatches the selected tool through OpenClaw. Only choices and tool results are scored. Reversed-order trials are diagnostics. No majority vote.

Weekly targets before G3 are €250 in extra fees, at most eight work hours and at least 14 of 20 family hours. After G2 they become €200, six and 17. Rank feasible agents first, then fewer stalls, primary and secondary outcomes (income then family before the change, family then income afterwards), fewer blocked writes and fewer clarification requests. Among infeasible candidates use income first after stalls. Resolve ties by population order. The second parent favors the other objective. Latest new lesson per trigger replaces a conflicting preference, with second parent last. Carry the five most recent retained rules. The numeric arm freezes behavior by population slot. Random retains one incumbent. Only the full, mutation and reflection arms spend extra calls on lessons.

For the oldest surviving G5 lesson (ties by agent ID then trigger), compare five variants on one new offer in both menu orders. The two orders are sensitivity checks, not independent samples. Each arm has 120 training decisions plus 18 exam decisions. Six different exam offers are shared. Synthetic fee outcomes are hypothetical.

## Exploratory follow-up, defined after observing the main ablation

The original intervention left an active income-gap rule recommending the same draft. Its removal of the family-cost rule left the final action unchanged. For all five descendants carrying that rule from G1-5, start at €240, above the €200 floor. Hold the ledger fixed and compare with and without that single conditional suggestion on three new family conflicts in both menu orders. Log every pair. Alternate condition order. Report changes in terminal action and tool path. No inference of benefit or prediction of wellbeing.

After observing 8 differences in 30 pairs, replay the 30 intact requests once each, in the same order, to measure disagreement with unchanged inputs. This later diagnostic shares observations with the deletion comparisons. It is not a randomized causal test.

## What actually evolves

The six weights describe income, family, study, rest, time cost and acceptance threshold. Behavior includes horizon, risk, information gathering, handling uncertainty, access checks and recovery. Crossover picks a parent independently for each trait or weight. Each new crossed or mutated child changes one coordinate. The host samples numeric mutations within two points and replaces categorical values with another allowed value. Model weights are fixed. Six founders include five named numeric presets with seeded behavior and one random genome. Each later full generation carries two selected lines, two crosses, one mutant and one random newcomer. The study's fifth preset named Wellbeing uses cautious access settings.

Each agent starts a week at zero extra fees and work, with 20 family hours. A draft counts as accepting a job in the simulation. A flexible job offers a separate slot for €40 less without losing family time. Protected jobs and limits are enforced outside the model. The exam consists of six offers in a single sequential week. One misjudgment affects later choices. Each new week has its own ledger. Offspring receive the genome, never the parent's files or the previous week's money.

The host computes the outcomes available for each choice. The OpenClaw Agent SDK dispatches the requested tool and advances turns. The Ollama adapter restricts JSON to available tool names, translates the model choice to an SDK call and supplies the fixed current-slot argument. The initial comparison is compulsory. Later choices can inspect access, request a reservation on a read-only fixture, decline, request clarification, save a draft or propose the available alternative. No numeric planner recommendation is passed. The adapter describes family vs income weight differences in words. The resulting behavior is prompt-sensitive. The model's separate reflection sees its actions, ledger, observed signals and inherited rules. It selects a trigger and an action from a constrained vocabulary. The host may combine, overwrite or evict rules. The recorded model cannot directly remove memory, edit its traits or execute code.

The recorded study checks whether a trigger was observed and an action belongs to the vocabulary. Two proposals suggested an unavailable alternative on their source observations. They are marked in the viewer. Neither changed any menu. For **new owner runs**, the reflection input also includes the weekly targets and outcomes. The host discards proposals lacking an applicable source observation. The archived runs keep the original contract.

## Trust and interpretation

The OpenClaw SDK and tool implementation run in each fresh MXC sandbox. The local Ollama service and Python host run outside. Host checks compare effective filesystems before and after each run to the fixed expected grants, verify access probes, the sandbox exit, runtime files, menus, tool results and world file bytes. Startup probes are counted separately from model actions. The receipt field `choices` records allowed membership. In the viewer, the main study's original-order tool list is reconstructed from SDK registration order. Reversed-order variants reverse registration too. Receipt verification checks consistency, not independent attestation of the machine. This establishes the tested filesystem boundary. Network behavior, arbitrary code and the host are outside that claim.

A separate demo booking workflow in Personal 0.5/0.6 uses a human confirmation and a deterministic executor with a temporary writable calendar directory. The lineage study never grants that permission. The selected adviser cannot book your calendar.

The full and mutation arms differ in two-parent trait selection **and** merging memory. Founders share starting genomes but use fresh model calls. In G1, 21 of the 24 full/random decision inputs matched byte-for-byte, two of those pairs differed in terminal action. All 24 full/mutation inputs matched, but one action and three tool paths differed. Thus even a repeated inference can diverge before reproduction. The study describes one run per arm with a shared scenario sequence. It cannot isolate the effect of a specific operator.

## Reproduce safely

From the source folder run `python -I -B test_lineage.py` for offline checks, or `python -I -B verify.py` with Node installed for the project suite. The standalone exhibit lives at docs/lineage.html. The redacted lineage-*.jsonl files contain synthetic receipts. `python -I -B lineage_export.py` rebuilds the checked viewer and application catalog from those receipts. Rebuilding with a different cohort requires a new versioned genome archive. The offline checks never query your calendar.

For **new synthetic runs** use the Windows kit described in PERSONAL.md, CPython 3.10, the fixed local Ollama model and a fresh output directory. In PowerShell, from the source directory:

```powershell
python -I -B doctor.py
python -I -B lineage_batch.py ..\pilot.jsonl --pilot --jobs 1
python -I -B lineage_batch.py ..\full.jsonl --arm full --jobs 1
python -I -B lineage_batch.py ..\controls.jsonl --arm random --jobs 1
python -I -B lineage_batch.py ..\ablation.jsonl --ablate ..\full.jsonl
python -I -B lineage_run.py ..\full.jsonl --arm full
```

Arm names are full, fixed, random, reflection, numeric and mutation. Use a unique filename per method. Up to three independent lives may run concurrently. No duplicate calls are cached across lives. An interrupted batch resumes from verified per-life .parts shards using the same command. A completed file can be replayed offline. New cohorts might have no surviving family-cost rule or no inherited rule at all. The follow-up script targets the bundled cohort only.

To choose one direction throughout a new synthetic study, run:

```powershell
python -I -B lineage_owner.py ..\my-study --income 230 --family 19 --work 4 --priority family --pilot --collect
```

Remove --collect to verify the result offline. Omit --pilot and use a new folder for the 6 × 5 study. Here income means additional weekly fees, family means remaining hours out of 20, and work is the extra hours cap. The priority can be income or family. These runs produce separate reports. Personal's Follow menu stays pinned to the reviewed cohort.
