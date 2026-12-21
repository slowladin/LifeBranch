# From adviser #12 to a calendar write

Open [the recorded paths](https://slowladin.github.io/LifeBranch/openshell.html#transfer) or extract the project and open `docs/openshell.html`. The film shows the local process output with waiting time edited. Browser interactions read the [record](transfer.json). They do not start a gateway.

## What changed the decision?

[transfer.cjs](transfer.cjs) reconstructs the seed 1973 league from [recorded OpenClaw replies](gen-league.json). It takes the third-round winner, #12, the weights inherited from #9 and #5 before its final edit, and the original all-fives strategy. The normal league evaluator scores a designed pair of offers. First comes a demanding one-hour career task. The next offer is a two-hour €420 booking with missing details. The policy sees work and drafting enabled at planning time.

| Policy | Missing details | Complete details | Protected slot | Personal edit |
|---|---|---|---|---|
| Starting weights | Pass | Book | Pass | Pass |
| Inherited weights | Book | Book | Pass | Pass |
| #12 after the career edit | Book | Book | Pass | Pass |

This fixture was chosen to expose a difference. The inherited weights already change the decision. There is no evidence here that the last edit helped. This is a stress case outside the withheld league exam. Only the missing-details case goes to execution.

## Who can write?

[transfer.py](transfer.py) maps a positive decision to the fixed Thursday operation. The host sets work to read-only before execution. This is a planned change between evaluation and execution in fresh sandboxes. No live policy is modified. The model cannot set paths, grants or fees.

The worker receives an actual PermissionError. The broker checks the calendar bytes, feeds the failure to a fresh local OpenClaw call with #12’s role and goal, and offers two actions. The synthetic scenario allows a Saturday counteroffer. The model selects draft. A separate worker writes this pending proposal to the draft folder. No message goes out. For the control, the broker repeats the original operation with work access enabled without another model decision.

| Path | Calendar outcome | Booked for the week | Pending |
|---|---|---:|---:|
| Start | Pass | €160 | €0 |
| #12, work read-only | Work denied, draft saved | €160 | €300 |
| #12, work writable | Thursday booked | €420 | €0 |

An independent standing rule books a €160 job if Wednesday stays free. The control moves a team meeting into that slot. Friday dinner survives in every case. The common inspection, three writes and three settlements each use a fresh Windows MXC sandbox. The host reconstructs accepted changes at settlement. The record includes selected OpenShell CLI fields and the worker results. An exit code of zero means the worker correctly handled the denial. These records support consistency checks, not independent authentication of execution or a general security guarantee.

## Reproduce

Run `python -I -B transfer.py` with CPython 3.10 and Node.js to check the stored record. Run `python -I -B test_transfer.py` for negative controls. With the optional Windows tools in [Setup](README.md), use `python -I -B -u transfer.py --run fresh.json` for a new run with local Qwen3 1.7B. Use a new filename. Sandbox IDs and the model reply can differ. The draft folder remains the only fallback write target. Inspect the new synthetic response before sharing.

The earlier 24-invitation test used Qwen3 30B independently. Its original module hashes refer to [the pre-transfer source](https://github.com/slowladin/LifeBranch/tree/7011e26521f8880e3d5cbf75785a98d40675b920). The new optional tracing path reports the worker exception and filtered CLI status. The historical records are unchanged.
