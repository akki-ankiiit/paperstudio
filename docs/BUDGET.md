# Budget
Models (OpenRouter, USD per 1M tokens, input/output; looked up 2026-12-04):
- Opus 5.5 `openrouter/anthropic/claude-opus-5.5`: 4 / 20 (cache read 0.2)
- Sonnet 5.5 `openrouter/anthropic/claude-sonnet-5.5`: 2 / 10 (cache read 0.1)
- Haiku 5.5 `openrouter/anthropic/claude-haiku-5.5`: 0.10 / 0.50 (≤100k ctx)

Target $7.18 · preferred cap $8.62 · hard stop $9.00.

**Tracking limitation:** the coordinating agent cannot read per-call token usage or OpenRouter billing from
inside this session. The figures below are not measurements. Check real spend on the OpenRouter activity page or in OpenCode's session usage.

| Milestone | Model | Status |
|---|---|---|
| M1 audit | Haiku | done |
| M3 textures | Haiku | done |
| M3/M4 materials, model, stores, writing engine | Opus (coordinator) | done |
| M2+M7 site, Box, export | Sonnet (subagent A) | done |
| M6 settings, studio, themes, night | Sonnet (subagent B) | done |
| M8 functional tests | Haiku | done (17/17) |
| M8 visual review | Opus | done |

Delegation was real: every subagent ran with an explicit `model` parameter set to the IDs above. Token counts
and dollar amounts are **not available** to the coordinator (see the tracking limitation above).
