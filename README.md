<p align="center">
  <img src="docs/utsukemono-icon.png" alt="Utsukemono" width="128" height="128" />
</p>

<h1 align="center">Utsukemono（ウツケモノ）</h1>

## Overview

部屋制のブラウザ人狼。ホストが進行し、Firebase Hosting・Firestore・匿名 Auth だけで動かす（[Cloud Functions は使わない](docs/scope.md)）。

## Quick start

```bash
git clone https://github.com/atsuki-seo/utsukemono.git
# または: git clone git@github.com:atsuki-seo/utsukemono.git
cd utsukemono
npm install
npm test
```

`npm test` が Java や Emulator で失敗する場合は [docs/development.md](docs/development.md) を参照。

## Documentation

正本の索引は [docs/README.md](docs/README.md)。主な文書:

| 文書 | 内容 |
|------|------|
| [design-decisions.md](docs/design-decisions.md) | 設計判断（採用案と **Why not**） |
| [development.md](docs/development.md) | ローカル開発・Emulator・テスト |
| [deploy.md](docs/deploy.md) | 本番デプロイ |
| [threat-model.md](docs/threat-model.md) | 脅威モデル |
| [rulepack-jp-standard.md](docs/rulepack-jp-standard.md) | デフォルトルールパック |

## Contributing & agents

コントリビューション前に `npm test` を通すこと。AI コーディングエージェント向けの正本は英語の [AGENTS.md](AGENTS.md)（ビルド・テスト・禁止事項）。

ルートの **LICENSE** と **SECURITY.md** は未整備（公開リポジトリ向けタスク。`AGENTS.md` の公開前メモと同じ）。

## Related

[wwolfjs](https://www.npmjs.com/package/wwolfjs) は別実装の TypeScript 人狼エンジン（進行ロジックのみ。UI・通信は自前）。本リポジトリの進行は `packages/core` の RulePack 駆動エンジンを使用する。