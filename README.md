# forge — open mobile-web game forge

An open-access workspace for a **mobile-first HTML5 Canvas / PWA game**, deployable to
GitHub Pages, itch.io, or any open game jam (Devpost or otherwise) with no platform
gatekeeping. The game concept is **not locked yet** — this repository currently holds the
foundations: operating rules, benchmarks, documentation structure, versioned configs, a
prototype harness, and CI.

## Read first

- [AGENTS.md](AGENTS.md) — binding rules for agents and contributors (mobile-first targets,
  open-web compliance, engineering standards, git discipline).
- [docs/target-and-rubric.md](docs/target-and-rubric.md) — universal game-jam and mobile-web
  quality benchmarks, with weights.
- [docs/gdd-template.md](docs/gdd-template.md) — Game Design Document template for the
  concept session.
- [prompts/game-dev/PROMPT_TEMPLATE.md](prompts/game-dev/PROMPT_TEMPLATE.md) — modular
  feature and level generation prompts for the TypeScript engine.

## Layout

| Path | Purpose |
| --- | --- |
| `docs/` | Benchmarks and GDD template |
| `prompts/game-dev/` | Feature / level generation prompt template |
| `configs/` | Versioned balance/economy JSON + JSON Schema |
| `prototype/` | Genre-agnostic mobile harness (TypeScript + Vite + Canvas) |
| `qa/` | Pre-release playtest checklist |
| `scripts/validate.mjs` | Dependency-free JSON + Markdown gate (local and CI) |

## Local gate

```bash
node scripts/validate.mjs                            # configs, docs and layout
npm --prefix prototype test                          # harness unit tests
npm --prefix prototype run build                     # typecheck + static bundle
```

All of it runs on every push and pull request via `.github/workflows/ci.yml`.

## Shipping

`npm --prefix prototype run build` writes a self-contained static bundle to
`prototype/dist/` with relative asset paths. That folder is the deployable game: host it on
GitHub Pages, upload it to itch.io, or install it as an offline-ready PWA.
