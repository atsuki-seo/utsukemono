# 設計判断

[← ドキュメント一覧](README.md)

## 1. ホスト進行の競合抑止

**Why:** 複数クライアントが同時にフェーズを進めないよう、ホスト権威の更新を直列化する。

**採用:** `progress.version` 楽観ロック。部屋の参加者なら誰でも `rooms/{id}` を更新でき、進行ごとに version を増やす。監査用の `events` ハッシュ鎖は並行して追記する。

**Why not `events` 連番だけで進行するか:** 夜解決とフェーズ遷移を一括で書くたびに「最終 eventId と一致するときだけ追記」を Rules で厳密にすると、ホストのバッチ更新と整合が重い。監査は events、直列化は version の方が実装と運用が分かれる。

---

## 2. 役職の秘匿

**Why:** DevTools や他プレイヤーによる平文役職の読み取りを避ける（[threat-model.md](threat-model.md)）。

**採用:** プレイヤーごとの AES 鍵で暗号化した役職を `players/{id}/secrets/role` に保存。Rules で本人のみ読取。ホストの配役表は Firestore に載せず、進行用に `sessionStorage` のみ（平文 `role` / `roleName` フィールドは禁止）。

**Why not 部屋コードから導出した共有鍵か:** コードを知った全員が全役職を復号できる。部屋 ID の推測・共有とセットで漏れやすい。

**Why not マスタ鍵を Firestore に置き全員が unwrap するか:** マスタ鍵の読取を Rules で全員から遮断できない構造になりやすく、結局クライアント改変と同じクラスのリスクになる。

---

## 3. 夜行動・投票の提出先

**Why:** フェーズと生存状態に合った提出だけを許可したい。

**採用:** `players/{id}` の `nightAction` / `voteTarget` に自分で書く。ホストが解決するときに `events` へ記録。

**Why not events 追記のみか:** 未確定行動の上書き・読み取り・「誰がまだ提出していないか」が毎回イベント走査になり、Rules も複雑化する。身内規模でも UX が重い。

---

## 4. イベントハッシュ鎖

**Why:** ホスト操作の履歴を後からたどり、改ざんに気づく材料を残す（完全な非改ざん証明ではない）。

**採用:** `events/{eventId}` に `prevHash` と `hash = SHA-256(prevHash + canonical(payload))`。部屋の参加者のみ create、update/delete 不可。

**Why not サーバー側検証か:** Cloud Functions を使わない拘束（[scope.md](scope.md)）のため、検証はクライアントのベストエフォートに留める。

---

## 5. Phase deadlines and automatic advance

**Why:** Face-to-face play needs predictable phase length without a host tapping “next phase” every turn.

**Adopted:** `settings.phaseDurationsSeconds` (defaults night 30 / day 60 / vote 30), editable in lobby only, in 15-second steps from 15 to 600. On each host progress write, `progress.phaseStartedAt` is set to server time (`serverTimestamp()`). Clients render remaining time from `phaseStartedAt + duration`. Rules compare `request.time` to that window for `nightAction` / `voteTarget` writes and reject backdated `phaseStartedAt` on room updates (must be within ~5s of `request.time`).

**Advance triggers:** Only the start terminal (`sessionStorage` assignments) runs `commitHostAdvance` on **timeout** or **early completion** (night: every player has submitted a target or `{ skip: true }`; vote: every living player has voted). Day has no submissions, so timeout only. Manual advance buttons are removed.

**Why not store an absolute `deadline` Timestamp from the client:** Forgable far-future deadlines. Server-anchored start + lobby durations lets Rules recompute the end consistently.

**Why not TLA+ real time:** `advancePhase` transitions are unchanged; timeouts call the same host advance path. `GamePhase.tla` stays discrete; `npm run test:tlc` still passes.

**Stall UX:** If the start terminal is offline past the deadline, all clients show a stall notice; progress does not move without that terminal.