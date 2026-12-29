import { formatWinnerFactionLabel } from '../copy/index.js';
import type { RulePack } from '@utsukemono/core';
import type { LayoutZones, RoomSnapshot } from '../presentation/types.js';

type Props = {
  layoutZones: LayoutZones;
  room: RoomSnapshot;
  rulePack: RulePack;
  onLeaveRoom: () => void;
};

export function ResultsView({ layoutZones, room, rulePack, onLeaveRoom }: Props) {
  if (!layoutZones['layout:results-main']) return null;
  return (
    <div className="layout-zone layout-results-main" data-layout-zone="layout:results-main">
      <div className="card">
        <p className="phase">終了</p>
        <p>勝者: {formatWinnerFactionLabel(rulePack, room.winner?.factionId)}</p>
        <button type="button" className="secondary" onClick={onLeaveRoom}>
          トップへ戻る
        </button>
      </div>
    </div>
  );
}