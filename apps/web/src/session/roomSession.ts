export const ROOM_SESSION_KEY = 'utsukemono:session:v1';

export type RoomSessionV1 = {
  v: 1;
  roomId: string;
  displayName: string;
  color: string;
};

export function assignmentsStorageKey(roomId: string): string {
  return `utsukemono:assignments:${roomId}`;
}

export function readRoomSession(): RoomSessionV1 | null {
  if (typeof sessionStorage === 'undefined') return null;
  const raw = sessionStorage.getItem(ROOM_SESSION_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<RoomSessionV1>;
    if (
      parsed.v !== 1 ||
      typeof parsed.roomId !== 'string' ||
      !parsed.roomId ||
      typeof parsed.displayName !== 'string' ||
      typeof parsed.color !== 'string'
    ) {
      return null;
    }
    return {
      v: 1,
      roomId: parsed.roomId,
      displayName: parsed.displayName,
      color: parsed.color,
    };
  } catch {
    return null;
  }
}

export function writeRoomSession(session: RoomSessionV1): void {
  sessionStorage.setItem(ROOM_SESSION_KEY, JSON.stringify(session));
}

export function clearRoomSession(): void {
  sessionStorage.removeItem(ROOM_SESSION_KEY);
}

export function hasHostAssignments(roomId: string): boolean {
  return sessionStorage.getItem(assignmentsStorageKey(roomId)) !== null;
}

export function clearHostAssignments(roomId: string): void {
  sessionStorage.removeItem(assignmentsStorageKey(roomId));
}