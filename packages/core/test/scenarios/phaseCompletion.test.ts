import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import {
  createPlayingState,
  isNightPhaseComplete,
  isVotePhaseComplete,
  rulePackJpStandard,
  setNightAction,
  setNightSkip,
  setVote,
} from '../../src/index.js';

const fixtureDir = path.dirname(fileURLToPath(import.meta.url));
const fourPlayers = JSON.parse(
  readFileSync(path.join(fixtureDir, '../fixtures/fourPlayers.json'), 'utf8'),
) as {
  assignments: { playerId: string; roleId: string }[];
  settings: typeof rulePackJpStandard.defaultSettings;
};

describe('phaseCompletion', () => {
  it('night early completion requires every player to act or skip', () => {
    const { assignments, settings } = fourPlayers;
    let state = createPlayingState({
      rulePack: rulePackJpStandard,
      assignments,
      settings,
    });
    expect(isNightPhaseComplete(state, rulePackJpStandard)).toBe(false);
    const villager = assignments.find((a) => a.roleId === 'villager')!.playerId;
    for (const a of assignments) {
      if (a.roleId === 'villager') {
        state = setNightSkip(state, a.playerId);
        continue;
      }
      state = setNightAction(state, a.playerId, villager, rulePackJpStandard);
    }
    expect(isNightPhaseComplete(state, rulePackJpStandard)).toBe(true);
  });

  it('night stays open until a player with no night job skips', () => {
    const { assignments, settings } = fourPlayers;
    let state = createPlayingState({
      rulePack: rulePackJpStandard,
      assignments,
      settings,
    });
    const villager = assignments.find((a) => a.roleId === 'villager')!.playerId;
    for (const a of assignments) {
      if (a.roleId === 'villager') continue;
      state = setNightAction(state, a.playerId, villager, rulePackJpStandard);
    }
    expect(isNightPhaseComplete(state, rulePackJpStandard)).toBe(false);
    state = setNightSkip(state, villager);
    expect(isNightPhaseComplete(state, rulePackJpStandard)).toBe(true);
  });

  it('night stays open until a dead player skips', () => {
    const { assignments, settings } = fourPlayers;
    let state = createPlayingState({
      rulePack: rulePackJpStandard,
      assignments,
      settings,
    });
    const villager = assignments.find((a) => a.roleId === 'villager')!.playerId;
    state = {
      ...state,
      players: state.players.map((p) =>
        p.id === villager ? { ...p, isAlive: false } : p,
      ),
    };
    const livingTarget = assignments.find(
      (a) => a.playerId !== villager && a.roleId !== 'werewolf',
    )!.playerId;
    for (const a of assignments) {
      if (a.playerId === villager) continue;
      state = setNightAction(state, a.playerId, livingTarget, rulePackJpStandard);
    }
    expect(isNightPhaseComplete(state, rulePackJpStandard)).toBe(false);
    state = setNightSkip(state, villager);
    expect(isNightPhaseComplete(state, rulePackJpStandard)).toBe(true);
  });

  it('vote early completion requires every living voter', () => {
    const { assignments, settings } = fourPlayers;
    let state = createPlayingState({
      rulePack: rulePackJpStandard,
      assignments,
      settings,
    });
    state = { ...state, phase: 'vote' };
    expect(isVotePhaseComplete(state)).toBe(false);
    for (const p of state.players) {
      const target = state.players.find((x) => x.id !== p.id)!;
      state = setVote(state, p.id, target.id);
    }
    expect(isVotePhaseComplete(state)).toBe(true);
  });
});