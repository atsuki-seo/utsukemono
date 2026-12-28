# Utsukemono（ウツケモノ）

部屋制のブラウザ人狼ゲーム。Firebase Hosting + Cloud Firestore（+ 匿名 Auth）のみで動き、Cloud Functions は使いません。

ゲーム進行の設計基準: [wwolfjs](https://www.npmjs.com/package/wwolfjs)

## 構成

| パス | 内容 |
|------|------|
| `packages/core` | RulePack・FSM・夜/投票の純関数・Web Crypto ヘルパ |
| `apps/web` | React UI（役職名・説明は RulePack の `ui` から表示） |
| `firestore.rules` | 平文 `role` 禁止・本人のみ secrets 読取 |
| `tests/rules` | Rules Emulator 古典テスト |
| `docs/` | ルールパック・設計判断 |

## 開発

```bash
npm install
npm run build -w @utsukemono/core
export JAVA_HOME=$HOME/.local/jdk/jdk-21.0.13.1+2-jre   # 初回のみ: Rules 用 JRE
export PATH="$JAVA_HOME/bin:$PATH"
npm test
```

### Emulator で Web を試す

```bash
cp apps/web/.env.example apps/web/.env
npx firebase emulators:start --only auth,firestore
# 別ターミナル
npm run dev -w @utsukemono/web
```

## 脅威モデル（身内向け）

| 攻撃 | 対策 | 守れないもの |
|------|------|----------------|
| DevTools で他者役職を見る | secrets サブコレクション + Rules で他者読取不可 | 本気のクライアント改変 |
| 不正な投票・夜行動 | Rules + フェーズ・生存チェック | 悪意あるホスト |
| 二重フェーズ進行 | `progress.version` 楽観ロック + events ハッシュ連鎖 | — |

## デプロイ（手動）

1. Firebase プロジェクトを作成し `.env` に設定
2. `npm run build`
3. `firebase deploy --only firestore,hosting`

## Clone URL

```bash
git clone git@github.com:atsuki-seo/utsukemono.git
```

（旧デザインのみのプロトタイプは同じ `Documents` 配下の `utsukemono-legacy` に退避済みです。）

## GitHub リポジトリ名

`atsuki-seo/utsukemono`（private）。表示名・ゲーム名は引き続き **Utsukemono（ウツケモノ）** です。