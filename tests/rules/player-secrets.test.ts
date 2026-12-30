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
  getDoc,
} from './helpers.js';

describe('他人の役職秘匿は読めない', () => {
  beforeEach(async () => {
    await resetEnv();
  });

  afterAll(async () => {
    const e = await getEnv();
    await e.cleanup();
  });

  it('secrets/role は本人のみ読取可', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1');
    await e.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'rooms/r1/players/p2/secrets/role'), {
        encryptedRole: 'cipher',
        roleDecryptionMaterial: { wrappedKey: 'x' },
      });
    });

    const other = authedDb(e, 'p3');
    await assertFails(
      getDoc(doc(other, 'rooms/r1/players/p2/secrets/role')),
    );

    const self = authedDb(e, 'p2');
    await assertSucceeds(
      getDoc(doc(self, 'rooms/r1/players/p2/secrets/role')),
    );
  });

  it('参加者は他プレイヤーの secrets を開始用に書ける', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1');
    await e.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'rooms/r1/players/guest1'), {
        displayName: 'ゲスト',
        color: '#4cae8f',
        isAlive: true,
      });
      await setDoc(doc(ctx.firestore(), 'rooms/r1/players/p2'), {
        displayName: '対象',
        color: '#111111',
        isAlive: true,
      });
    });
    const guest = authedDb(e, 'guest1');
    await assertSucceeds(
      setDoc(doc(guest, 'rooms/r1/players/p2/secrets/role'), {
        encryptedRole: 'cipher',
        roleDecryptionMaterial: { wrappedKey: 'x' },
      }),
    );
    const outsider = authedDb(e, 'p3');
    await assertFails(
      setDoc(doc(outsider, 'rooms/r1/players/p2/secrets/role'), {
        encryptedRole: 'cipher',
        roleDecryptionMaterial: { wrappedKey: 'x' },
      }),
    );
  });
});