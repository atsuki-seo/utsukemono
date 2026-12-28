import { describe, it, beforeEach, afterAll } from 'vitest';
import {
  getEnv,
  resetEnv,
  seedRoom,
  authedDb,
  assertSucceeds,
  doc,
  setDoc,
} from './helpers.js';

describe('プレイヤー参加', () => {
  beforeEach(async () => {
    await resetEnv();
  });

  afterAll(async () => {
    const e = await getEnv();
    await e.cleanup();
  });

  it('匿名ユーザーが自分の player ドキュメントを作れる', async () => {
    const e = await getEnv();
    await seedRoom(e, 'r1', 'host1');
    const db = authedDb(e, 'joiner');
    await assertSucceeds(
      setDoc(doc(db, 'rooms/r1/players/joiner'), {
        displayName: '花子',
        color: '#ff00aa',
        isAlive: true,
      }),
    );
  });
});