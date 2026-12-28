# スコープ外（Why not）

[← ドキュメント一覧](README.md)

| やらないこと | Why not |
|--------------|---------|
| **Cloud Functions** | ホスティングと DB だけで完結させる拘束。サーバー権威のゲーム進行はホストクライアント + Rules に寄せる（[design-decisions.md](design-decisions.md)）。 |
| **チャット・通話** | 部屋は表示名と色のみ。音声は既存ツールに任せ、実装とモデレーションを増やさない。 |
| **プロパティベーステスト（fast-check 等）** | 古典派のシナリオ + フィクスチャ + `assertInvariants` で十分。ランダム失敗のデバッグコストを避ける。 |
| **タイマー自動遷移のテスト** | 秒数は後で人間確認。`settings` に予約フィールドのみ。フェーズ進行テストはホスト操作 / `advancePhase` で行う。 |
| **「完全チート不可能」の主張** | [threat-model.md](threat-model.md) で限界を明示する。 |

旧デザインのみのプロトタイプはリポジトリ外の `utsukemono-legacy`（同一マシン上の退避）に置いている。本リポジトリの Web は RulePack 駆動の最小 UI。