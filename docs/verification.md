# Game-rules verification policy

[← Documentation index](README.md)

Canonical contract for how Utsukemono proves game logic and Firestore policy.
Human workflow text also appears in [development.md](development.md); agents read
[AGENTS.md](../AGENTS.md) and [`.cursor/rules/game-verification.mdc`](../.cursor/rules/game-verification.mdc).

## Assurance tiers

Each tier is an independent oracle. Together they cover static types, executable
behavior, bounded formal phase logic, and security rules policy.

| Tier | ID | Command | Evidence |
|------|-----|---------|----------|
| Static | 1 | `npm run build -w @utsukemono/core` | `tsc` compile of `@utsukemono/core` |
| Executable spec | 2 | `npm run test -w @utsukemono/core` | Vitest scenarios + `assertInvariants` |
| Formal | 3 | `npm run test:tlc` | TLC on `formal/GamePhase.tla` (bounded config) |
| Policy | 4 | `npm run test:rules` | Firestore emulator + `tests/rules` |

Tiers 1–2 need Node only. Tiers 3–4 need a JRE (TLC and the Firestore emulator).

## Verification oracle

**`npm run test:game`** runs tiers 1 → 2 → 3 → 4 in that order. This is the
single local oracle that matches CI intent (jobs run in parallel on GitHub Actions,
but the same four commands).

Do **not** treat `npm test` as the game-rules oracle: it also runs
`test:smoke` (integration). Smoke is optional for game-rules CI.

## Out of scope (negative policy)

From [scope.md](scope.md), do not add or require as game-rules gates:

- Property-based testing (e.g. fast-check) as a mandatory tier
- Playwright/Cypress or other browser E2E in the game-rules workflow
- Making `test:smoke` part of `test:game` or the game-verification workflow

## Formal ↔ core synchronization

These artifacts describe the same phase and win logic at different precisions:

| Core (TypeScript) | Formal (TLA+) |
|-------------------|---------------|
| `packages/core/src/game/advance.ts` | `ResolveNight`, `AdvanceDay`, `ResolveVote` |
| `packages/core/src/invariants.ts` | `Inv_*` in `formal/GamePhase.tla` |
| `packages/core/src/game/win.ts` | `HasWin` / `WinnerFor` |

**Obligations:**

1. Changing **phase progression** or **phase-related invariants** in core requires
   updating `formal/GamePhase.tla` (and `GamePhase.cfg` if bounds change) in the
   same change set, with `npm run test:tlc` passing.
2. Changing **only** the TLA+ model without a matching core change is allowed for
   abstraction tweaks, but the model must remain a sound over-approximation of
   `advance.ts` behavior documented in [formal/README.md](../formal/README.md).
3. Do not commit TLC disk caches (`formal/states/`, `formal/GamePhase_TTrace_*`,
   `formal/tla2tools.jar`); see root `.gitignore`.

## Change triggers (CI, hooks, agents)

Path patterns must stay aligned across GitHub Actions, pre-commit, and Cursor
rules. If you add a path here, update **all three** columns in the same PR.

| Path pattern | GitHub Actions `paths:` | pre-commit hook(s) | Agent rule (`game-verification.mdc`) |
|--------------|-------------------------|--------------------|--------------------------------------|
| `packages/core/**` | yes | `game-core-build`, `game-core-test` | yes |
| `formal/**` | yes | `game-formal-tlc` | yes |
| `scripts/run-tlc.sh` | yes | `game-formal-tlc` | yes (via formal tier) |
| `firestore.rules` | yes | `game-policy-rules` | yes (see also `firestore-rules.mdc`) |
| `tests/rules/**` | yes | `game-policy-rules` | yes |
| `firebase.json` | yes | — (policy tests load rules via repo layout) | indirect |
| `package.json` | yes | — | yes |
| `package-lock.json` | yes | — | yes |
| `.github/workflows/game-verification.yml` | yes | — | — |
| `.pre-commit-config.yaml` | — | (self) | — |

### Firebase CD path patterns (main deploy)

These patterns gate [`.github/workflows/firebase-deploy.yml`](../.github/workflows/firebase-deploy.yml)
on `push` to `main`. They are **not** the same as game-verification paths: `apps/web/**`
deploys without starting the game-verification workflow. The deploy workflow still runs
`npm run test:game` on the same commit before `firebase deploy`.

Keep this table aligned with [`scripts/ci-deploy-paths.sh`](../scripts/ci-deploy-paths.sh)
and the `dorny/paths-filter` blocks in the deploy workflow.

| Path pattern | Triggers deploy workflow | Hosting job | Firestore rules job |
|--------------|--------------------------|-------------|---------------------|
| `apps/web/**` | yes | yes | no |
| `packages/core/**` | yes | yes | no |
| `firestore.rules` | yes | no | yes |
| `firebase.json` | yes | yes | yes |
| `.firebaserc` | yes | yes | no |
| `package.json` | yes | yes | no |
| `package-lock.json` | yes | yes | no |
| `formal/**` | no | no | no |
| `docs/**` | no | no | no |
| `tests/rules/**` | no | no | no |

**Game-verification workflow:** [`.github/workflows/game-verification.yml`](../.github/workflows/game-verification.yml)
runs four jobs on its own path filter: core build, core vitest, TLC, rules (parallel).

**Firebase deploy workflow:** verify (`test:game`) then conditional `firebase deploy --only`
(`hosting`, `firestore`, or both). See [deploy.md](deploy.md#continuous-deployment-github-actions).

**Git hooks (opt-in):** see [Git hooks](#git-hooks-opt-in) below.

**Firestore-specific policy text** (role secrecy, no Cloud Functions) remains in
[`.cursor/rules/firestore-rules.mdc`](../.cursor/rules/firestore-rules.mdc).

## Git hooks (opt-in)

Hooks are optional for contributors; **CI is the enforcement gate** on push/PR.

| Stage | When | Command / hooks |
|-------|------|-----------------|
| `pre-commit` | Staged files match path | Tier 1–2 for `packages/core/**`; tier 3 for `formal/**` or `scripts/run-tlc.sh`; tier 4 for `firestore.rules` or `tests/rules/**` |
| `pre-push` | Every push | `npm run test:game` (all tiers; Java required) |

Setup:

```bash
pip install pre-commit   # or: pipx install pre-commit
pre-commit install
pre-commit install --hook-type pre-push
```

Run manually:

```bash
pre-commit run --all-files
pre-commit run --hook-stage pre-push --all-files
```

Use [scripts/hooks/with-java.sh](../scripts/hooks/with-java.sh) so hooks find the
same JRE fallback as `package.json` when `JAVA_HOME` is unset.

## Quick reference

```bash
npm run test:game     # full game-rules oracle (local / pre-push)
npm run test:tlc      # formal tier only
npm run test:rules    # policy tier only
```