import { Timestamp } from 'firebase/firestore';
import { describe, it, beforeEach, afterAll } from 'vitest';
import {
  getEnv,
  resetEnv,
  seedRoom,
  authedDb,
  assertFails,
  assertSucceeds,
  doc,
  setDoc,
  updateDoc,
} from './helpers.js';

describe('夜行動は night フェーズのみ', () => {
  beforeEach(async () => {
    await resetEnv();
  });

  afterAll(async () => {
    const e = await getEnv();
    await e.cleanup();
  });

  it('day 中は nightAction を更新できない', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1', { status: 'playing', phase: 'day', day: 1 });
    await e.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'rooms/r1/players/p1'), {
        displayName: 'A',
        color: '#111111',
        isAlive: true,
      });
    });
    const db = authedDb(e, 'p1');
    await assertFails(
      updateDoc(doc(db, 'rooms/r1/players/p1'), {
        nightAction: { targetId: 'p2' },
      }),
    );
    await seedRoom(e, 'r1', 'host1', {
      status: 'playing',
      phase: 'night',
      day: 1,
      progress: {
        version: 1,
        phaseStartedAt: Timestamp.fromMillis(Date.now() - 5_000),
      },
    });
    await assertSucceeds(
      updateDoc(doc(db, 'rooms/r1/players/p1'), {
        nightAction: { targetId: 'p2' },
      }),
    );
  });
});