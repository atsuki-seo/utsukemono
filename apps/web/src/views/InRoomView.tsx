import { formatGuardMessage } from '../copy/index.js';
import type { GuardViolation } from '../presentation/types.js';

type Props = {
  guard: GuardViolation;
};

export function InRoomView({ guard }: Props) {
  return (
    <div className="card">
      <p className="phase">{formatGuardMessage(guard)}</p>
    </div>
  );
}
