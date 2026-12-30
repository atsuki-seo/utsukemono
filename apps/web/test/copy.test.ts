import { rulePackJpStandard } from '@utsukemono/core';
import type { GameEvent } from '@utsukemono/core';
import { describe, expect, it } from 'vitest';
import {
  deriveSurvivorSubmissionRows,
  formatGameEvents,
  formatPhaseHeading,
} from '../src/copy/index.js';
import type { PlayerRow } from '../src/gameHost.js';

const rulePack = rulePackJpStandard;
const ctx = {
  rulePack,
  playerName: (id: string) => (id === 'p2' ? '村人B' : id),
};

describe('formatPhaseHeading', () => {
  it('labels match phases', () => {
    expect(formatPhaseHeading({ day: 2, phase: 'vote' })).toBe('2日目 · 投票');
  });
});

describe('formatGameEvents', () => {
  it('omits divine results from night_resolved display', () => {
    const events: GameEvent[] = [
      {
        type: 'night_resolved',
        resolution: {
          killedId: 'p2',
          protectedId: null,
          divineResults: [{ seerId: 's1', targetId: 'p2', isWerewolf: true }],
        },
      },
    ];
    const lines = formatGameEvents(events, ctx);
    expect(lines).toHaveLength(1);
    expect(lines[0]!.text).toContain('村人B');
    expect(lines[0]!.text).not.toContain('占い');
  });
});

describe('deriveSurvivorSubmissionRows', () => {
  const players: PlayerRow[] = [
    { id: 'a', displayName: 'A', color: '#000', isAlive: true, nightAction: { targetId: 'b' } },
    { id: 'b', displayName: 'B', color: '#111', isAlive: true },
    { id: 'c', displayName: 'C', color: '#222', isAlive: false },
  ];

  it('shows 済/未 for every player on night, including skip', () => {
    const withSkip: PlayerRow[] = [
      ...players,
      { id: 'd', displayName: 'D', color: '#333', isAlive: true, nightAction: { skip: true } },
    ];
    const rows = deriveSurvivorSubmissionRows({ phase: 'night' }, withSkip);
    expect(rows).toHaveLength(4);
    expect(rows.find((r) => r.playerId === 'a')?.statusLabel).toBe('済');
    expect(rows.find((r) => r.playerId === 'b')?.statusLabel).toBe('未');
    expect(rows.find((r) => r.playerId === 'c')?.statusLabel).toBe('未');
    expect(rows.find((r) => r.playerId === 'd')?.statusLabel).toBe('済');
    expect(rows.every((r) => !('targetId' in r))).toBe(true);
  });

  it('returns empty on day', () => {
    expect(deriveSurvivorSubmissionRows({ phase: 'day' }, players)).toEqual([]);
  });
});