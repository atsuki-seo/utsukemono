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

describe('events はホスト追記のみ', () => {
  beforeEach(async () => {
    await resetEnv();
  });

  afterAll(async () => {
    const e = await getEnv();
    await e.cleanup();
  });

  it('ゲストは events を作れない', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1');
    const guest = authedDb(e, 'guest');
    await assertFails(
      setDoc(doc(guest, 'rooms/r1/events/e1'), {
        type: 'test',
        payload: {},
        prevHash: 'genesis',
        hash: 'abc',
        actorId: 'guest',
      }),
    );
    const host = authedDb(e, 'host1');
    await assertSucceeds(
      setDoc(doc(host, 'rooms/r1/events/e1'), {
        type: 'test',
        payload: {},
        prevHash: 'genesis',
        hash: 'abc',
        actorId: 'host1',
      }),
    );
    await assertFails(
      updateDoc(doc(host, 'rooms/r1/events/e1'), { type: 'tamper' }),
    );
  });
});