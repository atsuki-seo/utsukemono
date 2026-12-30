import {
  advancePhase,
  createPlayingState,
  encryptRoleForPlayer,
  type GameState,
  type RulePack,
  setNightAction,
  setNightSkip,
  setVote,
} from '@utsukemono/core';

export type NightActionSubmission =
  | { targetId: string; skip?: false }
  | { skip: true; targetId?: never };

export type PlayerRow = {
  id: string;
  displayName: string;
  color: string;
  isAlive: boolean;
  nightAction?: NightActionSubmission;
  voteTarget?: string;
};

export function shuffleAssignments(
  playerIds: string[],
  roleIds: string[],
): { playerId: string; roleId: string }[] {
  const roles = [...roleIds];
  for (let i = roles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [roles[i], roles[j]] = [roles[j]!, roles[i]!];
  }
  return playerIds.map((playerId, idx) => ({
    playerId,
    roleId: roles[idx]!,
  }));
}

export async function buildStartPayload(
  assignments: { playerId: string; roleId: string }[],
) {
  const secrets: Record<string, Awaited<ReturnType<typeof encryptRoleForPlayer>>> = {};
  for (const a of assignments) {
    secrets[a.playerId] = await encryptRoleForPlayer(a.roleId);
  }
  return { secrets };
}

export function stateFromRoom(
  rulePack: RulePack,
  room: {
    status: string;
    phase: string | null;
    day: number;
    settings: RulePack['defaultSettings'];
    publicState?: { lastProtectedTargetId?: string | null };
  },
  rows: PlayerRow[],
  assignments: { playerId: string; roleId: string }[],
): GameState {
  const state = createPlayingState({
    rulePack,
    assignments,
    settings: room.settings,
    day: room.day || 1,
  });
  return {
    ...state,
    phase: (room.phase as GameState['phase']) ?? state.phase,
    players: state.players.map((p) => {
      const row = rows.find((r) => r.id === p.id);
      return { ...p, isAlive: row?.isAlive ?? p.isAlive };
    }),
    nightActions: state.nightActions.map((n) => {
      const row = rows.find((r) => r.id === n.playerId);
      return {
        ...n,
        targetId:
          row?.nightAction && 'targetId' in row.nightAction
            ? (row.nightAction.targetId ?? null)
            : null,
        skip: Boolean(row?.nightAction && 'skip' in row.nightAction && row.nightAction.skip),
        locked: false,
      };
    }),
    votes: state.votes.map((v) => {
      const row = rows.find((r) => r.id === v.voterId);
      return {
        ...v,
        targetId: row?.voteTarget ?? null,
        locked: false,
      };
    }),
    lastProtectedTargetId: room.publicState?.lastProtectedTargetId ?? null,
  };
}

export function applyNightVotes(
  state: GameState,
  rulePack: RulePack,
  rows: PlayerRow[],
  assignments: { playerId: string; roleId: string }[],
): GameState {
  let s = stateFromRoom(rulePack, { status: 'playing', phase: 'night', day: state.day, settings: state.settings }, rows, assignments);
  for (const row of rows) {
    if (row.nightAction && 'skip' in row.nightAction && row.nightAction.skip) {
      try {
        s = setNightSkip(s, row.id);
      } catch {
        /* 無効行動はホストが無視 */
      }
      continue;
    }
    if (row.nightAction && 'targetId' in row.nightAction && row.nightAction.targetId) {
      try {
        s = setNightAction(s, row.id, row.nightAction.targetId, rulePack);
      } catch {
        /* 無効行動はホストが無視 */
      }
    }
  }
  return s;
}

export function applyDayVotes(
  state: GameState,
  rulePack: RulePack,
  rows: PlayerRow[],
  assignments: { playerId: string; roleId: string }[],
): GameState {
  let s = stateFromRoom(rulePack, { status: 'playing', phase: 'vote', day: state.day, settings: state.settings }, rows, assignments);
  for (const row of rows) {
    if (row.voteTarget) {
      try {
        s = setVote(s, row.id, row.voteTarget);
      } catch {
        /* skip */
      }
    }
  }
  return s;
}

export function hostAdvance(
  state: GameState,
  rulePack: RulePack,
  rows: PlayerRow[],
  assignments: { playerId: string; roleId: string }[],
) {
  let s = state;
  if (s.phase === 'night') {
    s = applyNightVotes(s, rulePack, rows, assignments);
  } else if (s.phase === 'vote') {
    s = applyDayVotes(s, rulePack, rows, assignments);
  }
  return advancePhase(s, rulePack);
}