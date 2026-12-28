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
});