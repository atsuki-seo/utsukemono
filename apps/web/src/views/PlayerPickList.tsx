import type { PlayerRow } from '../gameHost.js';

type Props = {
  players: PlayerRow[];
  value: string;
  onChange: (playerId: string) => void;
};

export function PlayerPickList({ players, value, onChange }: Props) {
  return (
    <div className="player-pick-list" role="listbox" aria-label="対象プレイヤー">
      {players.map((p) => {
        const selected = p.id === value;
        return (
          <button
            key={p.id}
            type="button"
            role="option"
            aria-selected={selected}
            className={`player-pick-option${selected ? ' is-selected' : ''}`}
            onClick={() => onChange(p.id)}
          >
            <span className="swatch" style={{ background: p.color }} />
            {p.displayName}
          </button>
        );
      })}
    </div>
  );
}
