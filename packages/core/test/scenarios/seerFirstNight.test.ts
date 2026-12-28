import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import {
  advancePhase,
  assertInvariants,
  createPlayingState,
  rulePackJpStandard,
  resolveNight,
  lockNightActions,
  setNightAction,
} from '../../src/index.js';

const fixtureDir = path.dirname(fileURLToPath(import.meta.url));
const base = JSON.parse(
  readFileSync(path.join(fixtureDir, '../fixtures/fourPlayers.json'), 'utf8'),
);

describe('初日占い ON/OFF', () => {
  it.each([
    { seerActsOnFirstNight: true, expectDivine: true },
    { seerActsOnFirstNight: false, expectDivine: false },
  ])(
    'seerActsOnFirstNight=$seerActsOnFirstNight',
    ({ seerActsOnFirstNight, expectDivine }) => {
      let state = createPlayingState({
        rulePack: rulePackJpStandard,
        assignments: base.assignments,
        settings: { ...base.settings, seerActsOnFirstNight },
      });
      state = setNightAction(state, 'p2', 'p1', rulePackJpStandard);
      if (seerActsOnFirstNight) {
        state = setNightAction(state, 'p3', 'p2', rulePackJpStandard);
      }
      state = setNightAction(state, 'p4', 'p3', rulePackJpStandard);
      state = lockNightActions(state);
      const { resolution } = resolveNight(state, rulePackJpStandard, () => 0);
      if (expectDivine) {
        expect(resolution.divineResults).toHaveLength(1);
        expect(resolution.divineResults[0]?.isWerewolf).toBe(true);
      } else {
        expect(resolution.divineResults).toHaveLength(0);
      }
      assertInvariants(state, rulePackJpStandard);
    },
  );
});