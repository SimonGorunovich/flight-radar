export interface Waypoint {
  lat: number;
  lon: number;
}

export interface PlanePosition extends Waypoint {
  bearing: number;
}

export interface MapHandle {
  drawRoute: (points: Waypoint[]) => void;
  updatePlane: (position: PlanePosition) => void;
  resetPlane: (firstPoint: Waypoint) => void;
}

export type SimState = "idle" | "running" | "paused";
