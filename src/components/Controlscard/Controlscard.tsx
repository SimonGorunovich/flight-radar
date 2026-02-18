import type { SimState } from "../../types/types";

interface ControlsCardProps {
  simState: SimState;
  hasRoute: boolean;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
}

export function ControlsCard({
  simState,
  hasRoute,
  onStart,
  onPause,
  onReset,
}: ControlsCardProps) {
  return (
    <section className="card">
      <h3 className="card-title">Управление</h3>
      <div className="controls-row">
        <button
          className="btn btn-success"
          onClick={onStart}
          disabled={!hasRoute || simState === "running"}
        >
          ▶ Старт
        </button>
        <button
          className="btn btn-warning"
          onClick={onPause}
          disabled={simState !== "running"}
        >
          ⏸ Пауза
        </button>
        <button
          className="btn btn-danger"
          onClick={onReset}
          disabled={!hasRoute}
        >
          ↺ Сброс
        </button>
      </div>
    </section>
  );
}
