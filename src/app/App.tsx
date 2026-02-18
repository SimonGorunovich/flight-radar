import { useState, useRef, useEffect, useCallback } from "react";
import Api from "../api/Api.ts";
import "./App.css";
import type {
  MapHandle,
  PlanePosition,
  SimState,
  Waypoint,
} from "../types/types.ts";
import FlightSimulator from "../Flightsimulator.ts";
import MapComponent from "../components/Map/Map.tsx";
import { Header } from "../components/Header/Header.tsx";
import { RouteCard } from "../components/Routecard/Routecard.tsx";
import { ControlsCard } from "../components/Controlscard/Controlscard.tsx";
import { SpeedCard } from "../components/Speedcard/Speedcard.tsx";
import { PositionCard } from "../components/Positioncard/Positioncard.tsx";

const simulator = new FlightSimulator(300);

export default function App() {
  const mapRef = useRef<MapHandle>(null);

  const [route, setRoute] = useState<Waypoint[] | null>(null);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [simState, setSimState] = useState<SimState>("idle");
  const [position, setPosition] = useState<
    (PlanePosition & { progress: number }) | null
  >(null);
  const [speed, setSpeed] = useState(300);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    const onPosition = (pos: PlanePosition & { progress: number }) => {
      setPosition(pos);
      mapRef.current?.updatePlane(pos);
    };

    const onStateChange = ({ state }: { state: SimState }) =>
      setSimState(state);
    const onComplete = () => setCompleted(true);

    simulator.on("position", onPosition);
    simulator.on("stateChange", onStateChange);
    simulator.on("complete", onComplete);

    return () => {
      simulator.off("position", onPosition);
      simulator.off("stateChange", onStateChange);
      simulator.off("complete", onComplete);
    };
  }, []);

  const handleLoadRoute = useCallback(async () => {
    setLoadingRoute(true);
    setCompleted(false);
    try {
      // Api.js — нетипизированный JS, поэтому приводим тип явно
      const points = (await Api.getRoute()) as Waypoint[];
      setRoute(points);
      simulator.setRoute(points);
      mapRef.current?.drawRoute(points);
      setPosition({
        lat: points[0].lat,
        lon: points[0].lon,
        bearing: 0,
        progress: 0,
      });
    } finally {
      setLoadingRoute(false);
    }
  }, []);

  const handleStart = () => {
    setCompleted(false);
    simulator.start();
  };

  const handlePause = () => simulator.pause();

  const handleReset = () => {
    simulator.reset();
    setCompleted(false);
    if (route) {
      mapRef.current?.resetPlane(route[0]);
      setPosition({
        lat: route[0].lat,
        lon: route[0].lon,
        bearing: 0,
        progress: 0,
      });
    }
  };

  const handleSpeedChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setSpeed(val);
    simulator.setSpeed(val);
  };

  return (
    <div className="app">
      <Header simState={simState} completed={completed} />

      <div className="layout">
        <aside className="sidebar">
          <RouteCard
            route={route}
            loading={loadingRoute}
            onLoad={handleLoadRoute}
          />
          <ControlsCard
            simState={simState}
            hasRoute={!!route}
            onStart={handleStart}
            onPause={handlePause}
            onReset={handleReset}
          />
          <SpeedCard speed={speed} onChange={handleSpeedChange} />
          <PositionCard position={position} />
        </aside>

        <main className="map-container">
          <MapComponent ref={mapRef} />
        </main>
      </div>
    </div>
  );
}
