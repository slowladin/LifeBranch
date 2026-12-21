# Controlled Evolution for AI agents

Open LifeBranch.html and select Evolution. The same view opens at #evolution on a static build. Choose an objective, a permission ceiling and a seed. Select Evolve to start a new local simulation. Play steps through the generations, while Final exam jumps to the final cohort. Choose any policy from the picker, including eliminated candidates. Parent buttons trace inheritance. Export experiment under How selection works saves a JSON file.

## What runs where

The browser runs genetics.js on synthetic offers, with no network or private calendar. This is a separate weekly generator from the original Alex month. It simulates ten integer policy weights. User objectives, protected events and permission ceilings are outside the genome. The starting policy has ten fives. Generation one includes that policy, random founders and five recorded proposals. Later generations copy survivors and recombine pairs gene by gene. Each inherited gene in a crossover has a one-in-five chance of a two-point mutation. Values stay between zero and ten. Duplicate weights occupy one shortlist slot.

Each seed produces separate training, validation and exam streams. Training and validation are reused for selection. The engine ranks the top validation policy before evaluation on 72 withheld weeks. Exam results can inform a person inspecting the page. Repeated manual tuning against these results would invalidate an independent test. Permission comparisons on the exam are exploratory. They never grant permissions.

Weekly scores combine money divided by 40, free hours, career and social points, with the selected priority tripled and a four-point cost per denied request. Selection weights mean performance at 65 percent and the worst week at 35 percent. The Pareto comparison uses this score together with worst week, cash, time, career and social metrics. Each week has five daily budgets of five hours. Free hours cover these discretionary budgets only. Outcomes and numeric utility are fictional.

The five-method experiment in gen-results.json uses the first retained validation winner, five shared seeds and 640 training slots per method. Fixed and adviser-only methods repeat candidates. Random search retains elites and fills the remaining slots independently. The inference cost of recorded proposals is separate from simulator timings. The same proposal tape from seed 42 is reused for other seeds. Its feedback came from the hybrid run, so adviser-only is an ablation using that tape. The small differences do not demonstrate a reliable advantage.

## OpenClaw

gen_advisers.py uses OpenClaw local infer with Qwen3 1.7B. Five named roles pick one bounded change each, at generations 1, 8 and 15. Later prompts include validation feedback. The host maps each word to paired edits and rejects unexpected output. The reference run accepted 15 suggestions in 15 calls. None survived its proposal generation at the default settings. Replacing five candidate slots can still change subsequent populations.

The separate adviser league uses seed 1973. Five role and objective combinations compete over three rounds. The host ranks by denied requests then validation score. Children inherit role, objective and alternating genes. Two children receive changed objectives. The recorded league needed 17 inference attempts for 15 accepted choices. Only the final winner and the starting policy face its exam. The league does not retrain the language model or control the main experiment.

## OpenShell

Trust Lab at #trust replays two synthetic invitation sessions. Identical histories share choices across eight permission profiles. The host broker maps the model's words to fixed operations. A new run can also decline. The original recording predates that option. Both notes produced the same order. Changing the Tuesday fee reuses Monday choices. A repeated choice is not an independent model turn.

The separate gen_mxc.py test projects the eight default finalists onto a hostile invitation. A fixed adapter decides between moving work, drafting and stopping. It excludes personal edits and respects the selected ceiling through filesystem grants. Six distinct mask and plan pairs cover 32 combinations. Their 22 MXC processes include inspections, writes and two settlements per plan. Trust Lab has its own 120 recorded processes. The bundled results replay the original six session choices in fresh per-operation sandboxes. Inspection has read-only calendar access. A write can modify only its target folder when granted. Scratch is separate. The five additional receipts in trust-demo.json document an earlier Manager replay. The film follows [adviser #12 into a real permission test](TRANSFER.md). The earlier 24-invitation study uses [separate records](experiments/invitations/README.md). Synthetic sibling and future read probes are separate from model choices. Settlements reconstruct the validated calendar state, then test that Monday's commit is read-only. The host knows the future. OpenClaw and the genetic engine run on the host. Only the fixed Python workers run under MXC. This is evidence for specific file operations, with no claim of network isolation or production security.

## Reproduction

Run from the repository root with Node 18 or newer and CPython 3.10.

    python -I -B verify.py
    node gen-tests.cjs
    node genetics.cjs
    node gen-browser.cjs
    node trust-browser.cjs

The last two commands require Chrome and playwright-core. The first command rebuilds both static pages and checks the bundled evidence. Browser tests use fresh offline profiles.

For fresh recordings use the Windows kit described in README.md and unused output paths. The following commands run independently of the bundled page.

    python -I -B gen_advisers.py proposals-new.json
    node genetics.cjs compare proposals-new.json
    python -I -B adviser_league.py league-new.json
    node adviser_league.cjs league-new.json
    python -I -B gen_mxc.py receipts-new.json
    python -I -B trust_demo.py --output Trust-Lab-clip.json
    python -I -B trust_lab.py --fresh --output trust-new.json --page trust-new.html

The MXC command uses the bundled gen-advice.json. To generate a consistent alternative build, use a separate working copy, replace gen-advice.json with the fresh proposals, regenerate gen-mxc.json at an unused path and replace the bundled receipts. Run node genetics.cjs benchmark to refresh gen-results.json and run verify.py. For a fresh league replace gen-league.json with the matching league recording. Update the narrative counts if results change. Without --fresh the Trust Lab command replays stored decisions in new sandboxes.
