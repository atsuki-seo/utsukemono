import type { RulePack } from '@utsukemono/core';
import type { PlayerRow } from '../gameHost.js';
import type { RoomSnapshot } from '../presentation/types.js';
import { HOST_TAB_HINT_MSG } from './constants.js';
import { PlayerRoster } from './PlayerRoster.js';

type Props = {
  room: RoomSnapshot;
  players: PlayerRow[];
  rulePack: RulePack;
  host: boolean;
  busy: boolean;
  onUpdateTiePolicy: (policy: 'noExecutionOnTie' | 'randomAmongTied') => void;
  onStartGame: () => void;
};

export function LobbyView(props: Props) {
  const { room, players, rulePack, host, busy } = props;
  return (
    <>
      {host && <p className="host-hint">{HOST_TAB_HINT_MSG}</p>}
      <div className="card">
        <p className="phase">待機中</p>
        <p>参加者 {players.length} 人</p>
        <PlayerRoster players={players} showDeathMarker={false} />
        {host && (
          <>
            <label htmlFor="tie">同票時の処刑</label>
            <select
              id="tie"
              value={room.settings.tieVotePolicy}
              onChange={(e) =>
                props.onUpdateTiePolicy(
                  e.target.value as 'noExecutionOnTie' | 'randomAmongTied',
                )
              }
            >
              <option value="noExecutionOnTie">同票なら処刑なし</option>
              <option value="randomAmongTied">同票からランダム</option>
            </select>
            <button type="button" disabled={busy || players.length < 2} onClick={props.onStartGame}>
              ゲーム開始（配役）
            </button>
          </>
        )}
      </div>
      <div className="card">
        <p>役職一覧（{rulePack.name}）</p>
        <div className="role-grid">
          {rulePack.roles.map((r) => (
            <div key={r.id} className="role-item">
              <strong>{r.ui.label}</strong>
              <span>{r.ui.description}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}