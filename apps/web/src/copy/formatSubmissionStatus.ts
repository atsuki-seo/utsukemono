import type { PlayerRow } from '../gameHost.js';
import type { RoomSnapshot } from '../presentation/types.js';

export type SubmissionStatusRow = {
  playerId: string;
  displayName: string;
  color: string;
  statusLabel: '済' | '未';
};

function nightSubmitted(player: PlayerRow): boolean {
  const action = player.nightAction;
  if (!action) return false;
  if ('skip' in action && action.skip) return true;
  return Boolean('targetId' in action && action.targetId);
}

/** 夜は全員、投票は生存者に 済/未 のみ（対象 ID は出さない）。昼は呼び出し側で表示しない。 */
export function deriveSurvivorSubmissionRows(
  room: Pick<RoomSnapshot, 'phase'>,
  players: PlayerRow[],
): SubmissionStatusRow[] {
  if (room.phase !== 'night' && room.phase !== 'vote') return [];

  return players
    .filter((p) => room.phase === 'night' || p.isAlive)
    .map((p) => {
      const submitted =
        room.phase === 'night' ? nightSubmitted(p) : Boolean(p.voteTarget);
      return {
        playerId: p.id,
        displayName: p.displayName,
        color: p.color,
        statusLabel: submitted ? '済' : '未',
      };
    });
}