import type { GameEvent } from './advance.js';

/** Firestore events 向け。占い結果は秘匿し、公開監査用 payload にだけ載せる。 */
export function redactEventsForPublic(events: GameEvent[]): GameEvent[] {
  return events.map((event) => {
    if (event.type !== 'night_resolved') return event;
    const { divineResults: _divine, ...resolution } = event.resolution;
    return {
      type: 'night_resolved',
      resolution: { ...resolution, divineResults: [] },
    };
  });
}

export type DivineReveal = {
  day: number;
  targetId: string;
  isWerewolf: boolean;
};

/** 占い師ごとに secrets へ書く行。 */
export function extractDivineReveals(
  day: number,
  events: GameEvent[],
): { seerId: string; reveal: DivineReveal }[] {
  const out: { seerId: string; reveal: DivineReveal }[] = [];
  for (const event of events) {
    if (event.type !== 'night_resolved') continue;
    for (const d of event.resolution.divineResults) {
      out.push({
        seerId: d.seerId,
        reveal: { day, targetId: d.targetId, isWerewolf: d.isWerewolf },
      });
    }
  }
  return out;
}