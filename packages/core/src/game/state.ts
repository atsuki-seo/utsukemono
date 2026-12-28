import type {
  GameState,
  PlayerId,
  PlayerPrivate,
  RulePack,
  RulePackSettings,
} from '../types.js';
import { getRoleById } from './roles.js';

export function createPlayingState(params: {
  rulePack: RulePack;
  assignments: { playerId: PlayerId; roleId: string }[];
  settings?: Partial<RulePackSettings>;
  day?: number;
}): GameState {
  const settings = { ...params.rulePack.defaultSettings, ...params.settings };
  const players: PlayerPrivate[] = params.assignments.map((a) => ({
    id: a.playerId,
    roleId: a.roleId,
    isAlive: true,
  }));

  return {
    status: 'playing',
    phase: 'night',
    day: params.day ?? 1,
    settings,
    rulePackId: params.rulePack.id,
    players,
    nightActions: players
      .filter((p) => getRoleById(params.rulePack, p.roleId)?.nightActionKind)
      .map((p) => ({ playerId: p.id, targetId: null, locked: false })),
    votes: players.map((p) => ({
      voterId: p.id,
      targetId: null,
      locked: false,
    })),
    winner: null,
    lastProtectedTargetId: null,
  };
}

export function findPlayer(
  state: GameState,
  playerId: PlayerId,
): PlayerPrivate | undefined {
  return state.players.find((p) => p.id === playerId);
}

export function killPlayer(state: GameState, playerId: PlayerId): GameState {
  return {
    ...state,
    players: state.players.map((p) =>
      p.id === playerId ? { ...p, isAlive: false } : p,
    ),
  };
}

export function clearEphemeralActions(state: GameState): GameState {
  return {
    ...state,
    nightActions: state.nightActions.map((n) => ({
      ...n,
      targetId: null,
      locked: false,
    })),
    votes: state.votes.map((v) => ({
      ...v,
      targetId: null,
      locked: false,
    })),
  };
}