import type { SimState } from "../../types/types";

interface AppHeaderProps {
  simState: SimState;
  completed: boolean;
}

export function Header({ simState, completed }: AppHeaderProps) {
  return (
    <header className="header">
      <div className="header-logo">
        <span className="logo-icon">✈</span>
        <span className="logo-text">FlightRadar</span>
      </div>
      <div className="header-status">
        {completed && (
          <span className="badge badge-complete">Маршрут завершён</span>
        )}
        {simState === "running" && (
          <span className="badge badge-running">В полёте</span>
        )}
        {simState === "paused" && (
          <span className="badge badge-paused">Пауза</span>
        )}
      </div>
    </header>
  );
}
