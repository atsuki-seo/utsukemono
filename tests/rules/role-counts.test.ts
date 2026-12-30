import { describe, it, beforeEach, afterAll } from 'vitest';
import {
  getEnv,
  resetEnv,
  authedDb,
  assertFails,
  assertSucceeds,
  seedRoom,
  updateDoc,
  doc,
} from './helpers.js';

const defaultSettings = {
  seerActsOnFirstNight: true,
  tieVotePolicy: 'noExecutionOnTie',
  phaseDurationsSeconds: { night: 30, day: 60, vote: 30 },
  roleCounts: { villager: 2, werewolf: 1, seer: 1, bodyguard: 1 },
};

describe('lobby roleCounts', () => {
  beforeEach(async () => {
    await resetEnv();
  });

  afterAll(async () => {
    const e = await getEnv();
    await e.cleanup();
  });

  it('waiting 中に役職人数を変更できる', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1');
    const host = authedDb(e, 'host1');
    await assertSucceeds(
      updateDoc(doc(host, 'rooms/r1'), {
        settings: {
          ...defaultSettings,
          roleCounts: { villager: 3, werewolf: 1, seer: 1, bodyguard: 0 },
        },
      }),
    );
  });

  it('負の役職人数は拒否する', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1');
    const host = authedDb(e, 'host1');
    await assertFails(
      updateDoc(doc(host, 'rooms/r1'), {
        settings: {
          ...defaultSettings,
          roleCounts: { villager: 2, werewolf: -1, seer: 1, bodyguard: 1 },
        },
      }),
    );
  });
});
