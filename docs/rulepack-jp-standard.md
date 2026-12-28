# RulePack-JP-Standard

KBN（[人狼ゲームの遊び方](https://jinro-rule.kbn.one/rule)）の夜→昼→投票サイクルと勝利条件をベースにしたデフォルトルールパック。

## 同票時の処刑（`tieVotePolicy`）

| 出典 | 同票時の扱い | URL |
|------|----------------|-----|
| KBN 公式ルール | 最多票のみ言及（同票の明文なし） | https://jinro-rule.kbn.one/rule |
| [wwolfjs](https://www.npmjs.com/package/wwolfjs) | 同点時は `player.lynched` の `player` が `null`（処刑なし） | https://www.npmjs.com/package/wwolfjs |
| werewolf-together（OSS） | 最多が複数なら `eliminatedId = null` | https://github.com/sant24/werewolf-together |
| RulesPal（公式系ルールブック要約） | 同数では処刑なし（再投票はハウスルール） | https://www.rulespal.com/werewolf/faq/tied-lynch-vote |
| 国際 AIWolf 大会規定 | 再投票1回→なお同票ならランダム | https://aiwolf.github.io/CompetitionProtocolDivision/en/regulation.html |

### 採用: `noExecutionOnTie`

**意味**: 票の最多得票数が複数プレイヤーで同点のとき、その日の処刑は行わない。ゲームは夜フェーズへ進み、襲撃は通常どおり解決する。

身内向けの対面人狼・ブラウザ道場と [wwolfjs](https://www.npmjs.com/package/wwolfjs) の参照実装に揃え、同票でランダム処刑による不満を避ける。大会向けの再投票＋ランダムは `tieVotePolicy: 'revoteThenRandom'` として型だけ拡張可能とし、初回実装では未使用。

## 夜行動の解決順

`nightResolutionOrder`: **護衛（protect）→ 襲撃（kill）→ 占い（divine）**

護衛が有効な場合に襲撃を無効化してから、占い結果を確定する（占いは結果にゲーム進行への影響なし）。多くの日本語公開ルールセットで護衛・襲撃の順が先に明示されるため。

## 初日占い

`seerActsOnFirstNight`（既定 `true`）でルールパック設定により ON/OFF。OFF のとき占い師は 1 日目の夜に占えない。

## 役職（UI は `packages/core` の `rulePackJpStandard` を参照）

村人・人狼・占い師・騎士。勝利は村人陣営（人狼全滅）と人狼陣営（人狼数 ≥ 村側生存数）の二系統。`winPredicates[]` で第三陣営を将来追加可能。