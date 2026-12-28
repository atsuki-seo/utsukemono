import type { PlayerColor } from './constants.js';

type Props = {
  displayName: string;
  color: PlayerColor;
  roomId: string;
  busy: boolean;
  error: string | null;
  colorOptions: readonly PlayerColor[];
  onDisplayNameChange: (value: string) => void;
  onColorChange: (value: PlayerColor) => void;
  onRoomIdChange: (value: string) => void;
  onCreateRoom: () => void;
  onJoinRoom: () => void;
};

export function EntryView(props: Props) {
  return (
    <div className="app">
      <h1 className="brand">Utsukemono</h1>
      <p className="tagline">部屋制人狼 — 表示名と色だけで遊ぶ</p>
      {props.error && <p className="error">{props.error}</p>}
      <div className="card">
        <label htmlFor="name">表示名</label>
        <input
          id="name"
          value={props.displayName}
          onChange={(e) => props.onDisplayNameChange(e.target.value)}
          placeholder="たろう"
        />
        <label htmlFor="color">識別色</label>
        <select
          id="color"
          value={props.color}
          onChange={(e) => props.onColorChange(e.target.value as PlayerColor)}
        >
          {props.colorOptions.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <button type="button" disabled={props.busy} onClick={props.onCreateRoom}>
          部屋を作る
        </button>
      </div>
      <div className="card">
        <label htmlFor="room">部屋コード</label>
        <input
          id="room"
          value={props.roomId}
          onChange={(e) => props.onRoomIdChange(e.target.value)}
          placeholder="ABC123"
        />
        <button type="button" className="secondary" disabled={props.busy} onClick={props.onJoinRoom}>
          入室
        </button>
      </div>
    </div>
  );
}