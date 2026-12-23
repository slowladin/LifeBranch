# LifeBranch — Controlled Agent Evolution

**Would you trade dinner with your family for €240?** Two versions of an OpenClaw agent picked the same €200 alternative. One tried to book the original shift first. LifeBranch lets you inspect the difference before choosing an adviser.

[**Try one offer · 45 sec**](https://slowladin.github.io/LifeBranch/try.html) · [Watch the film · 2 min](https://slowladin.github.io/LifeBranch/demo.html) · [Explore five generations](https://slowladin.github.io/LifeBranch/)

Open [docs/try.html](docs/try.html) offline. Compare the tool calls, then switch to **New run with .ics**. A separate exporter turns one approved draft into a downloadable sample. The browser replays recorded sessions and verifies the file locally. [Check the receipts or reproduce the run](audition/README.md).

**What does OpenClaw decide?** LifeBranch computes the trade-off and requires an initial comparison. The OpenClaw agent then chooses tools, sees their results and decides what to do next. In the film you can watch it recover from a denied booking. Both sides of the 6/8 comparison use OpenClaw. Only the extra lesson changes.

[![Watch the captioned demo of LifeBranch Personal 0.8. Two parents and their child have distinct OpenShell folder policies.](docs/personal-08.jpg)](https://slowladin.github.io/LifeBranch/demo.html)

## Try it in two minutes

**Personal 0.8** · [Can the child read both notes?](https://slowladin.github.io/LifeBranch/#permissions) Switch between **Different notes** and **Shared note**. Check [the Gateway control](GATEWAY.md) and [the earlier 504 sessions](PERMISSIONS.md) separately. For a fresh run, use this source version or the 0.8 Windows package with the local AI kit.

1. Open **[Weekday · €240](https://slowladin.github.io/LifeBranch/)** and compare the three paths. In **Inheritance**, compare the tool calls with and without the extra rule.
2. Select **Access → Inspect the linked receipts**. Check the calendar policy and file hashes for the agent, the approved executor and a fresh agent. Expand **Full file policies and hashes** for the underlying grants.
3. Scroll to **Play generations**. Watch the goals change when a baby arrives. In **Would you keep the training leader?**, compare the three finalists on six unseen offers.

The web demo is an interactive replay of **recorded OpenClaw sessions on synthetic data**. No account or model is required. For an offline copy, open [docs/lineage.html](docs/lineage.html) after downloading the source.

## Use Personal locally

- **Windows** — extract the [portable ZIP](https://github.com/slowladin/LifeBranch/releases/tag/v0.8.0) completely and open **Demo.cmd** for a disposable week. The unsigned build includes Python. The optional AI kit is separate.
- **From source** — with Python 3.10+ and SQLite, run `python -I -B personal.py --demo`. Omit `--demo` for a persistent journal. The journal is local and unencrypted. Back it up before upgrading.

Choose **Explore agents → G5-4 → Follow G5-4**. You can change advisers in **Branches**. Local comparisons use the selected agent’s weights. With the optional Windows AI kit, **Ask OpenClaw** uses its behavioral traits and conditional memory in a new sandbox.

In a clean demo, try **Evolution → Try two finished weeks**. The first week supplies examples, the second tests a candidate. The weekly planner uses local numerical search and checks your priorities and constraints. Only you can adopt a new version. **Replay** can compare up to 93 days of decisions, including busy time from an imported calendar.

[Personal setup, privacy and optional AI kit](PERSONAL.md) · [English captions](docs/LifeBranch-EN.srt)

## What changes between generations?

The host selects parents using recorded decisions, combines parts of their strategies and tests mutations. A child can inherit weights, traits and validated suggestions. Model weights and file permissions stay fixed.

In the five-generation study, the training winner earned €0 on the unseen test. Two other finalists earned €520 each while keeping 18 family hours. In a separate 40-session diagnostic the child met all goals in 6 of 8 cases both with and without an added suggestion. The numerical study under **Research** measures search over synthetic weeks. Its scores do not measure OpenClaw performance.

## What OpenShell protected

An embedded OpenClaw agent ran in NVIDIA OpenShell on Windows MXC. It could write private drafts. The calendar write returned `EPERM`. Approval started a distinct executor that wrote the approved slot to its own disposable calendar with zero model calls. The agent’s calendar stayed unchanged. The host checks the applied file grants, proposal identity and expected bytes. The host, gateway, tools and local model server are trusted. These experiments test filesystem access.

The film shows a new approval of a recorded draft. The three linked receipts show the original scripted approval and its separate follow-up probe. A fresh agent may ask for clarification instead of drafting a slot.

## Verify the evidence

Run from the extracted repository with Python and Node.js installed.

```sh
python -I -B season_proof.py
python -I -B verify.py
```

The first command validates the 40-session comparison and the linked permission checks. The full offline suite also verifies 1,051 archived lineage sessions and rebuilds the earlier simulator. Optional browser checks use Playwright Core with Chrome.

[Personal 0.7 evidence and limits](SEASON.md) · [Five-generation protocol](LINEAGE.md) · [Earlier simulator](https://slowladin.github.io/LifeBranch/simulator.html) · [Earlier work and reproduction notes](HISTORY.md)

## Credits

Built for the [OpenClaw Challenge, Round 2](https://dev.to/challenges/openclaw-2026-12-16) with help from OpenAI Codex. The live experiments use [OpenClaw](https://github.com/openclaw/openclaw), [Qwen3 1.7B](https://ollama.com/library/qwen3:1.7b) via [Ollama](https://ollama.com/), [NVIDIA OpenShell](https://github.com/NVIDIA/OpenShell) and Microsoft MXC. I used Kaggle for simulations, Playwright and Chrome for testing and capture, PyInstaller for Windows packaging, Kokoro for narration, Python for graphics and music, and FFmpeg for encoding. The demo uses synthetic data.
