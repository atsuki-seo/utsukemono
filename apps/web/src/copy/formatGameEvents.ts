import type { GameEvent } from '@utsukemono/core';
import { redactEventsForPublic } from '@utsukemono/core';
import type { CopyContext } from './types.js';

export type FormattedEventLine = { key: string; text: string };

/** 公開 events ペイロード向け。占いは core の redact を通してから整形する。 */
export function formatGameEvents(
  events: GameEvent[] | undefined,
  ctx: CopyContext,
): FormattedEventLine[] {
  if (!events?.length) return [];
  const publicEvents = redactEventsForPublic(events);
  const lines: FormattedEventLine[] = [];

  publicEvents.forEach((ev, idx) => {
    if (ev.type === 'night_resolved') {
      const killed = ev.resolution.killedId;
      lines.push({
        key: `night-${idx}`,
        text: killed
          ? `夜の結果: ${ctx.playerName(killed)} が襲撃されました`
          : '夜の結果: 犠牲者なし',
      });
      return;
    }
    if (ev.type === 'vote_resolved') {
      const tallyLines = Object.entries(ev.tally.tallies).map(
        ([id, count]) => `${ctx.playerName(id)}: ${count}票`,
      );
      const elim = ev.tally.eliminatedId;
      const tieNote =
        ev.tally.tiedPlayerIds.length > 1
          ? `（同票: ${ev.tally.tiedPlayerIds.map(ctx.playerName).join('・')}）`
          : '';
      lines.push({
        key: `vote-tally-${idx}`,
        text: `投票: ${tallyLines.join(' / ') || '票なし'}`,
      });
      lines.push({
        key: `vote-elim-${idx}`,
        text: `処刑: ${elim ? ctx.playerName(elim) : 'なし'}${tieNote}`,
      });
    }
  });

  return lines;
}