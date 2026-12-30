# Presentation statechart（Web UI）

[← ドキュメント一覧](README.md)

`apps/web` は単一 `App.tsx`・Router なし（React Router なし）。ここでは **Separated Presentation** として、View と Record のあいだに **Presentation Model** を置き、その上の状態機械を定義する。正本ドメインは `@utsukemono/core` の `GameState`（`RoomStatus × PhaseId`）と `advancePhase`、抽象遷移は [`formal/GamePhase.tla`](../formal/GamePhase.tla) に揃える。実行体は [`apps/web/src/presentation/`](../apps/web/src/presentation/) と `App.tsx` の selector 利用。本稿は契約・図の正本。

## 0. Separated Presentation

| 層 | 役割 | 現行の置き場 |
|----|------|----------------|
| **View** | JSX・イベントハンドラ・`busy`/`error` 表示（ScreenId ごとの leaf） | [`apps/web/src/views/`](../apps/web/src/views/)（Container は [`App.tsx`](../apps/web/src/App.tsx)） |
| **Copy / display** | フェーズ文言・redacted `GameEvent`・提出 済/未 | [`apps/web/src/copy/`](../apps/web/src/copy/) |
| **Record hook** | Firestore `onSnapshot` と `secrets` | [`apps/web/src/container/useRoomRecord.ts`](../apps/web/src/container/useRoomRecord.ts) |
| **Presentation Model** | Session + Record snapshot から **観測可能な UI 状態** を導出（純関数・selector） | [`apps/web/src/presentation/`](../apps/web/src/presentation/) |
| **Domain / Record** | ゲーム規則・Firestore 永続 | `@utsukemono/core` + Firestore |

Presentation Model が持つ想定入力（extended state）:

```ts
type PresentationInput = {
  // Session（§2）
  joinedRoomId: string | null;
  uid: string | null;
  myRoleId: string | null;
  divineLatest: DivineReveal | null;
  busy: boolean;
  roomListenState?: 'pending' | 'ready' | 'absent'; // §4.1 提案

  // Record snapshot
  room: RoomDoc | null;
  players: PlayerRow[];
};
```

主 selector:

```ts
function deriveScreenId(input: PresentationInput): ScreenProjection;
function deriveCapabilityRegions(input: PresentationInput, rulePack): CapabilityRegions;
function deriveLayoutZones(
  projection: ScreenProjection,
  input: PresentationInput,
  caps: CapabilityRegions,
  entryPath: EntryPath,
): LayoutZones;
```

View は `deriveScreenId` の `screen` で分岐する。**layout zone**（`deriveLayoutZones`）が Feign 参照の画面枠（Host/Join、ロビー左右、対局ダッシュボード）を決め、**capability region**（`deriveCapabilityRegions`）がその枠の中に載せる操作ブロックの on/off を決める（単一ツリー内の条件付きレンダリング；別 route ではない）。

Session の `entryPath: 'pick' | 'host' | 'join'` は ScreenId ではない（Feign の Host/Join 分岐）。`entry` 画面の layout zone だけが `entryPath` に依存する。

### 0.1 ScreenId × Region 対応（layout zone + cap:*）

| ScreenId | layout zone（常時 or 条件） | cap:*（`deriveCapabilityRegions`） | 主な View |
|----------|----------------------------|-------------------------------------|-----------|
| `entry` | `layout:entry-brand`；`layout:entry-path`（`entryPath=pick`）／`layout:entry-profile` + `layout:entry-host` or `layout:entry-join` | — | [`EntryView`](../apps/web/src/views/EntryView.tsx) |
| `in_room` | `layout:shell-header`；`layout:in-room-guard` | — | [`InRoomView`](../apps/web/src/views/InRoomView.tsx) + [`RoomShell`](../apps/web/src/views/RoomShell.tsx) |
| `lobby` | `layout:shell-header`（退室と同じ行に開始）；`layout:lobby-aside`（左＝参加者）；`layout:lobby-main`（中＝役職一覧と人数）；`layout:lobby-rules`（右＝ルール） | `cap:host` → ルール設定（`layout:lobby-rules`）と開始（`layout:shell-header`）。部屋にいる署名済み参加者は全員 on | [`LobbyView`](../apps/web/src/views/LobbyView.tsx) + [`RoomShell`](../apps/web/src/views/RoomShell.tsx) |
| `match/night` `match/day` `match/vote` | `layout:shell-header`；`layout:match-ul`（左：自分の役職、プレイヤーと役職デックを同一セクション）；`layout:match-stage`（中央：PhaseClock・提出状況・夜/投票 UI）；`layout:match-lr`（夜の私人メモ、内容があるとき。昼は off）；`layout:match-ll` は **常に off**（チャットは [scope](scope.md) 外） | `cap:alive-action` → `layout:match-stage`；`cap:role-divine` → `layout:match-lr`。夜は全員に「夜に行動しない」。手動送りなし。timeout / early completion は開始端末の `PHASE_AUTO_ADVANCE` のみ | [`MatchView`](../apps/web/src/views/MatchView.tsx) |
| `results` | `layout:shell-header`；`layout:results-main` | — | [`ResultsView`](../apps/web/src/views/ResultsView.tsx) |

