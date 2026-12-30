import { describe, it, beforeEach, afterAll } from 'vitest';
import {
  getEnv,
  resetEnv,
  authedDb,
  assertFails,
  assertSucceeds,
  doc,
  setDoc,
} from './helpers.js';

describe('部屋作成', () => {
  beforeEach(async () => {
    await resetEnv();
  });

  afterAll(async () => {
    const e = await getEnv();
    await e.cleanup();
  });

  it('作成者がホストとして waiting 部屋を作れる', async () => {
    const e = await getEnv();
    const db = authedDb(e, 'u1');
    await assertSucceeds(
      setDoc(doc(db, 'rooms/r1'), {
        status: 'waiting',
        phase: null,
        day: 0,
        settings: {
          seerActsOnFirstNight: true,
          tieVotePolicy: 'noExecutionOnTie',
          phaseDurationsSeconds: { night: 30, day: 60, vote: 30 },
          roleCounts: { villager: 2, werewolf: 1, seer: 1, bodyguard: 1 },
        },
        publicState: {},
        meta: { rulePackId: 'RulePack-JP-Standard', hostPlayerId: 'u1' },
        progress: { version: 0 },
      }),
    );
    await assertFails(
      setDoc(doc(db, 'rooms/r2'), {
        status: 'playing',
        phase: 'night',
        day: 1,
        settings: {},
        publicState: {},
        meta: { rulePackId: 'RulePack-JP-Standard', hostPlayerId: 'u1' },
      }),
    );
  });
});