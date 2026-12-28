import { describe, it, beforeEach, afterAll } from 'vitest';
import {
  getEnv,
  resetEnv,
  seedRoom,
  authedDb,
  assertFails,
  doc,
  setDoc,
} from './helpers.js';

describe('平文 role フィールドは拒否', () => {
  beforeEach(async () => {
    await resetEnv();
  });

  afterAll(async () => {
    const e = await getEnv();
    await e.cleanup();
  });

  it('プレイヤー作成で role を書けない', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1');
    const db = authedDb(e, 'p1');
    await assertFails(
      setDoc(doc(db, 'rooms/r1/players/p1'), {
        displayName: '太郎',
        color: '#aabbcc',
        isAlive: true,
        role: 'werewolf',
      }),
    );
  });
});