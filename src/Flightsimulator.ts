import mitt, { type Emitter } from "mitt";
import type { Waypoint, PlanePosition, SimState } from "./types/types";

interface Segment {
  from: Waypoint;
  to: Waypoint;
  distance: number;
  bearing: number;
}

interface PositionEvent extends PlanePosition {
  progress: number;
}

interface StateChangeEvent {
  state: SimState;
}

type SimulatorEvents = {
  position: PositionEvent;
  stateChange: StateChangeEvent;
  complete: void;
};

class FlightSimulator {
  private _speed: number;
  private _emitter: Emitter<SimulatorEvents>;

  private _route: Waypoint[];
  private _segments: Segment[];
  private _totalDistance: number;
  private _distanceTraveled: number;

  private _state: SimState;
  private _lastTimestamp: number | null;
  private _rafId: number | null;

  constructor(speed = 300) {
    this._speed = speed;
    this._emitter = mitt<SimulatorEvents>();

    this._route = [];
    this._segments = [];
    this._totalDistance = 0;
    this._distanceTraveled = 0;

    this._state = "idle";
    this._lastTimestamp = null;
    this._rafId = null;
  }

  on<K extends keyof SimulatorEvents>(
    event: K,
    handler: (payload: SimulatorEvents[K]) => void,
  ): void {
    this._emitter.on(event, handler as never);
  }

  off<K extends keyof SimulatorEvents>(
    event: K,
    handler: (payload: SimulatorEvents[K]) => void,
  ): void {
    this._emitter.off(event, handler as never);
  }

  get state(): SimState {
    return this._state;
  }

  get speed(): number {
    return this._speed;
  }

  setRoute(points: Waypoint[]): void {
    this._route = points;
    this._buildSegments(points);
    this._distanceTraveled = 0;
    this._setState("idle");
    this._emitInitialPosition();
  }

  setSpeed(speed: number): void {
    this._speed = Math.max(1, speed);
  }

  start(): void {
    if (!this._route.length) return;
    if (this._state === "running") return;

    this._setState("running");
    this._lastTimestamp = null;
    this._rafId = requestAnimationFrame((ts) => this._tick(ts));
  }

  pause(): void {
    if (this._state !== "running") return;
    this._setState("paused");
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  reset(): void {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    this._distanceTraveled = 0;
    this._lastTimestamp = null;
    this._setState("idle");
    this._emitInitialPosition();
  }

  private _setState(state: SimState): void {
    this._state = state;
    this._emitter.emit("stateChange", { state });
  }

  private _buildSegments(points: Waypoint[]): void {
    this._segments = [];
    this._totalDistance = 0;

    for (let i = 0; i < points.length - 1; i++) {
      const from = points[i];
      const to = points[i + 1];
      const distance = this._haversineDistance(from, to);
      const bearing = this._bearing(from, to);
      this._segments.push({ from, to, distance, bearing });
      this._totalDistance += distance;
    }
  }

  private _emitInitialPosition(): void {
    if (!this._route.length) return;
    const p = this._route[0];
    const bearing = this._segments[0]?.bearing ?? 0;
    this._emitter.emit("position", {
      lat: p.lat,
      lon: p.lon,
      bearing,
      progress: 0,
    });
  }

  private _tick(timestamp: number): void {
    if (this._state !== "running") return;

    if (this._lastTimestamp !== null) {
      const deltaMs = timestamp - this._lastTimestamp;
      const deltaKm = this._speed * (deltaMs / 3_600_000);
      this._distanceTraveled += deltaKm;
    }
    this._lastTimestamp = timestamp;

    if (this._distanceTraveled >= this._totalDistance) {
      const last = this._route[this._route.length - 1];
      const bearing = this._segments[this._segments.length - 1]?.bearing ?? 0;
      this._emitter.emit("position", {
        lat: last.lat,
        lon: last.lon,
        bearing,
        progress: 1,
      });
      this._setState("idle");
      this._emitter.emit("complete");
      return;
    }

    const { lat, lon, bearing } = this._interpolatePosition(
      this._distanceTraveled,
    );
    this._emitter.emit("position", {
      lat,
      lon,
      bearing,
      progress: this._distanceTraveled / this._totalDistance,
    });

    this._rafId = requestAnimationFrame((ts) => this._tick(ts));
  }

  private _interpolatePosition(traveled: number): PlanePosition {
    let accumulated = 0;

    for (const seg of this._segments) {
      if (accumulated + seg.distance >= traveled) {
        const distIntoSeg = traveled - accumulated;
        const pos = this._destinationPoint(seg.from, distIntoSeg, seg.bearing);
        return { ...pos, bearing: seg.bearing };
      }
      accumulated += seg.distance;
    }

    const last = this._route[this._route.length - 1];
    return { lat: last.lat, lon: last.lon, bearing: 0 };
  }

  private _haversineDistance(a: Waypoint, b: Waypoint): number {
    const R = 6371;
    const dLat = this._toRad(b.lat - a.lat);
    const dLon = this._toRad(b.lon - a.lon);
    const lat1 = this._toRad(a.lat);
    const lat2 = this._toRad(b.lat);
    const h =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.asin(Math.sqrt(h));
  }

  private _bearing(a: Waypoint, b: Waypoint): number {
    const lat1 = this._toRad(a.lat);
    const lat2 = this._toRad(b.lat);
    const dLon = this._toRad(b.lon - a.lon);
    const y = Math.sin(dLon) * Math.cos(lat2);
    const x =
      Math.cos(lat1) * Math.sin(lat2) -
      Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
    return (this._toDeg(Math.atan2(y, x)) + 360) % 360;
  }

  private _destinationPoint(
    origin: Waypoint,
    distance: number,
    bearing: number,
  ): Waypoint {
    const R = 6371;
    const d = distance / R;
    const brng = this._toRad(bearing);
    const lat1 = this._toRad(origin.lat);
    const lon1 = this._toRad(origin.lon);

    const lat2 = Math.asin(
      Math.sin(lat1) * Math.cos(d) +
        Math.cos(lat1) * Math.sin(d) * Math.cos(brng),
    );
    const lon2 =
      lon1 +
      Math.atan2(
        Math.sin(brng) * Math.sin(d) * Math.cos(lat1),
        Math.cos(d) - Math.sin(lat1) * Math.sin(lat2),
      );

    return {
      lat: this._toDeg(lat2),
      lon: ((this._toDeg(lon2) + 540) % 360) - 180,
    };
  }

  private _toRad(deg: number): number {
    return (deg * Math.PI) / 180;
  }

  private _toDeg(rad: number): number {
    return (rad * 180) / Math.PI;
  }
}

export default FlightSimulator;
