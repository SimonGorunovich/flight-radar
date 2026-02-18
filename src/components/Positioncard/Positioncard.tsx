import type { PlanePosition } from "../../types/types";

interface PositionCardProps {
  position: (PlanePosition & { progress: number }) | null;
}

export function PositionCard({ position }: PositionCardProps) {
  const progressPercent = position ? Math.round(position.progress * 100) : 0;

  return (
    <section className="card">
      <h3 className="card-title">Позиция самолёта</h3>
      {position ? (
        <>
          <div className="position-grid">
            <div className="pos-item">
              <span className="pos-label">Широта</span>
              <span className="pos-value">{position.lat.toFixed(5)}°</span>
            </div>
            <div className="pos-item">
              <span className="pos-label">Долгота</span>
              <span className="pos-value">{position.lon.toFixed(5)}°</span>
            </div>
            <div className="pos-item">
              <span className="pos-label">Курс</span>
              <span className="pos-value">{Math.round(position.bearing)}°</span>
            </div>
            <div className="pos-item">
              <span className="pos-label">Прогресс</span>
              <span className="pos-value">{progressPercent}%</span>
            </div>
          </div>
          <div className="progress-bar-wrap">
            <div
              className="progress-bar"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </>
      ) : (
        <p className="empty-hint">Загрузите маршрут для начала</p>
      )}
    </section>
  );
}
