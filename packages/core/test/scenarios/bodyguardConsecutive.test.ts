import { describe, it, expect } from 'vitest';
import {
  advancePhase,
  createPlayingState,
  rulePackJpStandard,
  setNightAction,
} from '../../src/index.js';

describe('護衛連続不可', () => {
  it('前夜と同じ対象は護衛できない', () => {
    let state = createPlayingState({
      rulePack: rulePackJpStandard,
      assignments: [
        { playerId: 'p1', roleId: 'werewolf' },
        { playerId: 'p2', roleId: 'villager' },
        { playerId: 'p3', roleId: 'seer' },
        { playerId: 'p4', roleId: 'bodyguard' },
      ],
    });
    state = setNightAction(state, 'p1', 'p3', rulePackJpStandard);
    state = setNightAction(state, 'p4', 'p3', rulePackJpStandard);
    const afterNight = advancePhase(state, rulePackJpStandard, () => 0);
    state = afterNight.state;
    expect(state.lastProtectedTargetId).toBe('p3');
    expect(state.phase).toBe('day');

    const step = advancePhase(state, rulePackJpStandard);
    state = step.state;
    expect(state.phase).toBe('vote');
    const step2 = advancePhase(state, rulePackJpStandard);
    state = step2.state;
    expect(state.phase).toBe('night');
    expect(state.day).toBe(2);

    expect(() =>
      setNightAction(state, 'p4', 'p3', rulePackJpStandard),
    ).toThrow(/連続/);
    expect(() =>
      setNightAction(state, 'p4', 'p1', rulePackJpStandard),
    ).not.toThrow();
  });
});