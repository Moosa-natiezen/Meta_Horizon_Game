# forge — MHCP Game Build workspace

Working repository for the **Meta Horizon Creator Competition: Game Build**
(submission deadline **Dec 18/19, 2026**). The game concept is **not locked yet** — this
repository currently holds the foundations: operating rules, documentation structure,
versioned configs, prototype scaffolding, and CI.

## Read first

- [AGENTS.md](AGENTS.md) — binding rules for agents and contributors (platform constraints,
  compliance guardrails, engineering standards, git discipline).
- [docs/rules-and-rubric.md](docs/rules-and-rubric.md) — competition rules, disqualification
  triggers, judging weights.
- [docs/gdd-template.md](docs/gdd-template.md) — Game Design Document template for the
  concept session.

## Layout

| Path | Purpose |
| --- | --- |
| `docs/` | Rules reference and GDD template |
| `prompts/horizon-studio/` | Spec → Horizon Create / Studio prompt template |
| `configs/` | Versioned balance/economy JSON + JSON Schema |
| `prototype/` | Genre-agnostic mobile prototyping harness (TS + Vite + Canvas) |
| `qa/` | Pre-submission playtest checklist |
| `scripts/validate.mjs` | Dependency-free JSON + Markdown gate (local and CI) |

## Local gate

```bash
node scripts/validate.mjs                         # configs, docs and layout
cd prototype && npm test && npm run build         # harness tests and bundle
```

All of it runs on every push and pull request via `.github/workflows/ci.yml`.
