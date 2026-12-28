export type ResumeRoomStatus = 'waiting' | 'playing' | 'finished' | null;

export type ResumeDecision =
  | { action: 'restore_session_only' }
  | { action: 'upsert_player_row' };

/**
 * タブ復帰時に players/{uid} へ触るかどうか。
 * 観測: Rules は playing 中の本人 update を night/vote のみに制限するため、
 * 既存行があるときは session の joinedRoomId 復元だけで再接続できる。
 */
export function decideResumePlayerTouch(params: {
  playerRowExists: boolean;
  roomStatus: ResumeRoomStatus;
}): ResumeDecision {
  if (params.playerRowExists) {
    return { action: 'restore_session_only' };
  }
  if (params.roomStatus === 'waiting') {
    return { action: 'upsert_player_row' };
  }
  return { action: 'restore_session_only' };
}