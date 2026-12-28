import type { RoomSnapshot } from '../presentation/types.js';

export function formatPhaseHeading(room: Pick<RoomSnapshot, 'day' | 'phase'>): string {
  const phaseLabel =
    room.phase === 'night' ? '夜' : room.phase === 'day' ? '昼' : room.phase === 'vote' ? '投票' : '—';
  return `${room.day}日目 · ${phaseLabel}`;
}