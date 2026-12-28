# 開発

[← ドキュメント一覧](README.md)

```bash
npm install
npm run build -w @utsukemono/core
npm test          # core + Firestore Rules + integration smoke
npm run test:game # game-rules CI oracle (build, core tests, TLC, rules; no smoke)
npm run dev -w @utsukemono/web
```

## Verification tiers (game rules)

| Tier | Command | Notes |
|------|---------|--------|
| Static | `npm run build -w @utsukemono/core` | `tsc` |
| Executable spec | `npm run test -w @utsukemono/core` | Vitest + `assertInvariants` |
| Formal | `npm run test:tlc` | TLC on [`formal/GamePhase.tla`](../formal/GamePhase.tla); see [`formal/README.md`](../formal/README.md) |
| Policy | `npm run test:rules` | Firestore emulator + rules tests |

Pull requests run these via [`.github/workflows/game-verification.yml`](../.github/workflows/game-verification.yml) (parallel jobs). Path filters limit runs to `packages/core`, `formal/`, `firestore.rules`, and `tests/rules`.

## Firestore Rules / integration と Java

Rules テストと integration smoke は Firestore Emulator を起動する。JRE が無い場合の例:

```bash
export JAVA_HOME=$HOME/.local/jdk/jdk-21.0.13.1+2-jre
export PATH="$JAVA_HOME/bin:$PATH"
```

（`package.json` の `test:rules` / `test:smoke` も同パスをフォールバック参照する。）

## Emulator で Web

```bash
cp apps/web/.env.example apps/web/.env
npx firebase emulators:start --only auth,firestore
# 別ターミナル
npm run dev -w @utsukemono/web
```

`VITE_USE_FIREBASE_EMULATOR=true` を `.env` に置く（example 同様）。