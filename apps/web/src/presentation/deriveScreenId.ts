import type { PresentationInput, ScreenProjection } from './types.js';

export function deriveScreenId(input: PresentationInput): ScreenProjection {
  if (input.joinedRoomId === null) {
    return { screen: 'entry', guard: 'ok' };
  }

  if (input.uid === null) {
    return { screen: 'in_room', guard: 'G:auth_pending' };
  }

  if (input.room === null) {
    if (input.roomListenState === 'pending') {
      return { screen: 'in_room', guard: 'G:in_room_no_room_loading' };
    }
    if (input.roomListenState === 'absent') {
      return { screen: 'in_room', guard: 'G:in_room_no_room_missing' };
    }
    return { screen: 'in_room', guard: 'G:in_room_no_room' };
  }

  const { status, phase } = input.room;

  if (status === 'playing' && phase === null) {
    return { screen: 'in_room', guard: 'G:playing_null_phase' };
  }
  if (status === 'waiting' && phase !== null) {
    return { screen: 'in_room', guard: 'G:waiting_has_phase' };
  }
  if (status === 'finished' && phase !== null) {
    return { screen: 'in_room', guard: 'G:finished_has_phase' };
  }

  if (status === 'waiting' && phase === null) {
    return { screen: 'lobby', guard: 'ok' };
  }
  if (status === 'finished' && phase === null) {
    return { screen: 'results', guard: 'ok' };
  }
  if (status === 'playing') {
    if (phase === 'night') return { screen: 'match/night', guard: 'ok' };
    if (phase === 'day') return { screen: 'match/day', guard: 'ok' };
    if (phase === 'vote') return { screen: 'match/vote', guard: 'ok' };
  }

  return { screen: 'in_room', guard: 'G:in_room_no_room' };
}