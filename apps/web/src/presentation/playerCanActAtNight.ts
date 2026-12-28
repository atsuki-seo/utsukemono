import { getRoleById, type RulePack } from '@utsukemono/core';

/** Mirrors packages/core/src/game/night.ts canActAtNight for presentation guards. */
export function playerCanActAtNight(
  rulePack: RulePack,
  params: {
    day: number;
    settings: RulePack['defaultSettings'];
    roleId: string;
    isAlive: boolean;
  },
): boolean {
  if (!params.isAlive) return false;
  const role = getRoleById(rulePack, params.roleId);
  if (!role?.nightActionKind) return false;
  if (
    role.nightActionKind === 'divine' &&
    params.day === 1 &&
    !params.settings.seerActsOnFirstNight
  ) {
    return false;
  }
  return true;
}