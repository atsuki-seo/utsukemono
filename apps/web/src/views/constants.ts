/** Player accent colors (CD path-filter oracle: touches apps/web). */
export const PLAYER_COLOR_OPTIONS = [
  '#e85d4c',
  '#4cae8f',
  '#5b8def',
  '#e8b84a',
  '#b06ad4',
  '#6ad4b0',
] as const;

export type PlayerColor = (typeof PLAYER_COLOR_OPTIONS)[number];

export const HOST_NO_ASSIGNMENTS_MSG =
  'ホスト用配役がこの端末にありません。フェーズ進行はゲームを開始した端末でのみ行えます。';

/** ロビーでホストに常設表示。開始・進行はこのタブ限定；他タブでは役職確認・夜/投票提出は可。 */
export const HOST_TAB_HINT_MSG =
  'ゲームの開始とフェーズ進行は、このブラウザタブでのみ行えます。別タブや配役データを削除した端末では進行できません。役職の確認と夜・投票の提出は他のタブでも可能です。';