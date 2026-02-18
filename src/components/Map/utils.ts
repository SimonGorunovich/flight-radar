import type { Coordinate } from "ol/coordinate";
import { Fill, Icon, Stroke, Style } from "ol/style";
import CircleStyle from "ol/style/Circle";

export function bearingToRotation(bearingDeg: number, offset: number): number {
  return ((bearingDeg + offset) * Math.PI) / 180;
}

export function createPlaneStyle(rotation: number, planeSrc: string): Style {
  return new Style({
    image: new Icon({
      src: planeSrc,
      scale: 1,
      anchor: [0.5, 0.5],
      anchorXUnits: "fraction",
      anchorYUnits: "fraction",
      rotation,
      rotateWithView: false,
    }),
  });
}

export function createWaypointStyle(isFirst: boolean, isLast: boolean): Style {
  const WAYPOINT_COLORS = {
    first: "#22c55e",
    last: "#ef4444",
    middle: "#ffffff",
  } as const;
  const color = isFirst
    ? WAYPOINT_COLORS.first
    : isLast
      ? WAYPOINT_COLORS.last
      : WAYPOINT_COLORS.middle;

  return new Style({
    image: new CircleStyle({
      radius: isFirst || isLast ? 7 : 5,
      fill: new Fill({ color }),
      stroke: new Stroke({ color: "#4fc3f7", width: 3 }),
    }),
  });
}

export interface RouteData {
  coords: Coordinate[];
  cumLengths: number[];
  totalLength: number;
}

export function splitRouteByProgress(
  data: RouteData,
  progress: number,
): [Coordinate[], Coordinate[]] {
  if (progress <= 0) return [[], [...data.coords]];
  if (progress >= 1) return [[...data.coords], []];

  const targetLen = progress * data.totalLength;

  let segIdx = data.cumLengths.length - 2;
  for (let i = 1; i < data.cumLengths.length; i++) {
    if (data.cumLengths[i] >= targetLen) {
      segIdx = i - 1;
      break;
    }
  }

  const segStart = data.cumLengths[segIdx];
  const segEnd = data.cumLengths[segIdx + 1];
  const segLen = segEnd - segStart;
  const t = segLen > 0 ? (targetLen - segStart) / segLen : 0;

  const p0 = data.coords[segIdx];
  const p1 = data.coords[segIdx + 1];
  const splitPoint: Coordinate = [
    p0[0] + t * (p1[0] - p0[0]),
    p0[1] + t * (p1[1] - p0[1]),
  ];

  const traveled = [...data.coords.slice(0, segIdx + 1), splitPoint];
  const remaining = [splitPoint, ...data.coords.slice(segIdx + 1)];

  return [traveled, remaining];
}

export function buildRouteData(coords: Coordinate[]): RouteData {
  const cumLengths = [0];
  for (let i = 1; i < coords.length; i++) {
    const dx = coords[i][0] - coords[i - 1][0];
    const dy = coords[i][1] - coords[i - 1][1];
    cumLengths.push(cumLengths[i - 1] + Math.sqrt(dx * dx + dy * dy));
  }
  return { coords, cumLengths, totalLength: cumLengths[cumLengths.length - 1] };
}
