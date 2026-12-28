import { describe, it, beforeEach, afterAll } from 'vitest';
import {
  getEnv,
  resetEnv,
  seedRoom,
  authedDb,
  assertFails,
  doc,
  setDoc,
  updateDoc,
} from './helpers.js';

describe('死者は夜行動・投票不可', () => {
  beforeEach(async () => {
    await resetEnv();
  });

  afterAll(async () => {
    const e = await getEnv();
    await e.cleanup();
  });

  it('isAlive=false では vote 不可', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1', { status: 'playing', phase: 'vote', day: 2 });
    await e.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'rooms/r1/players/p1'), {
        displayName: '死者',
        color: '#111111',
        isAlive: false,
      });
    });
    const db = authedDb(e, 'p1');
    await assertFails(
      updateDoc(doc(db, 'rooms/r1/players/p1'), { voteTarget: 'p2' }),
    );
  });
});