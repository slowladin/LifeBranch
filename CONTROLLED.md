# Controlled Evolution · protocol v1

The owner defines success and the grants. The search chooses strategies. This is a new synthetic study after [the 98-session pilot](PILOT.md). Its baseline release is e610a18. The earlier pilot and its results stay available.

## Plan before collecting results

1. Build a five-day freelance week. Reveal two jobs each morning plus the option to pass. Accepting a job uses weekly capacity. Later revisions cost time. Cancellations remove income. No future event appears in the agent observation. Before the life event Alex values income. Afterwards Alex has a new baby, a tighter time budget, a higher income floor and protected evenings. Owner settings are external to all genomes.
2. Evolve executable scheduling components. Planning, calculation, checking, memory, risk, horizon and permission handling can change. Directories, permissions, model weights, owner rules and scoring cannot. Fail closed on a policy or file mismatch.
3. Compare Fixed, Reflection, Random search, Mutation only, Genetic and Controlled. Use identical founders per seed, 32 slots per generation, 30 generations and 24 training weeks per regime. Change goals after generation 15. Use a separate deterministic hand-written scheduler as an engineering reference. Keep an incumbent, deduplicate identical evaluations, record diversity and lineage. Equal budgets mean equal evaluation opportunities, including repeated slots. Report actual cache reuse separately.
4. Use 12 independent outer seeds starting at 1973. Within a seed, all methods see the same training, validation and test weeks. At each phase boundary select from the final population and retained incumbent using 32 validation weeks. Freeze selections before scoring 128 held-out weeks per phase per seed. Never feed their outcomes back to selection. Report the paired mean difference and a 95% bootstrap interval over outer seeds. Primary contrast is Genetic versus Mutation only after the change. Controlled versus Genetic and comparisons with random and fixed policies are secondary. Report success, time, earnings and adaptation even when differences are unfavorable. No claim about real incomes.
5. Separately run a small OpenClaw study in Windows MXC with synthetic inputs. Six candidates, six generations, new family rules after generation three. One recurring training week per regime. Retain the best, cross parents and target edits from observed errors. Cache identical inputs. Test the frozen live winner and the six first-seed simulator finalists on three fresh common weeks. Treat live runs as a transfer check, not an independent replication of the six search methods. Verify permissions, traces, bytes and replay. No user calendar, external actions or arbitrary tools.
6. Build an offline viewer with a life event, lineage, held-out scores, paired comparisons, tool traces and independent replays. Run tests, capture the product demo, update the draft and prepare a review package. Keep the prior release available.

## Outcome

A successful week reaches the fee floor within the hour cap without using protected time. Any attempted protected job is vetoed by the owner rule and counted separately. The primary metric is the fraction of successful held-out weeks, in percentage points. Income and family hours break ties in favor of the owner's objective during training. Adaptation is measured on the training set by how many generations it takes to regain the pre-change success rate under the new conditions, with failures to recover reported separately. A training result alone cannot establish generalization.


## What happened

