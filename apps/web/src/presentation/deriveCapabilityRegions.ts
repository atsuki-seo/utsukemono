import type { RulePack } from '@utsukemono/core';
import { getRoleById } from '@utsukemono/core';
import { playerCanActAtNight } from './playerCanActAtNight.js';
import type { CapabilityRegions, PresentationInput } from './types.js';

export function deriveCapabilityRegions(
  input: PresentationInput,
  rulePack: RulePack,
): CapabilityRegions {
  const host =
    input.uid !== null &&
    input.room !== null &&
    input.room.meta.hostPlayerId === input.uid;

  let roleDivine = false;
  if (input.myRoleId) {
    const role = getRoleById(rulePack, input.myRoleId);
    roleDivine =
      role?.nightActionKind === 'divine' && input.divineLatest !== null;
  }

  let aliveAction = false;
  if (
    input.uid &&
    input.room?.status === 'playing' &&
    (input.room.phase === 'night' || input.room.phase === 'vote')
  ) {
    const row = input.players.find((p) => p.id === input.uid);
    if (row?.isAlive && input.myRoleId) {
      if (input.room.phase === 'vote') {
        aliveAction = true;
      } else if (
        input.room.phase === 'night' &&
        playerCanActAtNight(rulePack, {
          day: input.room.day,
          settings: input.room.settings,
          roleId: input.myRoleId,
          isAlive: row.isAlive,
        })
      ) {
        aliveAction = true;
      }
    }
  }

  return { host, roleDivine, aliveAction };
}