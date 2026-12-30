import { rulePackJpStandard } from '@utsukemono/core';
import { describe, expect, it } from 'vitest';
import { deriveCapabilityRegions } from '../src/presentation/deriveCapabilityRegions.js';
import { deriveLayoutZones } from '../src/presentation/deriveLayoutZones.js';
import { deriveScreenId } from '../src/presentation/deriveScreenId.js';
import { CAPABILITY_LAYOUT_SLOTS } from '../src/presentation/types.js';
import type { PresentationInput, RoomSnapshot } from '../src/presentation/types.js';

const rulePack = rulePackJpStandard;

function baseRoom(overrides: Partial<RoomSnapshot> = {}): RoomSnapshot {
  return {
    status: 'waiting',
    phase: null,
    day: 0,
    settings: rulePack.defaultSettings,
    publicState: {},
    meta: { rulePackId: rulePack.id, hostPlayerId: 'host-1' },
    ...overrides,
  };
}

function baseInput(overrides: Partial<PresentationInput> = {}): PresentationInput {
  return {
    joinedRoomId: 'ROOM01',
    uid: 'host-1',
    myRoleId: null,
    divineLatest: null,
    busy: false,
    roomListenState: 'ready',
    room: baseRoom(),
    players: [],
    ...overrides,
  };
}

describe('deriveScreenId', () => {
  it('maps §1 normal rows', () => {
    expect(deriveScreenId(baseInput({ joinedRoomId: null }))).toEqual({
      screen: 'entry',
      guard: 'ok',
    });
    expect(deriveScreenId(baseInput())).toEqual({ screen: 'lobby', guard: 'ok' });
    expect(
      deriveScreenId(
        baseInput({ room: baseRoom({ status: 'playing', phase: 'night', day: 1 }) }),
      ),
    ).toEqual({ screen: 'match/night', guard: 'ok' });
    expect(
      deriveScreenId(baseInput({ room: baseRoom({ status: 'playing', phase: 'day', day: 1 }) })),
    ).toEqual({ screen: 'match/day', guard: 'ok' });
    expect(
      deriveScreenId(baseInput({ room: baseRoom({ status: 'playing', phase: 'vote', day: 1 }) })),
    ).toEqual({ screen: 'match/vote', guard: 'ok' });
    expect(
      deriveScreenId(
        baseInput({ room: baseRoom({ status: 'finished', phase: null, day: 2 }) }),
      ),
    ).toEqual({ screen: 'results', guard: 'ok' });
  });

  it('maps §4 in_room and illegal composites', () => {
    expect(
      deriveScreenId(
        baseInput({ room: null, roomListenState: 'pending' }),
      ),
    ).toEqual({ screen: 'in_room', guard: 'G:in_room_no_room_loading' });
    expect(
      deriveScreenId(baseInput({ room: null, roomListenState: 'absent' })),
    ).toEqual({ screen: 'in_room', guard: 'G:in_room_no_room_missing' });
    expect(deriveScreenId(baseInput({ uid: null }))).toEqual({
      screen: 'in_room',
      guard: 'G:auth_pending',
    });
    expect(
      deriveScreenId(
        baseInput({ room: baseRoom({ status: 'playing', phase: null, day: 1 }) }),
      ),
    ).toEqual({ screen: 'in_room', guard: 'G:playing_null_phase' });
    expect(
      deriveScreenId(baseInput({ room: baseRoom({ status: 'waiting', phase: 'night' }) })),
    ).toEqual({ screen: 'in_room', guard: 'G:waiting_has_phase' });
    expect(
      deriveScreenId(
        baseInput({ room: baseRoom({ status: 'finished', phase: 'day', day: 2 }) }),
      ),
    ).toEqual({ screen: 'in_room', guard: 'G:finished_has_phase' });
  });
});

