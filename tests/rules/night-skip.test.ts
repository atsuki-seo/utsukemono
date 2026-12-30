import { Timestamp } from 'firebase/firestore';
import { describe, it, beforeEach, afterAll } from 'vitest';
import {
  getEnv,
  resetEnv,
  seedRoom,
  seedPlayer,
  authedDb,
  assertFails,
  assertSucceeds,
  doc,
  updateDoc,
} from './helpers.js';

function openNightProgress() {
  return {
    version: 1,
    phaseStartedAt: Timestamp.fromMillis(Date.now() - 5_000),
  };
}

describe('夜の行動しない提出', () => {
  beforeEach(async () => {
    await resetEnv();
  });

  afterAll(async () => {
    const e = await getEnv();
    await e.cleanup();
  });

  it('生存者は skip を提出できる', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1', {
      status: 'playing',
      phase: 'night',
      day: 1,
      progress: openNightProgress(),
    });
    await seedPlayer(e, 'r1', 'p1');
    const db = authedDb(e, 'p1');
    await assertSucceeds(
      updateDoc(doc(db, 'rooms/r1/players/p1'), {
        nightAction: { skip: true },
      }),
    );
  });

  it('死者は skip だけ提出できる', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1', {
      status: 'playing',
      phase: 'night',
      day: 1,
      progress: openNightProgress(),
    });
    await seedPlayer(e, 'r1', 'p1', { isAlive: false });
    const db = authedDb(e, 'p1');
    await assertSucceeds(
      updateDoc(doc(db, 'rooms/r1/players/p1'), {
        nightAction: { skip: true },
      }),
    );
    await assertFails(
      updateDoc(doc(db, 'rooms/r1/players/p1'), {
        nightAction: { targetId: 'host1' },
      }),
    );
  });
});
