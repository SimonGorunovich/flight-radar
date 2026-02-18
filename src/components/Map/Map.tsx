import { useRef, useImperativeHandle, forwardRef } from "react";
import Map from "ol/Map";
import VectorLayer from "ol/layer/Vector";
import VectorSource from "ol/source/Vector";
import Feature from "ol/Feature";
import Point from "ol/geom/Point";
import LineString from "ol/geom/LineString";
import { fromLonLat } from "ol/proj";
import { Stroke, Style } from "ol/style";
import type { StyleLike } from "ol/style/Style";
import "ol/ol.css";

import "./Map.css";
import Plane from "../../assets/plane.png";
import type { MapHandle, PlanePosition, Waypoint } from "../../types/types";
import {
  bearingToRotation,
  buildRouteData,
  createPlaneStyle,
  createWaypointStyle,
  splitRouteByProgress,
  type RouteData,
} from "./utils";
import { useMapInit } from "./useMapInit";

const IMAGE_HEADING_OFFSET_DEG = -90;

const TRAVELED_STYLE = new Style({
  stroke: new Stroke({ color: "#4fc3f7", width: 3.5 }),
});

const REMAINING_STYLE = new Style({
  stroke: new Stroke({ color: "#4fc3f7", width: 3.5, lineDash: [8, 6] }),
});

const MapComponent = forwardRef<MapHandle>(function MapComponent(_props, ref) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Map | null>(null);
  const routeLayerRef = useRef<VectorLayer<VectorSource> | null>(null);
  const planeFeatureRef = useRef<Feature<Point> | null>(null);

  const traveledFeatureRef = useRef<Feature<LineString> | null>(null);
  const remainingFeatureRef = useRef<Feature<LineString> | null>(null);

  const routeDataRef = useRef<RouteData | null>(null);

  function updatePlane({
    lat,
    lon,
    bearing,
    progress = 0,
  }: PlanePosition & { progress?: number }): void {
    const feature = planeFeatureRef.current;
    if (!feature) return;

    feature.getGeometry()!.setCoordinates(fromLonLat([lon, lat]));

    const style = feature.getStyle() as StyleLike | null;
    if (style && style instanceof Style) {
      style
        .getImage()!
        .setRotation(bearingToRotation(bearing, IMAGE_HEADING_OFFSET_DEG));
      feature.changed();
    } else {
      feature.setStyle(
        createPlaneStyle(
          bearingToRotation(bearing, IMAGE_HEADING_OFFSET_DEG),
          Plane,
        ),
      );
    }

    const routeData = routeDataRef.current;
    if (!routeData || routeData.coords.length < 2) return;

    const [traveled, remaining] = splitRouteByProgress(routeData, progress);

    const traveledFeature = traveledFeatureRef.current;
    const remainingFeature = remainingFeatureRef.current;

    if (traveledFeature && traveled.length >= 2) {
      traveledFeature.getGeometry()!.setCoordinates(traveled);
    }
    if (remainingFeature && remaining.length >= 2) {
      remainingFeature.getGeometry()!.setCoordinates(remaining);
    }
  }

  function resetPlane(firstPoint: Waypoint): void {
    updatePlane({ ...firstPoint, bearing: 0, progress: 0 });
  }

  function drawRoute(points: Waypoint[]): void {
    const source = routeLayerRef.current?.getSource();
    if (!source) return;
    source.clear();

    const coords = points.map(({ lon, lat }) => fromLonLat([lon, lat]));

    routeDataRef.current = buildRouteData(coords);

    const traveledFeature = new Feature({ geometry: new LineString([]) });
    traveledFeature.setStyle(TRAVELED_STYLE);
    traveledFeatureRef.current = traveledFeature;
    source.addFeature(traveledFeature);

    const remainingFeature = new Feature({ geometry: new LineString(coords) });
    remainingFeature.setStyle(REMAINING_STYLE);
    remainingFeatureRef.current = remainingFeature;
    source.addFeature(remainingFeature);

    coords.forEach((coord, i) => {
      const dot = new Feature({ geometry: new Point(coord) });
      dot.setStyle(createWaypointStyle(i === 0, i === coords.length - 1));
      source.addFeature(dot);
    });

    const extent = source.getExtent();
    if (extent !== null) {
      mapRef.current?.getView().fit(extent, {
        padding: [60, 60, 60, 60],
        duration: 600,
        maxZoom: 12,
      });
    }

    updatePlane({ ...points[0], bearing: 0, progress: 0 });
  }

  useImperativeHandle(ref, () => ({ drawRoute, updatePlane, resetPlane }));

  useMapInit({ routeLayerRef, containerRef, planeFeatureRef, mapRef });

  return <div className="container" ref={containerRef} />;
});

export default MapComponent;
