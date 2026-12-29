import { cleanRoute, type Fix } from "@kaizen/core";
import { Camera, GeoJSONSource, Layer, type LngLatBounds, Map } from "@maplibre/maplibre-react-native";
import { useMemo, useState } from "react";
import { Text, View } from "react-native";

import { colors } from "../../theme";

const STREETS = "https://tiles.openfreemap.org/styles/fiord";
/** Without internet the route still shows, over a plain background. */
const PLAIN = {
  version: 8 as const,
  sources: {},
  layers: [{ id: "background", type: "background" as const, paint: { "background-color": colors.card } }],
};
const ZOOM = 16;
const PADDING = { top: 40, right: 40, bottom: 40, left: 40 };

const lngLat = ({ lng, lat }: Fix): [number, number] => [lng, lat];

function boundsOf(fixes: Fix[]): LngLatBounds {
  const lngs = fixes.map((f) => f.lng);
  const lats = fixes.map((f) => f.lat);
  return [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)];
}

/** `follow` keeps the last point in the center; otherwise the whole route fits. Shows nothing without points. */
export function RouteMap({ route, follow }: { route: Fix[][]; follow: boolean }) {
  const [style, setStyle] = useState<typeof STREETS | typeof PLAIN>(STREETS);
  const { lines, fixes } = useMemo(() => {
    const segments = cleanRoute(route);
    return {
      fixes: segments.flat(),
      lines: {
        type: "FeatureCollection" as const,
        features: segments
          .filter((s) => s.length > 1)
          .map((s) => ({
            type: "Feature" as const,
            properties: {},
            geometry: { type: "LineString" as const, coordinates: s.map(lngLat) },
          })),
      },
    };
  }, [route]);
  const last = fixes.at(-1);
  if (!last) return null;

  return (
    <View className="flex-1 overflow-hidden rounded-3xl bg-card" accessibilityLabel="Mapa do trajeto" accessible>
      <Map
        style={{ flex: 1 }}
        mapStyle={style}
        logo={false}
        attribution={false}
        touchRotate={false}
        touchPitch={false}
        onDidFailLoadingMap={() => setStyle(PLAIN)}
      >
        {follow || fixes.length === 1 ? (
          <Camera center={lngLat(last)} zoom={ZOOM} duration={500} easing="ease" />
        ) : (
          <Camera initialViewState={{ bounds: boundsOf(fixes), padding: PADDING }} maxZoom={ZOOM + 1} />
        )}
        <GeoJSONSource id="route" data={lines}>
          <Layer
            id="route-line"
            type="line"
            layout={{ "line-cap": "round", "line-join": "round" }}
            paint={{ "line-color": colors.chalk, "line-width": 5 }}
          />
        </GeoJSONSource>
        <GeoJSONSource
          id="position"
          data={{ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: lngLat(last) } }}
        >
          <Layer
            id="position-dot"
            type="circle"
            paint={{
              "circle-color": colors.plate,
              "circle-radius": 8,
              "circle-stroke-color": colors.ink,
              "circle-stroke-width": 3,
            }}
          />
        </GeoJSONSource>
      </Map>
      {style === STREETS && (
        <Text className="absolute bottom-0 right-0 rounded-tl-lg bg-ink px-2 py-1 font-body text-[11px] text-muted">
          OpenFreeMap © OpenMapTiles, dados do OpenStreetMap
        </Text>
      )}
    </View>
  );
}
