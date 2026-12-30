import type { ReactNode } from 'react';

type StartGameAction = {
  disabled: boolean;
  onStartGame: () => void;
};

type Props = {
  wide?: boolean;
  showShellHeader: boolean;
  roomCode: string | null;
  error: string | null;
  warn: string | null;
  onLeaveRoom: () => void;
  startGame?: StartGameAction | null;
  children: ReactNode;
};

export function RoomShell({
  wide,
  showShellHeader,
  roomCode,
  error,
  warn,
  onLeaveRoom,
  startGame,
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
              <div className="room-header-actions">
                {startGame && (
                  <button
                    type="button"
                    className="cap-region-host start-game"
                    disabled={startGame.disabled}
                    onClick={startGame.onStartGame}
                  >
                    ゲーム開始（配役）
                  </button>
                )}
                <button type="button" className="secondary leave-room" onClick={onLeaveRoom}>
                  退室
                </button>
              </div>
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
