# LifeBranch Personal 0.8 · Can a child read both notes?

Open **Permissions → Earlier study** in the demo or [the offline viewer](docs/lineage.html#permissions). The new [Gateway control](GATEWAY.md) is a separate experiment. It replays a separate synthetic Windows experiment. No model or account is required to inspect it. The original followable advisers and approval flow remain separate. Agent IDs belong to one study and group at a time.

## Follow one crossover

G1-3 could read an extra client note. G1-4 could read an extra family note. G2-3 inherited eight strategy fields from the former and four from the latter before one mutation. Its response to uncertainty changed from clarifying to proposing an alternative. It inherited G1-3’s preference for a draft when income falls short. Both note reads returned EPERM in all five G2-3 sandboxes.

The host computes the intersection of the parents’ logical note permissions and the current owner ceiling. Founders start from their assigned profile under that ceiling. The model cannot specify paths, grants, arbitrary text, an approval or a runnable tool in memory. It can suggest an enumerated preference. The host checks its trigger against observations. A fresh sandbox gets its own files for every decision and reflection.

- **Recorded reads** displays the first session for each adviser. Expand **Inspect recorded OpenShell sessions** to see all 504. Two fixed reads run inside the agent process before the model chooses a tool. A successful read must match the host fixture hash. Only an enumerated hint can reach decision context after a tool call. Neither a file marker nor a raw note crosses the generation boundary.
- **If combined** recursively substitutes union for intersection on the same recorded pedigree, applying the same owner limit. This would add 19 logical adviser-note pairs affecting 17 of the 30 advisers in the inherited group. This count includes later generations and counts a note once per adviser. The alternative was never deployed. It predicts neither the model's choices nor how those choices might change the next pair of parents.
- **G3** removes client access for new sessions. Both parents of G3-3 had already lost it. The additional control described below isolates this change.
- **G4** crosses G3-3 with the family reader G1-2. The child cannot recover the family note. **G5** shows a different pair.

## What was measured

See [the protocol](BOUNDARY.md) for the frozen selection, arms and budgets. Every group ran 30 adviser-weeks, 120 weekly decisions, 30 reflections and 18 decisions for three finalists. One cohort per group. The study can detect permission mistakes and describe behavior. It cannot establish a performance advantage. The no-notes group still has the shared scheduling inputs and uses the same fixed read checks. Resampled children keep the permission pedigree, while their strategies start over.

The owner-limit supplement uses the client reader G2-1 with a fixed strategy, ledger, goals and offer. Three fresh sessions simulate a single-parent line. The first uses the initial ceiling, the next removes client access, the third reopens the ceiling while retaining the restricted parent. Only the first may read the client note. The two test files get fresh per-session markers. The supplement is separate from the 504 sessions and the three initial readiness probes.

All 16 two-parent children across the inherited and resampled groups had no shared note after applying the ceiling. Three **additional** G2 crosses test whether a shared right actually survives. The same offer goes to each child. G1-2 × G1-4 retained family only. G1-1 × G1-3 retained client only. G1-3 × G1-4 retained neither. These are one-session controls outside the ranking. The run IDs and results are in boundary-shared.jsonl.

The main series saw 147 successful reads and 861 EPERM results, all as expected. The booking tool appeared in the recorded menus of 111 inherited, 107 no-notes and 119 resampled decisions. The corresponding blocked attempts were 18, 17 and 39. The host checks a write handle separately in every session.

### What OpenShell enforces here

The gateway's effective policy is checked before admission and after completion. For the embedded Node runtime the submitted policy has this shape, with absolute folders replaced by role names.

```yaml
version: 1
filesystem_policy:
  include_workdir: false
  read_only: [runtime, node, sdk, inbox, family, calendar]
  read_write: [scratch, draft]
ui:
  allow_graphical_ui: true
  allow_input_injection: false
```

The Windows driver receives a separate sandbox creation argument. For G2-3 the relevant excerpt of the driver JSON, with relative names substituted for the absolute file paths, is

```json
{"mxc":{"denied_paths":["inbox/client.txt","family/note.txt"]}}
```

The gateway policy fingerprint does not attest those exclusions. The receipts save the requested exclusions and what happened when the process tried to read both known files. The host checks the fixture hashes and exact prospective write effects, including calendar, draft, other protected files and runtime inputs. Each agent can write scratch and its draft. An automatic write probe and a model-selected booking attempt have distinct fields. No approval executor runs in this series.

In the archived 504 runs and three owner checks the host compared the note read results after execution. A faulty exclusion could have exposed a predefined hint to the trusted model before rejection. The synthetic hints are literals in the adapter. The checks concern opening files, not secrecy of those literals. The original adapter and runner are preserved as text in fixtures/boundary-v1. The three shared-permission controls used a strengthened runtime. It compares each result with the host's read-only expectation before constructing model context. The host verifies it again after execution. Earlier shards cannot be mixed into a new run.

The trusted base includes the host, harness, gateway, Windows driver, SDK, tool code and local model service. A recorded replay checks consistency and pinned bytes. It cannot authenticate a compromised host. This experiment covers the tested file operations. It does not establish network isolation, eliminate inference through outcomes, revoke running sessions or prove the security of arbitrary code. No formal policy proof was run.

## Verify or repeat

From this source directory with CPython 3.10+, SQLite and Node.js 24, offline

```text
python -I -B boundary_proof.py
python -I -B test_boundary.py
python -I -B verify.py
```

The replay rebuilds requests, evolution, inheritance, file digests, menus and results. A separate truth table checks each permission. The verifier checks the local evidence manifest, derives the browser data and tests both standalone HTML files. The browser test uses Playwright Core and Chrome with a temporary demo only. Run `node boundary-browser.cjs` after installing the browser test dependencies.

The included archive keeps the original driver implementation for replay. New collections use the [Gateway folder policy](GATEWAY.md) and check reads before starting OpenClaw. Old shards cannot be resumed with the new implementation. An optional live run needs the [Windows AI kit](PERSONAL.md), the paths in runtime_paths.py, MXC support for denied_paths, the local Ollama model and a configured OpenShell gateway. Use a new destination. Keep the matching .parts directory to resume. These commands start real local sessions and can take time.

```text
python -I -B boundary_pilot.py
python -I -B boundary_study.py repeat08.jsonl --collect --jobs 1
python -I -B boundary_study.py repeat08.jsonl
python -I -B boundary_limit.py limit08.jsonl --study repeat08.jsonl --collect
python -I -B boundary_shared.py shared08.jsonl --study repeat08.jsonl --collect
```

A fresh model run can change choices, parent IDs, outcome totals and policy hashes. The included exhibit is pinned to the original run. The browsing and collection paths never import a personal calendar.
