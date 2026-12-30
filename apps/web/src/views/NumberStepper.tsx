type Props = {
  id?: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
};

export function NumberStepper({ id, label, value, min, max, step, onChange }: Props) {
  const clamp = (next: number) => Math.min(max, Math.max(min, next));

  return (
    <div className="number-stepper">
      <button
        type="button"
        className="secondary number-stepper-btn"
        aria-label={`${label}を減らす`}
        disabled={value <= min}
        onClick={() => onChange(clamp(value - step))}
      >
        −
      </button>
      <span id={id} className="number-stepper-value" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className="secondary number-stepper-btn"
        aria-label={`${label}を増やす`}
        disabled={value >= max}
        onClick={() => onChange(clamp(value + step))}
      >
        ＋
      </button>
    </div>
  );
}
