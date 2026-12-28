import type { RulePack } from '@utsukemono/core';

export type CopyContext = {
  rulePack: RulePack;
  playerName: (playerId: string) => string;
};