cap:* の配置スロット正本: [`CAPABILITY_LAYOUT_SLOTS`](../apps/web/src/presentation/types.ts)。

### 0.2 Feign Wiki → Utsukemono マッピング（レイアウトのみ・文言コピーなし）

| Feign（[Host/Join](https://feign.fandom.com/wiki/Feign)、ロビー、in-game dashboards） | Utsukemono | 備考 |
|----------------------------------------------------------------------------------------|------------|------|
| 起動時 **Host** / **Join** の二択 | `entry` + `entryPath` + `layout:entry-path` / `layout:entry-host` / `layout:entry-join` | 表示名・色は Host/Join 共通（`layout:entry-profile`） |
| ロビー **左**：参加者リスト | `layout:lobby-aside` + [`PlayerRoster`](../apps/web/src/views/PlayerRoster.tsx) | |
| ロビー **中**：役職一覧 | `layout:lobby-main`（縦並びの役職と `settings.roleCounts` の ± ステッパー）。開始はヘッダの退室と同じ行 | 人数合計が参加者数と一致し、人狼が 1 以上のとき開始できる |
| ロビー **右**：ルール | `layout:lobby-rules`（フェーズ秒数の ± ステッパー・初夜占い・同票設定） | `settings.phaseDurationsSeconds` をロビーのみ、15 秒刻みで編集。`playing` 中は変更不可 |
| 対局 **左**：自分の役職、プレイヤーと役職デック | `layout:match-ul`。自分の役職は最上段。プレイヤー名簿と `role-deck`（`faction-village` / `faction-werewolf` 枠）は同じセクション | ランダム役は未実装（RulePack 固定一覧） |
| 対局 **左下**：チャット | `layout:match-ll` **常に false** | [scope](scope.md)：チャット・通話は実装しない |
| 対局 **右下**：私人メモ | `layout:match-lr`（夜の占い結果）。昼は出さない。内容が無いときは出さない | 死者役職の自動メモは results/イベント redaction に委ねる |
| 対局 **中央**：進行・操作 | `layout:match-stage`（フェーズ見出し、残り時間バー、提出状況、夜/投票 UI。対象は色＋名前。夜の行動ボタンは役職の動詞。全員に「夜に行動しない」） | 手動送りボタンなし。timeout / early completion は開始端末が `commitHostAdvance` |

```mermaid
flowchart TB
  subgraph view [View App.tsx]
    JSX[conditional render]
  end
  subgraph pm [Presentation Model]
    DS[deriveScreenId]
    DR[deriveCapabilityRegions]
    DL[deriveLayoutZones]
  end
  subgraph sources [入力]
    SES[Session useState]
    REC[Record onSnapshot]
    HOST[Host sessionStorage]
  end
  SES --> DS
  REC --> DS
  SES --> DR
  REC --> DR
  SES --> DL
  DS --> DL
  DR --> DL
  HOST -.->|timeout / early| REC
  DS --> JSX
  DR --> JSX
  DL --> JSX
```

## 1. Screen projection（`deriveScreenId`）

レコード上の `rooms/{id}` を、そのまま `GameState` にせず **画面 ID** に射影する純関数を想定する。

```ts
type ScreenId =
  | 'entry'
  | 'lobby'
  | 'match/night'
  | 'match/day'
  | 'match/vote'
  | 'results';

type ScreenProjection =
  | { screen: ScreenId; guard: 'ok' }
  | { screen: 'in_room'; guard: GuardViolation }; // 下記 §4
```

| `joinedRoomId` | `room`（snapshot） | `room.status` | `room.phase` | `screen` |
|----------------|-------------------|---------------|--------------|----------|
| `null` | — | — | — | `entry` |
| 非 null | `null` | — | — | **`in_room`（要 guard、§4）** |
| 非 null | あり | `waiting` | `null` | `lobby` |
| 非 null | あり | `playing` | `night` | `match/night` |
| 非 null | あり | `playing` | `day` | `match/day` |
| 非 null | あり | `playing` | `vote` | `match/vote` |
| 非 null | あり | `finished` | `null` | `results` |
| 非 null | あり | `playing` | `null` | **`in_room`（`playing_null_phase`）** |
| 非 null | あり | `waiting` | 非 `null` | **`in_room`（`waiting_has_phase`）** |
| 非 null | あり | `finished` | 非 `null` | **`in_room`（`finished_has_phase`）** |

`advancePhase` / TLA の対応（ホストがレコードを進めたあと snapshot が追従）:

| TLA / core 遷移 | レコード上の変化（要約） | 画面 |
|-----------------|--------------------------|------|
| `StartGame` | `waiting`→`playing`, `phase`→`night`, `day`→1 | `lobby`→`match/night` |
| `ResolveNight`（続行） | `night`→`day` | `match/night`→`match/day` |
| `ResolveNight`（終了） | `playing`→`finished`, `phase`→`null` | `match/night`→`results` |
| `AdvanceDay` | `day`→`vote` | `match/day`→`match/vote` |
| `ResolveVote`（続行） | `vote`→`night`, `day++` | `match/vote`→`match/night` |
| `ResolveVote`（終了） | `finished`, `phase`→`null` | `match/vote`→`results` |

### 1.1 Parallel capability regions（直交領域）

画面 ID と **独立に** オン/オフする UI 能力。いずれも同一 `screen` の上に重ねる（別 Router 画面ではない）。

| Region ID | 意味 | 典型 guard（すべて AND） |
|-----------|------|---------------------------|
| `cap:host` | 部屋操作（設定・開始・進行） | `uid !== null` ∧ `room !== null` |
| `cap:role-divine` | 占い結果の本人表示 | `myRoleId` 復号済み ∧ 役職 `nightActionKind === 'divine'` |
| `cap:alive-action` | 夜/投票の対象選択と提出 | `players[uid].isAlive` ∧ `room.status === 'playing'` ∧ `phase ∈ {night,vote}` ∧ （夜は core の `canActAtNight` 相当） |

Region と layout zone / View の対応:

| Region | layout zone | UI ブロック |
|--------|-------------|-------------|
| `cap:host` | `layout:shell-header`, `layout:lobby-rules` | ロビー: ルール設定・役職人数・開始（`layout:lobby-rules` / `layout:lobby-main` とヘッダの開始）。マッチでは進行 UI を出さない |
| `cap:role-divine` | `layout:match-lr` | `secrets/divine` snapshot → 占い結果（私人パネル） |
| `cap:alive-action` | `layout:match-stage` | 対象 `select` + 夜提出 / 投票（提出の有効性は Rules + core が判定） |

`deriveCapabilityRegions`（AND で評価）:

| Region | `on` となる条件 |
|--------|------------------|
| `cap:host` | `uid ≠ null` ∧ `room ≠ null` |
| `cap:role-divine` | `myRoleId` あり ∧ 役職 `nightActionKind === 'divine'` ∧ （`divineLatest` または `secrets/divine` 同期済み） |
| `cap:alive-action` | `players` に `uid` 行あり ∧ `isAlive` ∧ `room.status === 'playing'` ∧ `phase ∈ {night, vote}` ∧ 夜は `canActAtNight(rulePack, day, settings, role)` |

補助表示（region ではなく projection の派生）:

- `role-reveal`: `myRoleId` と rulePack から役職カード（`playing` 中）
- `submission-status`: ホスト向けではないが、生存者の提出済み一覧（`night` / `vote`）
- `recent-resolution`: `events` の直近ペイロード（`night_resolved` / `vote_resolved`）

## 2. Fowler 三層マップ

| 層 | 保管 | 主なキー / フィールド | 画面・遷移での役割 |
|----|------|------------------------|-------------------|
| **Session（UI メモリ）** | React `useState` | `joinedRoomId`, `roomId`（入力）, `displayName`, `color`, `targetId`, `busy`, `error`, `uid`, `myRoleId`, `divineLatest`, `recentEvents` | `entry`↔`in_room` の境界、`busy`/`error` が操作フィードバック、`targetId` は提出前ドラフト |
| **Room session（ブラウザ・タブ）** | `sessionStorage` | `utsukemono:session:v1` → `{ v:1, roomId, displayName, color }` | `CREATE_ROOM` / `JOIN_ROOM` 成功時に保存；`AUTH_READY` 後に `joinedRoomId` 等を自動復帰；タブを閉じると消える。**`localStorage` と URL クエリは使わない** |
| **Record（Firestore）** | サーバ永続 | `rooms/{id}`: `status`, `phase`, `day`, `settings`, `publicState`, `meta`, `progress`, `winner?` / `players/{id}`: 公開行 + `nightAction`/`voteTarget` / `events/*` / `secrets/role`, `secrets/divine` | snapshot 更新で `lobby`/`match/*`/`results` に **外部遷移**；`progress.version` はホスト進行の直列化 |
| **Host session（ブラウザ）** | `sessionStorage` | `utsukemono:assignments:{roomId}` → `{playerId, roleId}[]` 平文配役 | `PHASE_AUTO_ADVANCE`（`commitHostAdvance`）時のみ必須；Firestore に載せない（[design-decisions.md](design-decisions.md)） |

データ流れ（要約）:

```mermaid
flowchart LR
  subgraph session [Session state]
    JR[joinedRoomId]
    T[targetId / busy / error]
  end
  subgraph record [Record]
    R[rooms]
    P[players]
    E[events]
    S[secrets]
  end
  subgraph host [Host sessionStorage]
    A[assignments]
  end
  JR -->|onSnapshot| R
  JR -->|onSnapshot| P
  JR -->|onSnapshot| E
  JR -->|getDoc / snapshot| S
  A -->|commitHostAdvance| R
  P -->|submitNight / submitVote| P
  R -->|deriveScreenId| SCR[screen + regions]
  session --> SCR
```

`GameState` への読み取り: ホスト進行時のみ `stateFromRoom(rulePack, room, rows, assignments)` で **一時的に** 合成し `advancePhase` に渡す。プレイヤー UI は主に `room` + `players` 行を直接参照している。

## 3. イベントと画面遷移

### 3.1 一覧

| イベント | 発火者 | Session 変化 | Record / Host 変化 | 画面遷移 |
|----------|--------|----------------|---------------------|----------|
| `AUTH_READY` | システム | `uid` 設定 | — | — |
| `CREATE_ROOM` | プレイヤー | `busy`→`joinedRoomId`, `roomId` | `rooms` 作成, ホスト `players` 作成 | `entry`→`lobby`（snapshot 後） |
| `JOIN_ROOM` | プレイヤー | `busy`→`joinedRoomId` | `players` upsert | `entry`→`lobby` |
| `SNAPSHOT_ROOM` | Firestore | `room` 更新 | — | status/phase に応じ §1 表 |
| `SNAPSHOT_PLAYERS` | Firestore | `players` 更新 | — | region の提出状況・生存表示 |
| `SNAPSHOT_EVENTS` | Firestore | `recentEvents` | — | 結果テキスト（画面 ID は不変） |
| `ROLE_DECRYPTED` | クライアント | `myRoleId` | `secrets/role` 読取 | `role-reveal` / night 可否 |
| `DIVINE_UPDATED` | Firestore | `divineLatest` | `secrets/divine` | `cap:role-divine` |
| `HOST_SET_TIE_POLICY` | 参加者 | — | `settings.tieVotePolicy` | `lobby` 内 |
| `HOST_START_GAME` | 参加者 | `busy`, `myRoleId`? | 配役 secrets 書込, `sessionStorage` 配役, `status`→`playing`, `phase`→`night` | `lobby`→`match/night` |
| `PLAYER_SUBMIT_NIGHT` | 夜の参加者（生存者の対象提出、または全員の skip） | — | `players/{uid}.nightAction` | 同一 `match/night` |
| `PLAYER_SUBMIT_VOTE` | 生存者 | — | `players/{uid}.voteTarget` | 同一 `match/vote` |
| `PHASE_AUTO_ADVANCE` | 開始端末（`sessionStorage` 配役） | `driverError` | timeout または early completion で `commitHostAdvance` | §1 TLA 表どおり（離散遷移は同じ） |
| `OP_FAIL` | 各操作 | `error`, `busy` false | — | 画面 ID 不変 |
| `LEAVE_ROOM` | プレイヤー（退室） | `joinedRoomId`→`null`、部屋セッション・`targetId`・`myRoleId` 等クリア | **Firestore `players` は削除しない**（再接続可）；`utsukemono:session:v1` と `utsukemono:assignments:{roomId}` を当該タブから削除 | いずれの画面からも `entry` |

#### `AUTH_READY` 後の部屋セッション復帰

1. `ensureAuth` 完了で `uid` を Session に載せる。
2. `sessionStorage` の `utsukemono:session:v1` があれば `joinedRoomId` / 入力用 `roomId` / `displayName` / `color` を復元する（**Firestore から配役や部屋セッションは復元しない**）。
3. `players/{uid}` との整合（[`resumePlayer.ts`](../apps/web/src/session/resumePlayer.ts)）:
   - **既存行あり**（典型的なタブ再読み込み）: `onSnapshot` のみ。playing 中は Rules が `displayName`/`color` の merge を拒否するため **書き込みしない**。
   - **行なし ∧ `room.status === waiting`**: `JOIN_ROOM` と同様の `setDoc` merge で参加行を補う。
   - **行なし ∧ 試合中**: 自動 upsert は行わない（観測上はホストが行を消した等の異常；UI は snapshot に委ねる）。

#### `PHASE_AUTO_ADVANCE` と Optimistic Offline Lock（`progress.version`）

[`hostAdvanceTransaction.ts`](../apps/web/src/hostAdvanceTransaction.ts) が Firestore transaction 内で **読んだ version と一致する room** だけを進める直列化（OOL）を行う。

| ステップ | Record 上の効果 |
|----------|-----------------|
| read | `version ← room.progress?.version ?? 0` |
| compute | `stateFromRoom` → `hostAdvance` / `advancePhase`（[`gameHost.ts`](../apps/web/src/gameHost.ts)） |
| write players | 生存変化・`nightAction`/`voteTarget` リセット |
| write secrets | 占い `extractDivineReveals` → `players/{seer}/secrets/divine` |
| write event | `events/e{version+1}`、`type: host_advance`、payload に public イベント列 |
| write room | `phase`, `day`, `status`, `winner`, `publicState.*`, **`progress.version: version + 1`** |

競合時は `HostAdvanceConflictError` で静かに無視（他端末が先に進めた場合）。開始端末のみが自動進行を発火する。

| イベント | 発火者 | Record 変化（要約） |
|----------|--------|---------------------|
| `PLAYER_SUBMIT_NIGHT` | 夜の参加者（対象は `cap:alive-action`、skip は全員） | `players/{uid}.nightAction` |
| `PLAYER_SUBMIT_VOTE` | 生存者（`cap:alive-action`） | `players/{uid}.voteTarget` |
| `SNAPSHOT_ROOM` | Firestore listener | `room` ドキュメント全体（`status` / `phase` / `progress` 含む） |
| `SNAPSHOT_PLAYERS` | Firestore listener | `players` コレクション |
| `SNAPSHOT_EVENTS` | Firestore listener | `events` クエリ（直近解決表示用） |

### 3.2 Mermaid（画面レベル + ホスト/プレイヤーイベント）

```mermaid
stateDiagram-v2
  direction TB

  [*] --> entry: 初期

  entry --> in_room_sync: CREATE_ROOM / JOIN_ROOM\n[set joinedRoomId]

  state in_room_sync {
    [*] --> wait_record
    wait_record --> lobby: SNAPSHOT_ROOM\n[room.status=waiting]
    wait_record --> match: SNAPSHOT_ROOM\n[room.status=playing]
    wait_record --> results: SNAPSHOT_ROOM\n[room.status=finished]
    wait_record --> missing: SNAPSHOT_ROOM\n[room absent 永続]

    state match {
      [*] --> night: phase=night
      night --> day: PHASE_AUTO_ADVANCE\n/ ResolveNight 継続
      day --> vote: PHASE_AUTO_ADVANCE\n/ AdvanceDay
      vote --> night: PHASE_AUTO_ADVANCE\n/ ResolveVote 継続\n[day++]
      night --> results: PHASE_AUTO_ADVANCE\n/ ResolveNight 終了
      vote --> results: PHASE_AUTO_ADVANCE\n/ ResolveVote 終了
    }
  }

  lobby --> match: HOST_START_GAME
  entry --> lobby: 同上（snapshot 後）

  results --> entry: LEAVE_ROOM\n[退室]

  note right of in_room_sync
    joinedRoomId ≠ null ∧ room === null
    の間は wait_record（§4）
  end note
```

```mermaid
stateDiagram-v2
  direction LR

  state parallel_regions <<parallel>> {
    state cap_host {
      [*] --> off
      off --> on: cap:host guard
      on --> off: ¬cap:host
    }
    state cap_role_divine {
      [*] --> off
      off --> on: cap:role-divine guard
      on --> off: 条件外
    }
    state cap_alive_action {
      [*] --> off
      off --> on: cap:alive-action guard
      on --> off: 条件外
    }
  }
```

orthogonal 配置（概念）: `lobby` / `match/*` / `results` の **compound state の内部**で上記 parallel regions が常に存在し、各 orthogonality の on/off は §1.1 の guard のみで決まる（画面 ID の遷移とは独立）。

```mermaid
stateDiagram-v2
  direction TB
  state compound_in_room {
    state screen_lobby <<choice>>
    [*] --> screen_lobby
    screen_lobby --> lobby: deriveScreenId=lobby
    screen_lobby --> match_compound: deriveScreenId=match/*
    screen_lobby --> results: deriveScreenId=results
    screen_lobby --> in_room_guarded: guard≠ok

    state match_compound {
      [*] --> night
      night --> day
      day --> vote
      vote --> night
    }
    state parallel_ui <<parallel>> {
      state cap_host { off --> on }
      state cap_role_divine { off --> on }
      state cap_alive_action { off --> on }
    }
  }
```

プレイヤー提出は **画面を変えず** `players` 行だけ更新する。開始端末の `PHASE_AUTO_ADVANCE` だけが `rooms.status` / `phase` / `day` を core 規則で更新する。

## 4. Guard と未定義合成状態

core [`invariants.ts`](../packages/core/src/invariants.ts) / TLA `TypeInvariant` と揃えた **非法合成** と、UI が明示すべき **瞬間状態**（extended state 上の明示 guard）。

### 4.0 TLA `Inv_*` / core と presentation guard の対応

| TLA invariant | core `assertInvariants`（相当） | Record 上の違反シグナル | Presentation guard / 扱い |
|---------------|--------------------------------|-------------------------|---------------------------|
| `Inv_WaitingPhaseNull` | （型・書込経路で担保） | `waiting` ∧ `phase ≠ null` | `G:waiting_has_phase` → `in_room` エラー UI |
| `Inv_PlayingHasPhase` | 進行経路で `phase` 非 null | `playing` ∧ `phase = null` | `G:playing_null_phase` |
| `Inv_FinishedPhaseNull` | `finished` ⇒ `phase === null` | `finished` ∧ `phase ≠ null` | `G:finished_has_phase` |
| `Inv_NullPhaseOnlyWhenIdle` | 上記と整合 | `phase = null` ∧ `status = playing` | `G:playing_null_phase` と同義 |
| `Inv_WinnerImpliesFinished` | `winner` あり ⇒ `status === finished` | `winner` 設定済み ∧ `playing` | 通常到達しない；`G:playing_null_phase` 系と同様にエラー |
| `Inv_WinPendingWhilePlaying` | playing 中に勝敗確定カウント | 人数と `status`/`winner` の不整合 | ホスト進行・Rules 側；UI は snapshot 異常として扱う |
| `Inv_PlayingWinDetection` | playing 中 `wolves=0` やパリティ | 同上 | 同上 |
| （TLA に無い） | 死者の `vote` と対象付き `nightAction` | `players` 行 | Rules 拒否；死者の夜 skip は許可；`cap:alive-action` off |
| （TLA に無い） | vote 以外で `locked` 投票 | `players` 行 | core が進行時にリセット；UI は phase で region 制御 |

Session-only（Record invariant の外）:

| Guard ID | 条件 | 推奨 UI 意味 | 現行（`InRoomView` + copy） |
|----------|------|--------------|---------------------------|
| `G:in_room_no_room` | `joinedRoomId ≠ null` ∧ `room === null`（`roomListenState` 未設定のフォールバック） | 接続不能 | [`InRoomView`](../apps/web/src/views/InRoomView.tsx) + [`formatGuardMessage`](../apps/web/src/copy/guardMessages.ts)；ヘッダに部屋コード・退室 |
| `G:auth_pending` | `joinedRoomId ≠ null` ∧ `uid === null` | 認証待ち | 同上（退出はヘッダ **退室**） |
| `G:playing_null_phase` | `status=playing` ∧ `phase=null` | データ破損・競合 | 同上（退出はヘッダ **退室**） |
| `G:waiting_has_phase` | `status=waiting` ∧ `phase≠null` | 同上 | 同上 |
| `G:finished_has_phase` | `status=finished` ∧ `phase≠null` | 同上（TLA: `Inv_FinishedPhaseNull` 違反） | 同上 |

#### 4.0.1 Guard 別の主操作（退出）

| Guard / 画面 | 主操作 | `LEAVE_ROOM` 効果 |
|----------------|--------|-------------------|
| `lobby` / `match/*` / `results` ヘッダ | **退室** | Session + `utsukemono:session:v1` + 当該 `assignments` クリア → `entry` |
| `G:in_room_no_room_missing` / `G:playing_null_phase` / `G:waiting_has_phase` / `G:finished_has_phase` / `G:in_room_no_room` | ヘッダ **退室** | 同上 |
| `G:in_room_no_room_loading` / `G:auth_pending` | 待機文言のみ | ヘッダ **退室** のみ → `entry` |
| `G:host_no_assignments` | `room.status === playing` ∧ 開始端末以外（配役 `sessionStorage` なし） | 自動進行は発火しない | 他端末は `PhaseClock` のみ。締切超過で `data-stalled` と停止文言（[PhaseClock.tsx](../apps/web/src/views/PhaseClock.tsx)） |
| `G:host_not_host` | 配役なし端末が `commitHostAdvance` を試す | Rules / transaction で拒否 | `usePhaseDriver` は `enabled: false` |
| `G:advance_busy` | `advancingRef` または version 競合 | 二重進行防止 | `HostAdvanceConflictError` は静かに無視；`driverError` は致命エラーのみ |

### 4.1 Extended state: `joinedRoomId ∧ room === null`

実装では `roomListenState: 'pending' | 'ready' | 'absent'` を Session に保持し、`onSnapshot` の `exists()` で更新する。

| 部分状態 | 判定 | 推奨遷移先 UI |
|----------|------|----------------|
| 初回 snapshot 待ち | `joinedRoomId` 直後、unsubscribe 前 | `room_loading`（スピナー + 部屋コード表示） |
| 部屋ドキュメントなし | snapshot で `exists() === false` | `room_missing`（エラー。退出はヘッダ **退室**） |
| リスナー切断 | アプリ bug / 権限 | `room_error` |

提案 `deriveScreenId` 拡張:

```ts
if (joinedRoomId && room === null) {
  if (roomListenState === 'pending') return { screen: 'in_room', guard: 'G:in_room_no_room_loading' };
  if (roomListenState === 'absent') return { screen: 'in_room', guard: 'G:in_room_no_room_missing' };
}
```

### 4.2 `cap:alive-action` と core 境界

- **夜**: `setNightAction` は `phase === 'night'`、生存、`nightActionKind` あり、初夜占い設定を満たす場合のみ（[`night.ts`](../packages/core/src/game/night.ts) `canActAtNight`）。`setNightSkip` は夜なら死者・無能力役も含めて提出できる。早期完了は全員の skip または有効な対象提出を待つ。
- **投票**: `setVote` は `phase === 'vote'` かつ生存者のみ。
- 対象提出 UI は `cap:alive-action`。夜の「夜に行動しない」は死者・無能力役にも出す。

## 5. Information disclosure（UI が見せるもの）

Copy 層と View が **誰に何を見せるか** の契約。正本は [`apps/web/src/copy/`](../apps/web/src/copy/) と各 View。テスト例: [`apps/web/test/copy.test.ts`](../apps/web/test/copy.test.ts)。

| 情報 | Record / 入力 | 閲覧者 | 表示経路 |
|------|----------------|--------|----------|
| 表示名・色・生存 | `players` 公開行 | 部屋参加者 | [`PlayerRoster`](../apps/web/src/views/PlayerRoster.tsx) |
| 夜の提出 **済/未**（全員）／投票の提出 **済/未**（生存者のみ） | `players` の `nightAction`（対象または skip） / `voteTarget` の有無 | 部屋参加者 | [`deriveSurvivorSubmissionRows`](../apps/web/src/copy/formatSubmissionStatus.ts) — **対象プレイヤー ID は出さない**（`night` / `vote` のみ；`day` は空） |
| 夜／投票の **対象 ID** | 同上の target フィールド | 本人のみ（提出 UI） | Rules + 生存者 UI；他人の行は集計に使わない |
| 自分の役職 | `secrets/role` → Session `myRoleId` | 本人 | [`formatMyRoleCard`](../apps/web/src/copy/formatRoleCopy.ts)（マッチ中カード） |
| 占い結果 | `secrets/divine` → Session `divineLatest` | 占い師本人 | [`formatDivineReveal`](../apps/web/src/copy/formatDivineReveal.ts)（`cap:role-divine`） |
| 夜解決・投票集計（公開イベント） | `events` ペイロード | 部屋参加者 | [`formatGameEvents`](../apps/web/src/copy/formatGameEvents.ts) — core [`redactEventsForPublic`](../packages/core/src/game/eventsPublic.ts) で占い結果を除去（`copy.test` 参照） |
| 勝者陣営 | `room.winner` | 部屋参加者 | [`formatWinnerFactionLabel`](../apps/web/src/copy/formatRoleCopy.ts) |
| ルール上の役職一覧（配役前） | `rulePack` | ロビー参加者 | [`LobbyView`](../apps/web/src/views/LobbyView.tsx) の role-grid（**実際の誰が何役かではない**） |
| 全員の配役（平文） | 開始した端末の `sessionStorage` | ゲームを開始した端末のみ | Firestore 非公開；`PHASE_AUTO_ADVANCE` で必須 |
| 部屋コード | Session `joinedRoomId` | 参加者 | [`RoomShell`](../apps/web/src/views/RoomShell.tsx) ヘッダ（UID は表示しない） |
| 非法合成・接続異常 | Presentation guard | 参加者 | [`formatGuardMessage`](../apps/web/src/copy/guardMessages.ts) |
| ホスト進行不可用 | assignments 欠落（playing） | ホスト | [`HOST_NO_ASSIGNMENTS_MSG`](../apps/web/src/views/constants.ts)（`warn` 帯） |

**参加者の操作揃え:** 部屋に入った人は同じロビー設定・開始を見る。`HOST_START_GAME` は開始した端末に配役を残し、自動進行はその `utsukemono:assignments:{roomId}` を要求する（手動送りボタンはない）。

## 6. `sessionStorage` 仕様（契約）

| キー | 値 | 書込トリガ | 削除トリガ |
|------|-----|------------|------------|
| `utsukemono:session:v1` | JSON `{ v: 1, roomId, displayName, color }` | `CREATE_ROOM` / `JOIN_ROOM` 成功 | `LEAVE_ROOM` |
| `utsukemono:assignments:{roomId}` | JSON `{ playerId, roleId }[]`（平文） | `HOST_START_GAME` | `LEAVE_ROOM`（当該 roomId）／タブ終了 |

実装: [`apps/web/src/session/roomSession.ts`](../apps/web/src/session/roomSession.ts)。復帰判定: [`resumePlayer.ts`](../apps/web/src/session/resumePlayer.ts)。テスト: [`apps/web/test/roomSession.test.ts`](../apps/web/test/roomSession.test.ts)。

## 7. 参照

|  artifact | パス |
|-----------|------|
| 現行 UI 分岐 | [`apps/web/src/App.tsx`](../apps/web/src/App.tsx) + [`deriveLayoutZones`](../apps/web/src/presentation/deriveLayoutZones.ts) |
| ドメイン型 | [`packages/core/src/types.ts`](../packages/core/src/types.ts) `GameState` |
| フェーズ進行 | [`packages/core/src/game/advance.ts`](../packages/core/src/game/advance.ts) |
| ホスト transaction | [`apps/web/src/hostAdvanceTransaction.ts`](../apps/web/src/hostAdvanceTransaction.ts) |
| TLA 抽象機械 | [`formal/GamePhase.tla`](../formal/GamePhase.tla) |