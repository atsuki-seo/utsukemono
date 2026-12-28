# デプロイ

[← ドキュメント一覧](README.md)

**Why not この README に手順を置くか:** 入口を薄くし、本番設定は変更頻度が低いためここに分離する。

1. Firebase プロジェクトを作成し `apps/web/.env` に Web 設定を入れる（`.env.example` 参照）。シークレットはコミットしない。
2. `npm run build`
3. `firebase deploy --only firestore,hosting`

本番プロジェクト ID は利用者が後から決める想定。