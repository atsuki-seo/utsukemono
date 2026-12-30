import { describe, expect, it } from 'vitest';
import {
  canStartWithRoleCounts,
  defaultRoleCounts,
  nextLobbyRoleCounts,
  reconcileRoleCounts,
  roleIdsFromCounts,
} from '../../src/index.js';

describe('roleCounts', () => {
  it('matches the previous start deal for five players', () => {
    expect(defaultRoleCounts(5)).toEqual({
      villager: 2,
      werewolf: 1,
      seer: 1,
      bodyguard: 1,
    });
    expect(roleIdsFromCounts(defaultRoleCounts(5))).toEqual([
      'villager',
      'villager',
      'werewolf',
      'seer',
      'bodyguard',
    ]);
  });

  it('lets the host start only when counts fill the roster and include a wolf', () => {
    expect(canStartWithRoleCounts(defaultRoleCounts(5), 5)).toBe(true);
    expect(
      canStartWithRoleCounts({ villager: 3, werewolf: 1, seer: 1, bodyguard: 1 }, 5),
    ).toBe(false);
    expect(
      canStartWithRoleCounts({ villager: 4, werewolf: 0, seer: 1, bodyguard: 0 }, 5),
    ).toBe(false);
  });

  it('fills leftover seats with villagers when the roster grows', () => {
    expect(
      reconcileRoleCounts({ villager: 1, werewolf: 1, seer: 1, bodyguard: 1 }, 5),
    ).toEqual({ villager: 2, werewolf: 1, seer: 1, bodyguard: 1 });
  });

  it('keeps a host deal that already matches the roster on first lobby visit', () => {
    expect(
      nextLobbyRoleCounts({
        current: { villager: 2, werewolf: 0, seer: 0, bodyguard: 0 },
        playerCount: 2,
        previousPlayerCount: null,
      }),
    ).toBeNull();
  });

  it('upgrades the previous default deal when another player joins', () => {
    expect(
      nextLobbyRoleCounts({
        current: defaultRoleCounts(1),
        playerCount: 2,
        previousPlayerCount: 1,
      }),
    ).toEqual(defaultRoleCounts(2));
  });

  it('keeps a custom deal and fills villagers when the roster grows', () => {
    expect(
      nextLobbyRoleCounts({
        current: { villager: 0, werewolf: 1, seer: 0, bodyguard: 0 },
        playerCount: 2,
        previousPlayerCount: 1,
      }),
    ).toEqual({ villager: 1, werewolf: 1, seer: 0, bodyguard: 0 });
  });
});
