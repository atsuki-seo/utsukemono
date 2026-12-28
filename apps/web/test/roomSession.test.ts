import { describe, expect, it } from 'vitest';
import {
  ROOM_SESSION_KEY,
  assignmentsStorageKey,
  clearHostAssignments,
  clearRoomSession,
  hasHostAssignments,
  readRoomSession,
  writeRoomSession,
} from '../src/session/roomSession.js';
import { decideResumePlayerTouch } from '../src/session/resumePlayer.js';

describe('roomSession', () => {
  it('round-trips v1 session', () => {
    writeRoomSession({
      v: 1,
      roomId: 'ABC123',
      displayName: 'たろう',
      color: '#e85d4c',
    });
    expect(readRoomSession()).toEqual({
      v: 1,
      roomId: 'ABC123',
      displayName: 'たろう',
      color: '#e85d4c',
    });
  });

  it('rejects invalid JSON shape', () => {
    sessionStorage.setItem(ROOM_SESSION_KEY, '{"v":2}');
    expect(readRoomSession()).toBeNull();
  });

  it('tracks host assignments per room', () => {
    const key = assignmentsStorageKey('R1');
    sessionStorage.setItem(key, '[]');
    expect(hasHostAssignments('R1')).toBe(true);
    clearHostAssignments('R1');
    expect(hasHostAssignments('R1')).toBe(false);
  });

  it('clearRoomSession removes session only', () => {
    writeRoomSession({
      v: 1,
      roomId: 'R1',
      displayName: 'a',
      color: '#000',
    });
    sessionStorage.setItem(assignmentsStorageKey('R1'), '[]');
    clearRoomSession();
    expect(readRoomSession()).toBeNull();
    expect(hasHostAssignments('R1')).toBe(true);
  });
});

describe('decideResumePlayerTouch (spike)', () => {
  it('existing players/{uid} → no Firestore upsert (playing)', () => {
    expect(
      decideResumePlayerTouch({ playerRowExists: true, roomStatus: 'playing' }),
    ).toEqual({ action: 'restore_session_only' });
  });

  it('existing row in waiting → still session only', () => {
    expect(
      decideResumePlayerTouch({ playerRowExists: true, roomStatus: 'waiting' }),
    ).toEqual({ action: 'restore_session_only' });
  });

  it('missing row in waiting → upsert like JOIN_ROOM', () => {
    expect(
      decideResumePlayerTouch({ playerRowExists: false, roomStatus: 'waiting' }),
    ).toEqual({ action: 'upsert_player_row' });
  });

  it('missing row mid-game → session only (Rules block profile merge)', () => {
    expect(
      decideResumePlayerTouch({ playerRowExists: false, roomStatus: 'playing' }),
    ).toEqual({ action: 'restore_session_only' });
  });
});