import type { GameState, PhaseId, RulePack, RulePackSettings } from '../types.js';
import { canActAtNight } from './night.js';

export function phaseDurationSeconds(
  settings: RulePackSettings,
  phase: PhaseId,
): number {
  const d = settings.phaseDurationsSeconds;
  if (phase === 'night') return d.night;
  if (phase === 'day') return d.day;
  return d.vote;
}

export function isNightPhaseComplete(state: GameState, rulePack: RulePack): boolean {
  if (state.phase !== 'night') return false;
  for (const player of state.players) {
    if (!player.isAlive) continue;
    if (!canActAtNight(state, player.id, rulePack)) continue;
    const draft = state.nightActions.find((n) => n.playerId === player.id);
    if (!draft?.targetId) return false;
  }
  return true;
}

export function isVotePhaseComplete(state: GameState): boolean {
  if (state.phase !== 'vote') return false;
  for (const player of state.players) {
    if (!player.isAlive) continue;
    const draft = state.votes.find((v) => v.voterId === player.id);
    if (!draft?.targetId) return false;
  }
  return true;
}