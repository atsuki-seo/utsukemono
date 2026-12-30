import { describe, it, beforeEach, afterAll } from 'vitest';
import { Timestamp, serverTimestamp } from 'firebase/firestore';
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
  setDoc,
} from './helpers.js';

const defaultSettings = {
  seerActsOnFirstNight: true,
  tieVotePolicy: 'noExecutionOnTie',
  phaseDurationsSeconds: { night: 30, day: 60, vote: 30 },
  roleCounts: { villager: 2, werewolf: 1, seer: 1, bodyguard: 1 },
};

function playingProgress(version: number) {
  return {
    version,
    phaseStartedAt: Timestamp.fromMillis(Date.now() - 5_000),
  };
}

describe('部屋進行 CAS (progress.version)', () => {
  beforeEach(async () => {
    await resetEnv();
  });

  afterAll(async () => {
    const e = await getEnv();
    await e.cleanup();
  });

  it('部屋にいないユーザーは phase を更新できない', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1', {
      status: 'playing',
      phase: 'day',
      day: 1,
      settings: defaultSettings,
      progress: playingProgress(1),
    });
    const outsider = authedDb(e, 'guest1');
    await assertFails(
      updateDoc(doc(outsider, 'rooms/r1'), {
        phase: 'vote',
        'progress.version': 2,
        'progress.phaseStartedAt': serverTimestamp(),
      }),
    );
    const host = authedDb(e, 'host1');
    await assertSucceeds(
      updateDoc(doc(host, 'rooms/r1'), {
        phase: 'vote',
        'progress.version': 2,
        'progress.phaseStartedAt': serverTimestamp(),
      }),
    );
  });

  it('参加者は phase を更新できる', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1', {
      status: 'playing',
      phase: 'day',
      day: 1,
      settings: defaultSettings,
      progress: playingProgress(1),
    });
    await seedPlayer(e, 'r1', 'guest1');
    const guest = authedDb(e, 'guest1');
    await assertSucceeds(
      updateDoc(doc(guest, 'rooms/r1'), {
        phase: 'vote',
        'progress.version': 2,
        'progress.phaseStartedAt': serverTimestamp(),
      }),
    );
  });

  it('参加者も version を飛ばす更新はできない', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1', {
      status: 'playing',
      phase: 'day',
      day: 1,
      settings: defaultSettings,
      progress: playingProgress(2),
    });
    const host = authedDb(e, 'host1');
    await assertFails(
      updateDoc(doc(host, 'rooms/r1'), {
        phase: 'vote',
        'progress.version': 4,
        'progress.phaseStartedAt': serverTimestamp(),
      }),
    );
    await assertFails(
      updateDoc(doc(host, 'rooms/r1'), {
        phase: 'vote',
        'progress.version': 2,
        'progress.phaseStartedAt': serverTimestamp(),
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
      progress: playingProgress(1),
    });
    const host = authedDb(e, 'host1');
    await assertFails(
      updateDoc(doc(host, 'rooms/r1'), {
        settings: { ...defaultSettings, tieVotePolicy: 'randomAmongTied' },
        'progress.version': 2,
        'progress.phaseStartedAt': serverTimestamp(),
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
    await assertSucceeds(
      updateDoc(doc(host, 'rooms/r1'), {
        settings: { ...defaultSettings, seerActsOnFirstNight: false },
      }),
    );
  });

  it('参加者も waiting 中に tieVotePolicy を変更できる', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1');
    await seedPlayer(e, 'r1', 'guest1');
    const guest = authedDb(e, 'guest1');
    await assertSucceeds(
      updateDoc(doc(guest, 'rooms/r1'), {
        settings: { ...defaultSettings, tieVotePolicy: 'randomAmongTied' },
      }),
    );
  });

  it('参加者は waiting からゲームを開始できる', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1');
    await seedPlayer(e, 'r1', 'guest1');
    const guest = authedDb(e, 'guest1');
    await assertSucceeds(
      updateDoc(doc(guest, 'rooms/r1'), {
        status: 'playing',
        phase: 'night',
        day: 1,
        'progress.version': 1,
        'progress.phaseStartedAt': serverTimestamp(),
      }),
    );
  });

  it('参加者は playing 中に他プレイヤーの行動欄をリセットできる', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1', {
      status: 'playing',
      phase: 'day',
      day: 1,
      settings: defaultSettings,
      progress: playingProgress(1),
    });
    await seedPlayer(e, 'r1', 'guest1');
    const guest = authedDb(e, 'guest1');
    await assertSucceeds(
      updateDoc(doc(guest, 'rooms/r1/players/host1'), {
        nightAction: null,
        voteTarget: null,
      }),
    );
  });

  it('events は eventId 形式で参加者のみ作成', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1', {
      status: 'playing',
      phase: 'night',
      day: 1,
      settings: defaultSettings,
      progress: playingProgress(1),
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
