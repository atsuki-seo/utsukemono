import { formatWinnerFactionLabel } from '../copy/index.js';
import type { RulePack } from '@utsukemono/core';
import type { RoomSnapshot } from '../presentation/types.js';

type Props = {
  room: RoomSnapshot;
  rulePack: RulePack;
  onLeaveRoom: () => void;
};

export function ResultsView({ room, rulePack, onLeaveRoom }: Props) {
  return (
    <div className="card">
      <p className="phase">終了</p>
      <p>勝者: {formatWinnerFactionLabel(rulePack, room.winner?.factionId)}</p>
      <button type="button" className="secondary" onClick={onLeaveRoom}>
        トップへ戻る
      </button>
    </div>
  );
}