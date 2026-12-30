import type {
  CapabilityRegions,
  EntryPath,
  LayoutZones,
  PresentationInput,
  ScreenProjection,
} from './types.js';

/**
 * Structural slots (Feign reference layout). Orthogonal to cap:* regions.
 */
export function deriveLayoutZones(
  projection: ScreenProjection,
  input: PresentationInput,
  _caps: CapabilityRegions,
  entryPath: EntryPath,
): LayoutZones {
  const off = emptyLayoutZones();

  if (projection.screen === 'entry') {
    return {
      ...off,
      'layout:entry-brand': true,
      'layout:entry-path': entryPath === 'pick',
      'layout:entry-profile': entryPath !== 'pick',
      'layout:entry-host': entryPath === 'host',
      'layout:entry-join': entryPath === 'join',
    };
  }

  if (projection.screen === 'in_room') {
    return {
      ...off,
      'layout:shell-header': input.joinedRoomId !== null,
      'layout:in-room-guard': true,
    };
  }

  if (projection.screen === 'lobby') {
    return {
      ...off,
      'layout:shell-header': true,
      'layout:lobby-aside': true,
      'layout:lobby-main': true,
      'layout:lobby-rules': true,
      'layout:lobby-host-hint': false,
    };
  }

  if (
    projection.screen === 'match/night' ||
    projection.screen === 'match/day' ||
    projection.screen === 'match/vote'
  ) {
    return {
      ...off,
      'layout:shell-header': true,
      'layout:match-ul': true,
      'layout:match-ll': false,
      'layout:match-lr': projection.screen !== 'match/day',
      'layout:match-stage': true,
    };
  }

  if (projection.screen === 'results') {
    return {
      ...off,
      'layout:shell-header': true,
      'layout:results-main': true,
    };
  }

  return off;
}

function emptyLayoutZones(): LayoutZones {
  return {
    'layout:shell-header': false,
    'layout:entry-brand': false,
    'layout:entry-path': false,
    'layout:entry-profile': false,
    'layout:entry-host': false,
    'layout:entry-join': false,
    'layout:in-room-guard': false,
    'layout:lobby-aside': false,
    'layout:lobby-main': false,
    'layout:lobby-rules': false,
    'layout:lobby-host-hint': false,
    'layout:match-ul': false,
    'layout:match-ll': false,
    'layout:match-lr': false,
    'layout:match-stage': false,
    'layout:results-main': false,
  };
}