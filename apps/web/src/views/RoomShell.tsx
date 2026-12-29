import type { ReactNode } from 'react';

type Props = {
  wide?: boolean;
  showShellHeader: boolean;
  roomCode: string | null;
  error: string | null;
  warn: string | null;
  onLeaveRoom: () => void;
  children: ReactNode;
};

export function RoomShell({
  wide,
  showShellHeader,
  roomCode,
  error,
  warn,
  onLeaveRoom,
  children,
}: Props) {
  return (
    <div className={`app${wide ? ' app--wide' : ''}`}>
      {showShellHeader && (
        <>
          <h1 className="brand">Utsukemono</h1>
          {roomCode && (
            <header className="room-header layout-zone" data-layout-zone="layout:shell-header">
              <p className="tagline">部屋 {roomCode}</p>
              <button type="button" className="secondary leave-room" onClick={onLeaveRoom}>
                退室
              </button>
            </header>
          )}
        </>
      )}
      {error && <p className="error">{error}</p>}
      {warn && <p className="warn">{warn}</p>}
      {children}
    </div>
  );
}