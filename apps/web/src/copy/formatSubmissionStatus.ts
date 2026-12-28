import type { PlayerRow } from '../gameHost.js';
import type { RoomSnapshot } from '../presentation/types.js';

export type SubmissionStatusRow = {
  playerId: string;
  displayName: string;
  color: string;
  statusLabel: '済' | '未';
};

/** 生存者の夜/投票は全員に 済/未 のみ（対象 ID は出さない）。昼は呼び出し側で表示しない。 */
export function deriveSurvivorSubmissionRows(
  room: Pick<RoomSnapshot, 'phase'>,
  players: PlayerRow[],
): SubmissionStatusRow[] {
  if (room.phase !== 'night' && room.phase !== 'vote') return [];

  return players
    .filter((p) => p.isAlive)
    .map((p) => {
      const submitted =
        room.phase === 'night'
          ? Boolean(p.nightAction?.targetId)
          : Boolean(p.voteTarget);
      return {
        playerId: p.id,
        displayName: p.displayName,
        color: p.color,
        statusLabel: submitted ? '済' : '未',
      };
    });
}