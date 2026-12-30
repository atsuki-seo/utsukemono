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
  setDoc,
  updateDoc,
} from './helpers.js';

describe('events は参加者追記のみ', () => {
  beforeEach(async () => {
    await resetEnv();
  });

  afterAll(async () => {
    const e = await getEnv();
    await e.cleanup();
  });

  it('部屋にいないユーザーは events を作れない', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1');
    const outsider = authedDb(e, 'guest');
    await assertFails(
      setDoc(doc(outsider, 'rooms/r1/events/e1'), {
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

  it('参加者は events を作れる', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1');
    await seedPlayer(e, 'r1', 'guest');
    const guest = authedDb(e, 'guest');
    await assertSucceeds(
      setDoc(doc(guest, 'rooms/r1/events/e1'), {
        type: 'test',
        payload: {},
        prevHash: 'genesis',
        hash: 'abc',
        actorId: 'guest',
      }),
    );
  });
});
