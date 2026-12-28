import { formatGuardMessage } from '../copy/index.js';
import type { GuardViolation } from '../presentation/types.js';

type Props = {
  guard: GuardViolation;
  showBackToEntry: boolean;
  onLeaveRoom: () => void;
};

export function InRoomView({ guard, showBackToEntry, onLeaveRoom }: Props) {
  return (
    <div className="card">
      <p className="phase">{formatGuardMessage(guard)}</p>
      {showBackToEntry && (
        <button type="button" className="secondary" onClick={onLeaveRoom}>
          トップへ戻る
        </button>
      )}
    </div>
  );
}