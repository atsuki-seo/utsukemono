# Formal verification (TLA+)

`GamePhase.tla` is a finite abstraction of phase progression in
`packages/core` (`advance.ts`) and phase-related invariants (`invariants.ts`).

## Model

- **Factions:** wolf / village counts (KBN standard size: 1 wolf, 3 village).
- **Phases:** `night` → `day` → `vote`, matching `playPhaseCycle`.
- **Win:** wolf elimination or wolf parity (same predicates as `computeWinner`).
- **Bounds (CI / default config):** `MaxDay = 2`, four players total. After
  `day` reaches `MaxDay`, further `vote` → `night` steps keep `day` fixed so
  TLC stays finite while still exercising multiple night rounds.
- **Rule-pack CONSTANTS:** `TiePolicy`, `SeerActsOnFirstNight`,
  `EnforceLastGuard` (連続護衛の抽象) align with `RulePackSettings` /
  `lastProtectedTargetId` in core without expanding player identities.

## Run TLC

```bash
npm run test:tlc
```

Requires a JRE on `PATH` (or `JAVA_HOME`). The script downloads `tla2tools.jar`
into this directory on first run (ignored by git).

## Files

| File | Role |
|------|------|
| `GamePhase.tla` | Spec and invariants |
| `GamePhase.cfg` | TLC constants and checker configuration |