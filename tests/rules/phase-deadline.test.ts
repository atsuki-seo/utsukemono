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
} from './helpers.js';

const defaultSettings = {
  seerActsOnFirstNight: true,
  tieVotePolicy: 'noExecutionOnTie',
  phaseDurationsSeconds: { night: 30, day: 60, vote: 30 },
  roleCounts: { villager: 2, werewolf: 1, seer: 1, bodyguard: 1 },
};

function openNightProgress(version: number) {
  return {
    version,
    phaseStartedAt: Timestamp.fromMillis(Date.now() - 5_000),
  };
}

describe('フェーズ締切 (progress.phaseStartedAt + settings)', () => {
  beforeEach(async () => {
    await resetEnv();
  });

  afterAll(async () => {
    const e = await getEnv();
    await e.cleanup();
  });

  it('締切前の夜行動は許可、締切後は拒否', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1', {
      status: 'playing',
      phase: 'night',
      day: 1,
      settings: defaultSettings,
      progress: openNightProgress(1),
    });
    await seedPlayer(e, 'r1', 'guest1');
    const guest = authedDb(e, 'guest1');
    await assertSucceeds(
      updateDoc(doc(guest, 'rooms/r1/players/guest1'), {
        nightAction: { targetId: 'host1' },
      }),
    );

    await seedRoom(e, 'r2', 'host1', {
      status: 'playing',
      phase: 'night',
      day: 1,
      settings: defaultSettings,
      progress: {
        version: 1,
        phaseStartedAt: Timestamp.fromMillis(Date.now() - 120_000),
      },
    });
    await seedPlayer(e, 'r2', 'guest1');
    const guestLate = authedDb(e, 'guest1');
    await assertFails(
      updateDoc(doc(guestLate, 'rooms/r2/players/guest1'), {
        nightAction: { targetId: 'host1' },
      }),
    );
  });

  it('進行更新では phaseStartedAt をサーバー現在時刻付近にリセットする', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1', {
      status: 'playing',
      phase: 'day',
      day: 1,
      settings: defaultSettings,
      progress: openNightProgress(1),
    });
    const host = authedDb(e, 'host1');
    await assertSucceeds(
      updateDoc(doc(host, 'rooms/r1'), {
        phase: 'vote',
        'progress.version': 2,
        'progress.phaseStartedAt': serverTimestamp(),
      }),
    );
    await assertFails(
      updateDoc(doc(host, 'rooms/r1'), {
        phase: 'vote',
        'progress.version': 3,
        'progress.phaseStartedAt': Timestamp.fromMillis(Date.now() - 120_000),
      }),
    );
  });

  it('waiting でフェーズ秒数を変更できる', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1');
    const host = authedDb(e, 'host1');
    await assertSucceeds(
      updateDoc(doc(host, 'rooms/r1'), {
        settings: {
          ...defaultSettings,
          phaseDurationsSeconds: { night: 45, day: 90, vote: 45 },
        },
      }),
    );
  });

  it('15秒刻みでないフェーズ秒数は拒否する', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1');
    const host = authedDb(e, 'host1');
    await assertFails(
      updateDoc(doc(host, 'rooms/r1'), {
        settings: {
          ...defaultSettings,
          phaseDurationsSeconds: { night: 40, day: 90, vote: 45 },
        },
      }),
    );
  });
});