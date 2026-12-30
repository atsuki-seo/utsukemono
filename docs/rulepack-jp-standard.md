# RulePack-JP-Standard

[← ドキュメント一覧](README.md)

KBN（[人狼ゲームの遊び方](https://jinro-rule.kbn.one/rule)）の夜→昼→投票と勝利条件をベースにしたデフォルト。実装: `packages/core/src/rulepack/rulePackJpStandard.ts`。

## 同票時の処刑（`tieVotePolicy`）

**Why:** 最多票が複数人のときの処刑有無をコードとルール説明で一意にしたい。

**採用:** `noExecutionOnTie` — 同点トップが複数ならその日は処刑なし。夜へ進み、襲撃は通常どおり。

**Why not 同票トップからランダム処刑か:** 対面・ブラウザ道場では「同票＝吊られない」が多く、[wwolfjs](https://www.npmjs.com/package/wwolfjs) も `player: null` で処刑なし。ランダムは体感の不公平が出やすい。

**Why not AIWolf 方式（再投票→同票ならランダム）か:** 大会向けで会話なし再投票の UI・タイマーが重い。型 `revoteThenRandom` は将来用に残し、初回は実装しない（[scope.md](scope.md) のタイマー方針と同様）。

| 出典 | 同票時 | URL |
|------|--------|-----|
| wwolfjs | 処刑なし | https://www.npmjs.com/package/wwolfjs |
| werewolf-together | `eliminatedId = null` | https://github.com/sant24/werewolf-together |
| RulesPal | 同数では処刑なし | https://www.rulespal.com/werewolf/faq/tied-lynch-vote |
| 国際 AIWolf | 再投票→ランダム | https://aiwolf.github.io/CompetitionProtocolDivision/en/regulation.html |
| KBN 公式 | 最多票のみ言及（同票は未記載） | https://jinro-rule.kbn.one/rule |

## 夜行動の解決順

**採用:** `protect` → `kill` → `divine`

**Why not 占いを襲撃前にするか:** 進行上の差はほぼ結果表示タイミングのみ。日本語表で護衛・襲撃の順を先に固定する説明が多いため、この順にそろえた。

## 初日占い

**採用:** `seerActsOnFirstNight`（既定 `true`）で ON/OFF。

**Why not 常に ON 固定か:** テーブルによっては初夜占い無し。ルールパック設定一つで切り替え可能にした。

## 役職人数（`roleCounts`）

**採用:** ロビーで各役職の人数を `settings.roleCounts` に持つ。入力は ± ステッパー（1 刻み、0〜30）。開始時の合計は参加者数と一致し、人狼は 1 以上。

**既定:** 参加者数に対し、従来の固定配役と同じ（2人: 村1狼1、3人: 占いを追加、4人以上: 騎士を追加し余りは村人）。

## フェーズ制限時間

**採用:** `phaseDurationsSeconds` は 15 秒以上 600 秒以下、15 秒刻み。ロビー入力は ± ステッパー。

## 夜の行動しない

**採用:** 夜は対象提出に加え `{ skip: true }` を提出できる。死者と夜の仕事がない役も skip する。早期完了は全員の提出を待つ。

## 役職・勝利

村人・人狼・占い師・騎士。二陣営勝利 + `winPredicates[]` で第三陣営を型だけ拡張可能。UI 文言は各 `RoleDefinition.ui`（Web はハードコードしない）。