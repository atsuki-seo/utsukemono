import type { DivineReveal } from '../presentation/types.js';
import type { CopyContext } from './types.js';

export function formatDivineReveal(reveal: DivineReveal, ctx: CopyContext): string {
  const verdict = reveal.isWerewolf ? '人狼' : '人狼ではない';
  return `${reveal.day}日目: ${ctx.playerName(reveal.targetId)} は${verdict}`;
}