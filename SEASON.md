# LifeBranch Personal 0.7 · Evidence and limits

## Local weekly learning

Open Personal as described in PERSONAL.md. The optional weekly loop uses the event journal, no LLM, account, cloud, or external calendar access. It searches four sets of six local decision weights. A context is Monday to Wednesday or Thursday to Sunday, with or without displaced family time. Both the quick comparison and full Replay use the appropriate block.

Closing a week freezes the goals epoch, seen choices, previous switches, original adviser, numeric features, risk of worsening a goal shortfall, and comparison results. Open weeks wait until Monday according to the host date. The automatic option checks the local server from an open tab and catches up oldest first. Pause and manual close use the same path. A revision mismatch invalidates a request. Previously closed checks are immutable. Changes to goals or saved priorities discard pending training samples and prevent using prior epochs in the new search. A separately pinned weekly adviser continues to advise until the owner changes it. Change back to the goal default to resume learning under the new goals.

Eligible examples exclude blocked offers and duplicate slot/category/fee/displacement combinations within a week. Each example uses the ledger as known when the user made the decision. Earlier history entered after the first validation decision cannot train that week's proposal. Existing commitments may already include scheduled future work. This is an agreement test, not a reconstruction of what an owner knew before imported history.

The host searches up to 96 earlier choices from the preceding eight weeks. It needs at least four, including two in the proposed context. Donors are existing built-in strategies or previously verified weekly skills in that context known by the start of validation. Search considers an unchanged donor and adjacent one-coordinate mutations from 0 to 10. It changes one context only. Avoidance of worsening a shortfall precedes matching choices. The first matching candidate on a tie prefers no mutation. A newer qualified weekly donor takes precedence over an identical built-in block.

The fresh week must contain at least two unique eligible decisions. The candidate must improve agreement over its parent, equal or exceed Balanced, and recommend no acceptance that worsens a bound. Reject it if the parent or a built-in rule without such risk dominates its paired one-step gains on the two saved priorities (family and net by default). These comparisons hold the observed ledger fixed per decision. Use Replay for independent ledger paths. The review window lasts four weeks after the tested week. A new switch, a newer closed week or new goals invalidates an outstanding invitation. At most 104 closes per journal. The 1,200-event journal cap also applies. No auto-follow.

## Recorded OpenClaw test

The five-generation experiment and its exam remain frozen. See LINEAGE.md. The new pilot checks launch only. For the diagnostic the host borrowed the G5-1 proposal to inspect access on uncertain jobs. The donor encountered uncertainty. Its own behavior did not establish the benefit of this advice. G5-4 contributed two earlier lessons, traits and weights. The operator adds one proposed lesson without changing the model or permissions.

Four synthetic jobs × two tool orders × five variants produced 40 independently hosted sessions with OpenClaw, Qwen3 1.7B and Windows MXC. Each request allows eight model turns. The outcome is a simulated ledger after the proposed slot. Family hours start at 20, work and fees at zero. Both orders of the €190 case cannot reach the €200 target. An unanswered question earns zero.

| Variant | Goals met | Actual model calls |
|---|---:|---:|
| One added lesson | 6/8 | 19 |
| One random preference, fixed for the series | 2/8 | 21 |
| No added lesson | 6/8 | 17 |
| One horizon mutation | 5/8 | 18 |
| Same transfer input repeated | 6/8 | 19 |

There are four situations, not forty independent problems. The random rule was to decline uncertain offers. Only one of eight paired final decisions changed on removal, on the unreachable €190 case. The new experiment cannot establish a general advantage for inherited advice. The cases were fixed before collection. The illustrated denial was chosen after inspection. The host mapped the selected alternative to a synthetic time for the approval test.

## Scope of the permission check

Open Access → Inspect the linked receipts to compare the recorded booking attempt, executor and fresh-agent write probe. Expand Full file policies and hashes for every recorded file grant and the SHA-256 values of calendar/booking.txt. The agent starting hashes are computed from the known empty fixture. The executor starting hash comes from its own receipt. The host checks the actual final bytes against the expected values. The linked panel stays on this recorded three-sandbox example even when a new one-time approval starts another executor in the local demo.

The recorded weekday example links the original receipt to an exact proposal, including its selected slot. A scripted synthetic approval consumes a single-use ticket. A fresh executor receives the slot and the proposal identifier in a checked read-only input. It has write access to one disposable calendar directory and uses zero model calls. The executor binary writes the slot and the host independently checks the exact file set and bytes, including the input identifier. The host checks that the original calendar and the executor's fresh starting copy have identical bytes. A separate fresh agent runs after the test with the original effective file policy. These are independent temporary sandboxes. No sandbox mounts the owner's journal or calendar. The host, SDK source, model server and gateway are trusted. Filesystem tests do not establish network isolation.

In Demo-AI, approval is bound to the returned draft, current journal revision, random ticket and five-minute deadline. A declined, consumed, expired, changed or replaced ticket cannot be used. The recorded test includes a separate post-check. A new interactive approval checks the original receipt and executor, without starting a third agent. A new live agent may ask for clarification instead of returning a draft.

## Separate CPU study

Research displays locked aggregates of two offline Kaggle simulations. Each used 160 independent starts, 24 strategies per generation, selection on 96 validation weeks and one frozen champion per checkpoint evaluated on 384 unseen synthetic weeks. The first study includes eight-parameter and four-context 32-parameter strategies. The second tests a fresh four-context population with a mutation-only control on refreshed weeks. The simulator uses ordinal offer position, unlike Personal's weekday contexts. The first series explored refresh as a secondary comparison. The repeat fixed generation 128 as its main comparison. Each refresh uses a new set of 48 training weeks after eight generations and spends eight of the next 24 evaluations on incumbents. Intervals use a paired bootstrap by start. The results are about numerical search. They do not measure OpenClaw success rates or production reliability.

## Reproduce

Run `python -I -B season_proof.py` to validate the 40 receipts, linked executor, permission recheck and evidence assets against the supplied logs. Run `python -I -B test_season.py` for adversarial and journal tests. Run `python -I -B verify.py` with Node available for the full offline suite. The optional Playwright suite is `node season-browser.cjs`. Its --ai flag requires the local Windows AI kit and only touches disposable examples. Recorded receipts support consistency and replay checks, not remote attestation.
