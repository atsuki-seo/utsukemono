import type { GameState, PhaseId, RulePack } from './types.js';
import { getRoleById } from './game/roles.js';

export class InvariantViolation extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvariantViolation';
  }
}

function alivePlayers(state: GameState): GameState['players'] {
  return state.players.filter((p) => p.isAlive);
}

export function assertInvariants(state: GameState, rulePack: RulePack): void {
  if (state.status === 'finished') {
    if (state.phase !== null) {
      throw new InvariantViolation('finished のあとフェーズが残っている');
    }
  }

  for (const p of state.players) {
    if (!p.isAlive) {
      const vote = state.votes.find((v) => v.voterId === p.id);
      if (vote?.targetId) {
        throw new InvariantViolation('死者が投票している');
      }
      const night = state.nightActions.find((n) => n.playerId === p.id);
      if (night?.targetId) {
        throw new InvariantViolation('死者が夜行動している');
      }
    }
  }

  if (state.phase !== 'vote') {
    for (const v of state.votes) {
      if (v.locked) {
        throw new InvariantViolation('vote フェーズ以外で投票が確定している');
      }
    }
  }

  if (state.phase !== 'night') {
    for (const n of state.nightActions) {
      if (n.locked) {
        throw new InvariantViolation('night フェーズ以外で夜行動が確定している');
      }
    }
  }

  if (state.winner !== null && state.status !== 'finished') {
    throw new InvariantViolation('勝者がいるのに finished ではない');
  }

  const wolves = alivePlayers(state).filter(
    (p) => getRoleById(rulePack, p.roleId)?.factionId === 'werewolf',
  );
  const villagers = alivePlayers(state).filter(
    (p) => getRoleById(rulePack, p.roleId)?.factionId === 'village',
  );
  if (state.status === 'playing' && wolves.length === 0 && state.winner === null) {
    throw new InvariantViolation('人狼不在なのに勝利未確定');
  }
  if (
    state.status === 'playing' &&
    wolves.length > 0 &&
    wolves.length >= villagers.length &&
    state.winner === null
  ) {
    throw new InvariantViolation('人狼パリティなのに勝利未確定');
  }
}

export function phaseAllowsNightActions(
  phase: PhaseId | null,
  day: number,
  settings: GameState['settings'],
): boolean {
  if (phase !== 'night') return false;
  if (day === 1 && !settings.seerActsOnFirstNight) {
    return true;
  }
  return true;
}