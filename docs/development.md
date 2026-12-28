# 開発

[← ドキュメント一覧](README.md)

```bash
npm install
npm run build -w @utsukemono/core
npm test          # core + Firestore Rules + integration smoke
npm run test:game # game-rules CI oracle (build, core tests, TLC, rules; no smoke)
npm run dev -w @utsukemono/web
```

## Game-rules verification

正本は英語の [verification.md](verification.md)（assurance tier、`npm run test:game`、CI・hooks、formal と core の同期義務）。

### Git hooks（任意）

```bash
pip install pre-commit
pre-commit install
pre-commit install --hook-type pre-push
```

`pre-commit` でコミット前に該当 tier、`pre-push` で `npm run test:game`。詳細は [verification.md](verification.md)。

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