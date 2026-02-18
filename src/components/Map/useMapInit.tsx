import { useEffect } from "react";
import type { RefObject } from "react";
import Map from "ol/Map";
import { View, Feature } from "ol";
import { Point } from "ol/geom";
import TileLayer from "ol/layer/Tile";
import VectorLayer from "ol/layer/Vector";
import VectorSource from "ol/source/Vector";
import { OSM } from "ol/source";
import { fromLonLat } from "ol/proj";
import Plane from "../../assets/plane.png";
import { bearingToRotation, createPlaneStyle } from "./utils";

interface UseMapInitParams {
  routeLayerRef: RefObject<VectorLayer<VectorSource> | null>;
  containerRef: RefObject<HTMLDivElement | null>;
  planeFeatureRef: RefObject<Feature<Point> | null>;
  mapRef: RefObject<Map | null>;
}

const SPB_COORDS: [number, number] = [30.35, 59.93];
const IMAGE_HEADING_OFFSET_DEG = -90;

export const useMapInit = ({
  routeLayerRef,
  containerRef,
  planeFeatureRef,
  mapRef,
}: UseMapInitParams): void => {
  useEffect(() => {
    const routeSource = new VectorSource();
    const routeLayer = new VectorLayer({ source: routeSource, zIndex: 1 });
    routeLayerRef.current = routeLayer;

    const planeFeature = new Feature<Point>({
      geometry: new Point(fromLonLat([0, 0])),
    });
    planeFeature.setStyle(
      createPlaneStyle(bearingToRotation(0, IMAGE_HEADING_OFFSET_DEG), Plane),
    );
    planeFeatureRef.current = planeFeature;

    const planeLayer = new VectorLayer({
      source: new VectorSource({ features: [planeFeature] }),
      zIndex: 2,
    });

    const map = new Map({
      target: containerRef.current!,
      layers: [new TileLayer({ source: new OSM() }), routeLayer, planeLayer],
      view: new View({
        center: fromLonLat(SPB_COORDS),
        zoom: 10,
      }),
    });
    mapRef.current = map;

    return () => map.setTarget(undefined);
  }, []);
};
