import { describe, it, expect } from 'vitest';
import {
  createPlayingState,
  lockVotes,
  resolveVotePhase,
  rulePackJpStandard,
  setVote,
} from '../../src/index.js';

describe('tieVotePolicy: randomAmongTied', () => {
  it('同票候補から rng で一人処刑する', () => {
    let state = createPlayingState({
      rulePack: rulePackJpStandard,
      assignments: [
        { playerId: 'a', roleId: 'villager' },
        { playerId: 'b', roleId: 'villager' },
        { playerId: 'c', roleId: 'villager' },
        { playerId: 'd', roleId: 'werewolf' },
      ],
      settings: {
        tieVotePolicy: 'randomAmongTied',
        seerActsOnFirstNight: true,
        phaseDurationsSeconds: { night: 30, day: 60, vote: 30 },
      },
      day: 1,
    });
    state = { ...state, phase: 'vote' };
    state = setVote(state, 'a', 'b');
    state = setVote(state, 'b', 'a');
    state = setVote(state, 'c', 'b');
    state = setVote(state, 'd', 'a');
    state = lockVotes(state);
    const first = resolveVotePhase(state, rulePackJpStandard, () => 0);
    const second = resolveVotePhase(state, rulePackJpStandard, () => 0.99);
    expect(['a', 'b']).toContain(first.eliminatedId);
    expect(['a', 'b']).toContain(second.eliminatedId);
    expect(first.eliminatedId).not.toBe(second.eliminatedId);
    expect(first.tiedPlayerIds.sort()).toEqual(['a', 'b']);
  });
});