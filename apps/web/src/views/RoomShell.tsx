import type { ReactNode } from 'react';

type Props = {
  roomCode: string | null;
  error: string | null;
  warn: string | null;
  onLeaveRoom: () => void;
  children: ReactNode;
};

export function RoomShell({ roomCode, error, warn, onLeaveRoom, children }: Props) {
  return (
    <div className="app">
      <h1 className="brand">Utsukemono</h1>
      {roomCode && (
        <header className="room-header">
          <p className="tagline">部屋 {roomCode}</p>
          <button type="button" className="secondary leave-room" onClick={onLeaveRoom}>
            退室
          </button>
        </header>
      )}
      {error && <p className="error">{error}</p>}
      {warn && <p className="warn">{warn}</p>}
      {children}
    </div>
  );
}