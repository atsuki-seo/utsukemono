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
  setDoc,
} from './helpers.js';

const defaultSettings = {
  seerActsOnFirstNight: true,
  tieVotePolicy: 'noExecutionOnTie',
};

describe('ホスト進行 CAS (progress.version)', () => {
  beforeEach(async () => {
    await resetEnv();
  });

  afterAll(async () => {
    const e = await getEnv();
    await e.cleanup();
  });

  it('非ホストは phase を更新できない', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1', {
      status: 'playing',
      phase: 'day',
      day: 1,
      settings: defaultSettings,
      progress: { version: 1 },
    });
    const guest = authedDb(e, 'guest1');
    await assertFails(
      updateDoc(doc(guest, 'rooms/r1'), {
        phase: 'vote',
        'progress.version': 2,
      }),
    );
    const host = authedDb(e, 'host1');
    await assertSucceeds(
      updateDoc(doc(host, 'rooms/r1'), {
        phase: 'vote',
        'progress.version': 2,
      }),
    );
  });

  it('ホストも version を飛ばす更新はできない', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1', {
      status: 'playing',
      phase: 'day',
      day: 1,
      settings: defaultSettings,
      progress: { version: 2 },
    });
    const host = authedDb(e, 'host1');
    await assertFails(
      updateDoc(doc(host, 'rooms/r1'), {
        phase: 'vote',
        'progress.version': 4,
      }),
    );
    await assertFails(
      updateDoc(doc(host, 'rooms/r1'), {
        phase: 'vote',
        'progress.version': 2,
      }),
    );
  });

  it('playing 中は settings を変えられない', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1', {
      status: 'playing',
      phase: 'day',
      day: 1,
      settings: defaultSettings,
      progress: { version: 1 },
    });
    const host = authedDb(e, 'host1');
    await assertFails(
      updateDoc(doc(host, 'rooms/r1'), {
        settings: { ...defaultSettings, tieVotePolicy: 'randomAmongTied' },
        'progress.version': 2,
      }),
    );
  });

  it('waiting のみ tieVotePolicy を変更できる', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1');
    const host = authedDb(e, 'host1');
    await assertSucceeds(
      updateDoc(doc(host, 'rooms/r1'), {
        settings: { ...defaultSettings, tieVotePolicy: 'randomAmongTied' },
      }),
    );
    await assertFails(
      updateDoc(doc(host, 'rooms/r1'), {
        settings: { ...defaultSettings, seerActsOnFirstNight: false },
      }),
    );
  });

  it('events は eventId 形式でホストのみ作成', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1', {
      status: 'playing',
      phase: 'night',
      day: 1,
      settings: defaultSettings,
      progress: { version: 1 },
    });
    const host = authedDb(e, 'host1');
    await assertFails(
      setDoc(doc(host, 'rooms/r1/events/bad'), {
        type: 't',
        payload: {},
        prevHash: 'genesis',
        hash: 'h',
        actorId: 'host1',
      }),
    );
    await assertSucceeds(
      setDoc(doc(host, 'rooms/r1/events/e2'), {
        type: 'host_advance',
        payload: { events: [] },
        prevHash: 'genesis',
        hash: 'h',
        actorId: 'host1',
      }),
    );
  });
});