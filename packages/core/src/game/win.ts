import type { GameState, RulePack, WinnerInfo } from '../types.js';
import { getRoleById } from './roles.js';

export function computeWinner(
  state: GameState,
  rulePack: RulePack,
): WinnerInfo {
  const alive = state.players.filter((p) => p.isAlive);
  const wolves = alive.filter(
    (p) => getRoleById(rulePack, p.roleId)?.factionId === 'werewolf',
  );
  const villageAligned = alive.filter(
    (p) => getRoleById(rulePack, p.roleId)?.factionId === 'village',
  );

  if (wolves.length === 0) {
    return {
      factionId: 'village',
      predicateId: 'villageEliminateWolves',
    };
  }
  if (wolves.length >= villageAligned.length) {
    return {
      factionId: 'werewolf',
      predicateId: 'wolvesParity',
    };
  }
  return null;
}

export function applyWinner(state: GameState, rulePack: RulePack): GameState {
  if (state.winner !== null) return state;
  const winner = computeWinner(state, rulePack);
  if (winner === null) return state;
  return {
    ...state,
    status: 'finished',
    phase: null,
    winner,
  };
}