describe('deriveCapabilityRegions', () => {
  const playingNight = baseInput({
    room: baseRoom({ status: 'playing', phase: 'night', day: 1 }),
    players: [
      { id: 'host-1', displayName: 'H', color: '#000', isAlive: true },
      { id: 'p2', displayName: 'V', color: '#111', isAlive: true },
    ],
  });

  it('cap:host', () => {
    expect(deriveCapabilityRegions(playingNight, rulePack).host).toBe(true);
    expect(
      deriveCapabilityRegions({ ...playingNight, uid: 'other' }, rulePack).host,
    ).toBe(true);
    expect(
      deriveCapabilityRegions({ ...playingNight, uid: null }, rulePack).host,
    ).toBe(false);
  });

  it('cap:role-divine', () => {
    expect(
      deriveCapabilityRegions(
        {
          ...playingNight,
          myRoleId: 'seer',
          divineLatest: { day: 1, targetId: 'p2', isWerewolf: false },
        },
        rulePack,
      ).roleDivine,
    ).toBe(true);
    expect(
      deriveCapabilityRegions({ ...playingNight, myRoleId: 'seer' }, rulePack).roleDivine,
    ).toBe(false);
    expect(
      deriveCapabilityRegions({ ...playingNight, myRoleId: 'villager' }, rulePack).roleDivine,
    ).toBe(false);
  });

  it('cap:alive-action night and vote', () => {
    const wolfNight = {
      ...playingNight,
      uid: 'p2',
      myRoleId: 'werewolf',
      players: [
        { id: 'host-1', displayName: 'H', color: '#000', isAlive: true },
        { id: 'p2', displayName: 'W', color: '#111', isAlive: true },
      ],
    };
    expect(deriveCapabilityRegions(wolfNight, rulePack).aliveAction).toBe(true);

    const seerNight1NoFirst = {
      ...wolfNight,
      myRoleId: 'seer',
      uid: 'p2',
      room: baseRoom({
        status: 'playing',
        phase: 'night',
        day: 1,
        settings: { ...rulePack.defaultSettings, seerActsOnFirstNight: false },
      }),
    };
    expect(deriveCapabilityRegions(seerNight1NoFirst, rulePack).aliveAction).toBe(false);

    const vote = {
      ...wolfNight,
      uid: 'p2',
      myRoleId: 'villager',
      room: baseRoom({ status: 'playing', phase: 'vote', day: 1 }),
    };
    expect(deriveCapabilityRegions(vote, rulePack).aliveAction).toBe(true);

    const dead = {
      ...vote,
      players: vote.players.map((p) =>
        p.id === 'p2' ? { ...p, isAlive: false } : p,
      ),
    };
    expect(deriveCapabilityRegions(dead, rulePack).aliveAction).toBe(false);
  });
});

describe('deriveLayoutZones', () => {
  it('entry pick vs host path', () => {
    const projection = { screen: 'entry' as const, guard: 'ok' as const };
    const input = baseInput({ joinedRoomId: null });
    const caps = deriveCapabilityRegions(input, rulePack);
    expect(deriveLayoutZones(projection, input, caps, 'pick')['layout:entry-path']).toBe(true);
    expect(deriveLayoutZones(projection, input, caps, 'host')['layout:entry-host']).toBe(true);
    expect(deriveLayoutZones(projection, input, caps, 'host')['layout:match-ll']).toBe(false);
  });

  it('lobby settings stay available for every signed-in viewer', () => {
    const guestLobby = baseInput({ uid: 'guest-1' });
    expect(deriveCapabilityRegions(guestLobby, rulePack).host).toBe(true);
    expect(deriveScreenId(guestLobby)).toEqual({ screen: 'lobby', guard: 'ok' });
  });

  it('lobby and match Feign-style zones', () => {
    const lobby = deriveScreenId(baseInput());
    const caps = deriveCapabilityRegions(baseInput(), rulePack);
    const lobbyZones = deriveLayoutZones(lobby, baseInput(), caps, 'pick');
    expect(lobbyZones['layout:lobby-aside']).toBe(true);
    expect(lobbyZones['layout:lobby-main']).toBe(true);
    expect(lobbyZones['layout:lobby-rules']).toBe(true);
    expect(lobbyZones['layout:lobby-host-hint']).toBe(false);

    const match = deriveScreenId(
      baseInput({ room: baseRoom({ status: 'playing', phase: 'night', day: 1 }) }),
    );
    const matchZones = deriveLayoutZones(match, baseInput(), caps, 'pick');
    expect(matchZones['layout:match-ul']).toBe(true);
    expect(matchZones['layout:match-lr']).toBe(true);
    expect(matchZones['layout:match-ll']).toBe(false);

    const day = deriveScreenId(
      baseInput({ room: baseRoom({ status: 'playing', phase: 'day', day: 1 }) }),
    );
    const dayZones = deriveLayoutZones(day, baseInput(), caps, 'pick');
    expect(dayZones['layout:match-ul']).toBe(true);
    expect(dayZones['layout:match-lr']).toBe(false);
    expect(dayZones['layout:match-stage']).toBe(true);
  });

  it('CAPABILITY_LAYOUT_SLOTS documents cap placement', () => {
    expect(CAPABILITY_LAYOUT_SLOTS.host).toContain('layout:lobby-rules');
    expect(CAPABILITY_LAYOUT_SLOTS.host).toContain('layout:shell-header');
    expect(CAPABILITY_LAYOUT_SLOTS.roleDivine).toEqual(['layout:match-lr']);
  });
});