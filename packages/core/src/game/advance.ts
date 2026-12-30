import type { GameState, PhaseId, RulePack } from '../types.js';
import { assertInvariants } from '../invariants.js';
import { resolveNight, lockNightActions } from './night.js';
import { lockVotes, resolveVotePhase } from './vote.js';
import { applyWinner } from './win.js';
import { clearEphemeralActions, killPlayer } from './state.js';

export function advancePhase(
  state: GameState,
  rulePack: RulePack,
  rng: () => number = Math.random,
): { state: GameState; events: GameEvent[] } {
  if (state.status !== 'playing' || state.phase === null) {
    throw new Error('進行できない状態です');
  }
  const events: GameEvent[] = [];
  let next = state;

  if (next.phase === 'night') {
    next = lockNightActions(next);
    const { state: afterNight, resolution } = resolveNight(next, rulePack, rng);
    next = afterNight;
    events.push({ type: 'night_resolved', resolution });
    next = applyWinner(next, rulePack);
    if (next.status === 'finished') {
      next = clearEphemeralActions(next);
      next = { ...next, phase: null };
      assertInvariants(next, rulePack);
      return { state: next, events };
    }
    next = clearEphemeralActions(next);
    next = { ...next, phase: 'day' };
    events.push({ type: 'phase_changed', phase: 'day', day: next.day });
  } else if (next.phase === 'day') {
    next = { ...next, phase: 'vote' };
    events.push({ type: 'phase_changed', phase: 'vote', day: next.day });
  } else if (next.phase === 'vote') {
    next = lockVotes(next);
    const tally = resolveVotePhase(next, rulePack, rng);
    events.push({ type: 'vote_resolved', tally });
    if (tally.eliminatedId) {
      next = killPlayer(next, tally.eliminatedId);
      events.push({ type: 'player_eliminated', playerId: tally.eliminatedId });
    }
    next = applyWinner(next, rulePack);
    next = clearEphemeralActions(next);
    if (next.status === 'finished') {
      next = { ...next, phase: null };
      assertInvariants(next, rulePack);
      return { state: next, events };
    }
    next = { ...next, phase: 'night', day: next.day + 1 };
    events.push({ type: 'phase_changed', phase: 'night', day: next.day });
  } else {
    throw new Error(`未知のフェーズ: ${next.phase}`);
  }

  assertInvariants(next, rulePack);
  return { state: next, events };
}

export type GameEvent =
  | {
      type: 'phase_changed';
      phase: PhaseId;
      day: number;
    }
  | {
      type: 'night_resolved';
      resolution: import('./night.js').NightResolution;
    }
  | {
      type: 'vote_resolved';
      tally: import('./vote.js').VoteTallyResult;
    }
  | { type: 'player_eliminated'; playerId: string };