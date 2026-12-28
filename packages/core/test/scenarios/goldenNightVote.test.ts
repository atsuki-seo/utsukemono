import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import {
  assertInvariants,
  advancePhase,
  createPlayingState,
  rulePackJpStandard,
  setNightAction,
  setVote,
} from '../../src/index.js';

const fixtureDir = path.dirname(fileURLToPath(import.meta.url));
const fourPlayers = JSON.parse(
  readFileSync(path.join(fixtureDir, '../fixtures/fourPlayers.json'), 'utf8'),
);

describe('golden: 4人 1夜目→昼→投票', () => {
  it('襲撃と同票で処刑なしのあと2夜目へ', () => {
    let state = createPlayingState({
      rulePack: rulePackJpStandard,
      assignments: fourPlayers.assignments,
      settings: fourPlayers.settings,
    });
    assertInvariants(state, rulePackJpStandard);

    state = setNightAction(state, 'p2', 'p1', rulePackJpStandard);
    state = setNightAction(state, 'p3', 'p2', rulePackJpStandard);
    state = setNightAction(state, 'p4', 'p3', rulePackJpStandard);

    let step = advancePhase(state, rulePackJpStandard, () => 0);
    state = step.state;
    expect(step.events.some((e) => e.type === 'night_resolved')).toBe(true);
    expect(state.phase).toBe('day');
    expect(state.players.find((p) => p.id === 'p1')?.isAlive).toBe(false);
    assertInvariants(state, rulePackJpStandard);

    step = advancePhase(state, rulePackJpStandard);
    state = step.state;
    expect(state.phase).toBe('vote');

    state = setVote(state, 'p2', 'p4');
    state = setVote(state, 'p3', 'p2');
    state = setVote(state, 'p4', 'p3');

    step = advancePhase(state, rulePackJpStandard);
    state = step.state;
    const voteEvent = step.events.find((e) => e.type === 'vote_resolved');
    expect(voteEvent && voteEvent.type === 'vote_resolved').toBe(true);
    if (voteEvent?.type === 'vote_resolved') {
      expect(voteEvent.tally.eliminatedId).toBeNull();
      expect(voteEvent.tally.tiedPlayerIds.length).toBeGreaterThan(1);
    }
    expect(state.phase).toBe('night');
    expect(state.day).toBe(2);
    assertInvariants(state, rulePackJpStandard);
  });
});