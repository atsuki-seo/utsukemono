import { describe, it, expect } from 'vitest';
import {
  createPlayingState,
  lockVotes,
  resolveVotePhase,
  rulePackJpStandard,
  setVote,
} from '../../src/index.js';

describe('tieVotePolicy: noExecutionOnTie', () => {
  it('2票同票のとき処刑者なし', () => {
    let state = createPlayingState({
      rulePack: rulePackJpStandard,
      assignments: [
        { playerId: 'a', roleId: 'villager' },
        { playerId: 'b', roleId: 'villager' },
        { playerId: 'c', roleId: 'villager' },
        { playerId: 'd', roleId: 'werewolf' },
      ],
      day: 1,
    });
    state = { ...state, phase: 'vote' };
    state = setVote(state, 'a', 'b');
    state = setVote(state, 'b', 'a');
    state = setVote(state, 'c', 'b');
    state = setVote(state, 'd', 'a');
    state = lockVotes(state);
    const result = resolveVotePhase(state, rulePackJpStandard, () => 0);
    expect(result.eliminatedId).toBeNull();
    expect(result.tiedPlayerIds.sort()).toEqual(['a', 'b']);
  });
});