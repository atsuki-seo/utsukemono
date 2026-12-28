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