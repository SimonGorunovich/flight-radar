interface SpeedCardProps {
  speed: number;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function SpeedCard({ speed, onChange }: SpeedCardProps) {
  return (
    <section className="card">
      <h3 className="card-title">Скорость</h3>
      <div className="speed-display">
        <span className="speed-value">{speed}</span>
        <span className="speed-unit">км/ч</span>
      </div>
      <input
        type="range"
        min={50}
        max={1000}
        step={50}
        value={speed}
        onChange={onChange}
        className="speed-slider"
      />
      <div className="speed-labels">
        <span>50</span>
        <span>1000</span>
      </div>
    </section>
  );
}