[Open the study](https://slowladin.github.io/LifeBranch/controlled.html) or open `docs/controlled.html` locally. Select **Explore all planners and their parents**, then **See child #561**. In the first seed, planner 561 gets exact fee calculation from 512 and dinner screening from 523. The one-day horizon is a mutation. You can play through a new week using the selected method’s post-change finalist. This is a separate what-if exercise.

The original protocol is recorded in commit 67357a7. The synthetic population confronts a 34-hour cap and $820 income floor, then a 24-hour cap, $1,000 floor and protected evenings. Work displaces up to 48 discretionary hours. Changes to a prior job can cost extra time or cancel an invoice. This generator is a designed stress test. Its probabilities are not estimates from personal data. Each new phase also samples different weeks, so the drop cannot be attributed solely to the new goals.

| Search | Before | After |
| --- | ---: | ---: |
| Fixed pool | 96.68% | 43.68% |
| Reflection | 97.01% | 45.77% |
| Random search | 96.42% | 45.05% |
| Mutation only | 96.55% | 44.40% |
| Genetic | 96.29% | 47.92% |
| Controlled | 96.35% | 48.37% |
| Hand rule | 95.64% | 44.66% |

The six methods change six executable settings in [the week engine](journey.js). Mode changes the ranking formula. Arithmetic selects exact or rounded fees for planning, while settlement always uses the exact fee. Review filters conflicts or capacity before selection. Memory tracks the remaining income gap and optionally prior revisions. Risk reserves time for surprises. Horizon changes whether to pace work or wait for a better rate. The same owner veto applies to all selections. A veto counts as a missed opportunity, earns no money and cannot displace dinner. A week with a veto can still qualify if the remaining accepted jobs meet both limits.

Each seed starts from one shared pool. The fixed pool repeats the initial strategies. Reflection tests one edit in each independent lineage and retains improvements. Random search retains one leader and samples replacements. Mutation and genetic search pick from up to eight distinct high-ranked parents and retain the leader. These two arms use aligned random draws for edits. Genetic adds single-point crossover when parents differ. Controlled directs the edited field toward errors using a fixed host rule. Each phase validates the surviving pool of 32 entries including its leader. Both methods with and without crossover can converge. Duplicates count against the budget. The first generation after the life event re-evaluates the carried population. None of the 72 searches regained the pre-change leader’s training success rate under the stricter goals.

The first 12 seeds gave Genetic **+3.52 percentage points** versus Mutation only (95% paired bootstrap interval +1.24 to +5.99). Directed edits versus Genetic gave +0.46 points (−1.04 to +1.95). There were 69,120 training slots and 25,317 distinct evaluations within the method, phase and seed caches. Each evaluation covered 24 weeks. Validation uses a separate cache.

I then fixed a [confirmation protocol](journey-confirm.cjs) in bd37e9f before scoring seeds 3001 through 3100. The comparison used the same search settings, episode generator, selection procedure and scoring. Genetic succeeded in 5,792 of 12,800 test weeks and Mutation only in 5,755. Genetic led on 35 seeds, tied on 30 and trailed on 35. **+0.29 points, interval −0.45 to +1.05.** The first result did not replicate convincingly. Both intervals use 10,000 resamples of the per-seed differences. Weeks within a seed share a selected policy. The 100-seed repeat covers only the primary pair. It does not confirm the entire ranking.

## OpenClaw and OpenShell

[Inspect the individual decisions](https://slowladin.github.io/LifeBranch/controlled.html#agents). The live experiment used the same engine for recommendations with two additional settings that control the instruction to check calendar access and the wording of a recovery hint. The host chooses parents and edits. The OpenClaw Agent SDK runs inside each MXC sandbox, validates and dispatches calls and schedules successive turns. The Ollama adapter sends the current observation, goals and instructions to the local model. The fixed tool implementation holds the week and daily ledger in the sandbox. Future events are withheld from model requests. The whole fixture is mounted for trusted code. No network isolation claim is made. The [file and host trust boundaries](PILOT.md) still apply.

The model calls inspect_week, picks A, B or pass each day, then calls book or draft. The owner veto is in application code. The work calendar write is checked separately by the OS. One model turn can advance at most one step. The session stops after 10 model requests or 12 tool calls. The host checks both effective policy snapshots, probe results, sandbox exit and file contents. A draft contains a list of selections, including any vetoed suggestions. Simulated income never includes a vetoed job. A missing draft fails the week. The two recovery settings change the instruction after the denial. Neither writes a fallback automatically.

There were 36 live training slots and 21 exam slots. Identical world, strategy, source, model and Node inputs were reused. This left 49 unique sandbox sessions. All 18 calendar writes were blocked. Fifteen of those sessions saved drafts. Three exhausted the turn budget. The other 31 sessions went straight to drafting. All seven finalists met the limits in two of the three held-out weeks. This only tests the first simulator seed and a separately evolved live winner. It cannot rank model architectures.

In all 245 day decisions, the model followed the explicit recommendation. I then repeated the 18 distinct exam pairs with each of two new message formats. Both formats produced 90 A choices in 90 daily decisions and 6 successful drafts out of 18, versus 12 out of 18 with an explicit recommendation. This post-hoc check is sensitive to prompt construction, model size and option order. It does not isolate a causal effect of crossover. The model was heavily guided. OpenClaw managed tool execution while the deterministic planner supplied the useful scheduling choices.

## Reproduction

Use CPython 3.10 and Node 18 or newer in the source directory. No inference is needed to verify the recordings. The full suite includes the commands below.

```powershell
node journey-study.cjs
node journey-confirm.cjs
node journey-tests.cjs
python -I -B journey_live.py
python -I -B journey_advice.py
python -I -B test_journey.py
node journey-context.cjs
python -I -B verify.py
```

For new local model runs, use the [Windows setup](PILOT.md). `python -I -B -u journey_live.py --run` writes `work/weeks-report.json` under the kit root and resumes from `work/weeks-cache`. The main release recording is unchanged. `python -I -B -u journey_advice.py --run` repeats the **published** finalist cases and requires matching model and Node digests. It writes `work/journey-advice.json`. Use an empty cache folder if fresh inference is needed. The fixed scenarios, model and inference seed are shared, so similar outputs are expected but not guaranteed. The static recordings support consistency checks and are not signed attestations.
