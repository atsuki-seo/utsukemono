# ドキュメント

README は入口だけにして、理由つきの判断はここから辿る。

| 文書 | 内容 |
|------|------|
| [design-decisions.md](design-decisions.md) | アーキテクチャ判断（採用案 + **Why not**） |
| [rulepack-jp-standard.md](rulepack-jp-standard.md) | デフォルトルールパック（同票・夜順など + **Why not**） |
| [scope.md](scope.md) | スコープ外と **Why not** |
| [threat-model.md](threat-model.md) | 身内脅威モデル |
| [development.md](development.md) | テスト・Emulator・ローカル実行 |
| [verification.md](verification.md) | Game-rules verification policy（tier・CI・hooks） |
| [deploy.md](deploy.md) | 本番 Firebase へのデプロイ |
| [presentation-statechart.md](presentation-statechart.md) | Web UI の presentation 状態機械（screen 射影・三層・guard） |

リポジトリ構成: `packages/core`（純関数エンジン）、`apps/web`（UI）、`firestore.rules`、`tests/rules`・`tests/integration`。