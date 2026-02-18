import type { Waypoint } from "../../types/types";

interface RouteCardProps {
  route: Waypoint[] | null;
  loading: boolean;
  onLoad: () => void;
}

export function RouteCard({ route, loading, onLoad }: RouteCardProps) {
  return (
    <section className="card">
      <h3 className="card-title">Маршрут</h3>
      <button className="btn btn-primary" onClick={onLoad} disabled={loading}>
        {loading ? (
          <>
            <span className="spinner" /> Загрузка…
          </>
        ) : (
          <>
            <span>📡</span> Загрузить маршрут
          </>
        )}
      </button>
      {route && (
        <div className="route-info">
          <span className="info-label">Точек маршрута</span>
          <span className="info-value">{route.length}</span>
        </div>
      )}
    </section>
  );
}
