import { describe, it, beforeEach, afterAll } from 'vitest';
import {
  getEnv,
  resetEnv,
  seedRoom,
  authedDb,
  assertFails,
  assertSucceeds,
  doc,
  updateDoc,
} from './helpers.js';

describe('ホストのみ部屋進行を更新', () => {
  beforeEach(async () => {
    await resetEnv();
  });

  afterAll(async () => {
    const e = await getEnv();
    await e.cleanup();
  });

  it('非ホストは phase を更新できない', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1', { status: 'playing', phase: 'day', day: 1 });
    const guest = authedDb(e, 'guest1');
    await assertFails(
      updateDoc(doc(guest, 'rooms/r1'), { phase: 'vote' }),
    );
    const host = authedDb(e, 'host1');
    await assertSucceeds(
      updateDoc(doc(host, 'rooms/r1'), { phase: 'vote' }),
    );
  });
});