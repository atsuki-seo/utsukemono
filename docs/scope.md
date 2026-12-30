# スコープ外（Why not）

[← ドキュメント一覧](README.md)

| やらないこと | Why not |
|--------------|---------|
| **Cloud Functions** | ホスティングと DB だけで完結させる拘束。サーバー権威のゲーム進行はホストクライアント + Rules に寄せる（[design-decisions.md](design-decisions.md)）。 |
| **チャット・通話** | 部屋は表示名と色のみ。音声は既存ツールに任せ、実装とモデレーションを増やさない。 |
| **プロパティベーステスト（fast-check 等）** | 古典派のシナリオ + フィクスチャ + `assertInvariants` で十分。ランダム失敗のデバッグコストを避ける。 |
| **E2E でのリアルタイム計測** | 締切・残り時間は Rules + エミュレータ単体テストと手動の live UI で確認。ブラウザ E2E の秒数アサーションは CI に載せない。 |
| **「完全チート不可能」の主張** | [threat-model.md](threat-model.md) で限界を明示する。 |

旧デザインのみのプロトタイプは本リポジトリとは連動しない退避アーカイブ `Documents/utsukemono-design-prototype.standalone-not-linked-to-utsukemono.zip`（展開後も同名的フォルダ）に置いている。`npm install` で依存を入れ直す。本リポジトリの Web は RulePack 駆動の最小 UI。