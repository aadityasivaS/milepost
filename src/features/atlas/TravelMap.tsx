import { useEffect, useMemo, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import { Globe, Layers } from "lucide-react";
import { DEFAULT_MAP_STYLE_URL, MODE_META } from "@/domain/constants";
import { buildGreatCircleSegments, hasCoordinates } from "@/domain/calculations/geo";
import type { Journey, Place, PlaceVisit } from "@/domain/types";

type TravelMapProps = {
  places: Place[];
  journeys: Journey[];
  placeVisits?: PlaceVisit[];
  selectedPlaceId?: string | null;
  selectedJourneyId?: string | null;
  onSelectPlace?: (placeId: string) => void;
  className?: string;
  compact?: boolean;
  showLegend?: boolean;
  interactive?: boolean;
  focusPlaceId?: string | null;
  controlsPosition?: "top-right" | "bottom-right" | "bottom-left";
  preserveDrawingBuffer?: boolean;
};

/**
 * Applies a restrained dark-navy cartographic theme over OpenFreeMap Liberty
 * (subdued geography, dark water/land, clear roads, borders, and place labels).
 */
function applyDarkCartography(map: maplibregl.Map) {
  const style = map.getStyle();
  if (!style?.layers) return;

  for (const layer of style.layers) {
    const id = layer.id.toLowerCase();
    try {
      if (layer.type === "background") {
        map.setPaintProperty(layer.id, "background-color", "#080D1A");
      } else if (layer.type === "fill") {
        if (id.includes("water")) {
          map.setPaintProperty(layer.id, "fill-color", "#050914");
        } else if (id.includes("park") || id.includes("forest") || id.includes("wood") || id.includes("grass")) {
          map.setPaintProperty(layer.id, "fill-color", "#0C1829");
          map.setPaintProperty(layer.id, "fill-opacity", 0.55);
        } else if (id.includes("building")) {
          map.setPaintProperty(layer.id, "fill-color", "#131E36");
        } else {
          map.setPaintProperty(layer.id, "fill-color", "#0D1526");
        }
      } else if (layer.type === "line") {
        if (id.includes("water") || id.includes("river")) {
          map.setPaintProperty(layer.id, "line-color", "#050914");
        } else if (id.includes("boundary") || id.includes("border")) {
          map.setPaintProperty(layer.id, "line-color", "#647AA3");
          map.setPaintProperty(layer.id, "line-opacity", 0.38);
        } else if (id.includes("motorway") || id.includes("trunk") || id.includes("highway")) {
          map.setPaintProperty(layer.id, "line-color", "#27375F");
          map.setPaintProperty(layer.id, "line-opacity", 0.65);
        } else if (id.includes("road") || id.includes("street") || id.includes("rail")) {
          map.setPaintProperty(layer.id, "line-color", "#192542");
          map.setPaintProperty(layer.id, "line-opacity", 0.55);
        }
      } else if (layer.type === "symbol") {
        if (id.includes("water")) {
          map.setPaintProperty(layer.id, "text-color", "#4A6185");
          map.setPaintProperty(layer.id, "text-halo-color", "#050914");
        } else {
          map.setPaintProperty(layer.id, "text-color", "#95B2B0");
          map.setPaintProperty(layer.id, "text-halo-color", "#060A14");
          map.setPaintProperty(layer.id, "text-halo-width", 1.2);
        }
      }
    } catch {
      // Ignore individual layer property mismatches across custom styles
    }
  }
}

export function TravelMap({
  places,
  journeys,
  placeVisits = [],
  selectedPlaceId,
  selectedJourneyId,
  onSelectPlace,
  className = "h-full w-full",
  compact = false,
  showLegend = true,
  interactive = true,
  focusPlaceId,
  controlsPosition = "bottom-right",
  preserveDrawingBuffer = false,
}: TravelMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [mapError, setMapError] = useState(false);

  const placeMap = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);

  const visitMap = useMemo(() => {
    const m = new Map<string, PlaceVisit["visitType"]>();
    for (const v of placeVisits) m.set(v.placeId, v.visitType);
    return m;
  }, [placeVisits]);

  const mappablePlaces = useMemo(
    () => places.filter((p) => hasCoordinates(p)),
    [places]
  );

  const routeFeatures = useMemo(() => {
    const features: GeoJSON.Feature<GeoJSON.LineString>[] = [];
    for (const j of journeys) {
      if (j.status === "cancelled" || j.status === "not_taken") continue;
      const origin = placeMap.get(j.originPlaceId);
      const dest = placeMap.get(j.destinationPlaceId);
      if (!hasCoordinates(origin) || !hasCoordinates(dest)) continue;

      const start: [number, number] = [origin.longitude, origin.latitude];
      const end: [number, number] = [dest.longitude, dest.latitude];

      const segments =
        j.mode === "flight"
          ? buildGreatCircleSegments(start, end, 48)
          : [[start, end]];

      const isSelected = selectedJourneyId === j.id;

      for (const coords of segments) {
        features.push({
          type: "Feature",
          properties: {
            journeyId: j.id,
            mode: j.mode,
            color: isSelected ? "#C6EBBE" : MODE_META[j.mode].color,
            status: j.status,
            isSelected,
          },
          geometry: {
            type: "LineString",
            coordinates: coords,
          },
        });
      }
    }
    return {
      type: "FeatureCollection" as const,
      features,
    };
  }, [journeys, placeMap, selectedJourneyId]);

  useEffect(() => {
    if (!containerRef.current) return;
    let cancelled = false;

    try {
      const map = new maplibregl.Map({
        container: containerRef.current,
        style: DEFAULT_MAP_STYLE_URL,
        center: [28, 24],
        zoom: compact ? 1.5 : 2.3,
        interactive,
        attributionControl: { compact: true },
        canvasContextAttributes: { preserveDrawingBuffer },
      });

      if (interactive && !compact) {
        map.addControl(
          new maplibregl.NavigationControl({ showCompass: false }),
          controlsPosition
        );
      }

      const fallbackTimer = window.setTimeout(() => {
        if (!cancelled && !map.isStyleLoaded()) {
          setMapError(true);
        }
      }, 9000);

      map.on("load", () => {
        window.clearTimeout(fallbackTimer);
        if (cancelled) return;
        applyDarkCartography(map);
        setLoaded(true);
        setMapError(false);

        map.addSource("milepost-routes", {
          type: "geojson",
          data: routeFeatures,
        });

        // Electric Royal / deep halo beneath routes
        map.addLayer({
          id: "milepost-routes-halo",
          type: "line",
          source: "milepost-routes",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: {
            "line-color": ["case", ["get", "isSelected"], "#020887", "#060A14"],
            "line-width": ["case", ["get", "isSelected"], 7, 4],
            "line-opacity": ["case", ["get", "isSelected"], 0.65, 0.45],
          },
        });

        // Primary colored schematic route lines
        map.addLayer({
          id: "milepost-routes-solid",
          type: "line",
          source: "milepost-routes",
          filter: ["!=", ["get", "status"], "planned"],
          layout: { "line-cap": "round", "line-join": "round" },
          paint: {
            "line-color": ["get", "color"],
            "line-width": ["case", ["get", "isSelected"], 3.2, 2.1],
            "line-opacity": 0.92,
          },
        });

        // Dashed lines for planned/upcoming journeys
        map.addLayer({
          id: "milepost-routes-planned",
          type: "line",
          source: "milepost-routes",
          filter: ["==", ["get", "status"], "planned"],
          layout: { "line-cap": "round", "line-join": "round" },
          paint: {
            "line-color": ["get", "color"],
            "line-width": 1.8,
            "line-dasharray": [2, 2.5],
            "line-opacity": 0.72,
          },
        });
      });

      map.on("error", () => {
        if (!cancelled && !map.isStyleLoaded()) {
          setMapError(true);
        }
      });

      mapRef.current = map;

      return () => {
        cancelled = true;
        window.clearTimeout(fallbackTimer);
        markersRef.current.forEach((m) => m.remove());
        markersRef.current = [];
        map.remove();
        mapRef.current = null;
      };
    } catch {
      setMapError(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded) return;

    const src = map.getSource("milepost-routes") as maplibregl.GeoJSONSource | undefined;
    if (src) {
      src.setData(routeFeatures);
    }

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const activePlaceIds = new Set<string>();
    for (const j of journeys) {
      if (j.status === "cancelled" || j.status === "not_taken") continue;
      activePlaceIds.add(j.originPlaceId);
      activePlaceIds.add(j.destinationPlaceId);
    }

    const displayPlaces =
      journeys.length > 0
        ? mappablePlaces.filter((p) => activePlaceIds.has(p.id) || visitMap.has(p.id))
        : mappablePlaces;

    for (const place of displayPlaces) {
      if (!hasCoordinates(place)) continue;
      const isSelected = selectedPlaceId === place.id;
      const visitType = visitMap.get(place.id);
      const el = document.createElement("button");
      el.type = "button";
      el.setAttribute("aria-label", `Select ${place.name}`);
      el.className = "group relative flex items-center justify-center focus:outline-none";

      const color = isSelected
        ? "#C6EBBE"
        : visitType === "overnight"
          ? "#334195"
          : visitType === "visited"
            ? "#C6EBBE"
            : visitType === "wishlist"
              ? "#647AA3"
              : "#95B2B0";

      const dotSize = isSelected ? 13 : compact ? 7 : 9;
      el.style.width = `${dotSize + 12}px`;
      el.style.height = `${dotSize + 12}px`;

      const inner = document.createElement("span");
      inner.style.display = "block";
      inner.style.width = `${dotSize}px`;
      inner.style.height = `${dotSize}px`;
      inner.style.borderRadius = "9999px";
      inner.style.backgroundColor = color;
      inner.style.border = isSelected ? "2.5px solid #020887" : "1.5px solid #060A14";
      inner.style.boxShadow = isSelected
        ? "0 0 0 5px rgba(2, 8, 135, 0.45), 0 0 14px rgba(198, 235, 190, 0.5)"
        : "0 2px 8px rgba(0, 0, 0, 0.65)";
      inner.style.transition = "transform 160ms ease";
      el.appendChild(inner);

      if (onSelectPlace) {
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          onSelectPlace(place.id);
        });
      }

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([place.longitude, place.latitude])
        .addTo(map);
      markersRef.current.push(marker);
    }

    if (!focusPlaceId && displayPlaces.length > 0 && !selectedJourneyId) {
      if (displayPlaces.length === 1 && hasCoordinates(displayPlaces[0])) {
        map.easeTo({
          center: [displayPlaces[0].longitude, displayPlaces[0].latitude],
          zoom: compact ? 3.5 : 4.5,
          duration: 600,
        });
      } else {
        const bounds = new maplibregl.LngLatBounds();
        for (const p of displayPlaces) {
          if (hasCoordinates(p)) bounds.extend([p.longitude, p.latitude]);
        }
        map.fitBounds(bounds, {
          padding: compact ? 40 : 110,
          maxZoom: compact ? 4.5 : 5.5,
          duration: 650,
        });
      }
    }
  }, [compact, focusPlaceId, journeys, loaded, mappablePlaces, onSelectPlace, routeFeatures, selectedJourneyId, selectedPlaceId, visitMap]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded || !focusPlaceId) return;
    const target = placeMap.get(focusPlaceId);
    if (!hasCoordinates(target)) return;
    map.flyTo({
      center: [target.longitude, target.latitude],
      zoom: Math.max(map.getZoom(), 5.0),
      duration: 900,
      essential: true,
    });
  }, [focusPlaceId, loaded, placeMap]);

  return (
    <div className={`relative overflow-hidden bg-[#060A14] ${className}`}>
      <div ref={containerRef} className="h-full w-full" />

      {!loaded && !mapError && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#060A14] text-[#95B2B0]">
          <Globe className="mb-2.5 size-7 animate-pulse text-[#647AA3]" strokeWidth={1.5} />
          <p className="font-editorial text-base italic text-[#F0F4F8]">Charting world atlas…</p>
        </div>
      )}

      {mapError && (
        <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-br from-[#060A14] via-[#0B1222] to-[#080E1C] p-6 text-[#F0F4F8]">
          <div className="flex items-center gap-2 pt-16 text-xs text-[#95B2B0]">
            <Layers className="size-3.5 text-[#647AA3]" />
            <span>Schematic atlas view (map tiles unavailable)</span>
          </div>
          <svg
            viewBox="-180 -90 360 180"
            className="my-auto h-full max-h-[65vh] w-full"
            preserveAspectRatio="xMidYMid meet"
            aria-label="Schematic map fallback"
          >
            {[-60, -30, 0, 30, 60].map((lat) => (
              <line
                key={`lat-${lat}`}
                x1={-180}
                x2={180}
                y1={-lat}
                y2={-lat}
                stroke="rgba(149,178,176,0.1)"
                strokeWidth="0.35"
              />
            ))}
            {[-120, -60, 0, 60, 120].map((lon) => (
              <line
                key={`lon-${lon}`}
                x1={lon}
                x2={lon}
                y1={-90}
                y2={90}
                stroke="rgba(149,178,176,0.1)"
                strokeWidth="0.35"
              />
            ))}
            {routeFeatures.features.map((f, idx) => {
              const d = f.geometry.coordinates
                .map(([lon, lat], i) => `${i === 0 ? "M" : "L"} ${lon} ${-lat}`)
                .join(" ");
              return (
                <path
                  key={idx}
                  d={d}
                  fill="none"
                  stroke={String(f.properties?.color ?? "#647AA3")}
                  strokeWidth={f.properties?.isSelected ? "1.6" : "0.95"}
                  strokeDasharray={f.properties?.status === "planned" ? "3 3" : undefined}
                  opacity={0.88}
                />
              );
            })}
            {mappablePlaces.map((p) => (
              <circle
                key={p.id}
                cx={p.longitude!}
                cy={-p.latitude!}
                r={selectedPlaceId === p.id ? 3.5 : 2.2}
                fill={selectedPlaceId === p.id ? "#C6EBBE" : "#95B2B0"}
                className={onSelectPlace ? "cursor-pointer" : ""}
                onClick={() => onSelectPlace?.(p.id)}
              >
                <title>{p.name}</title>
              </circle>
            ))}
          </svg>
          <div className="h-6" />
        </div>
      )}

      {showLegend && !mapError && (
        <div className="pointer-events-none fixed bottom-3 left-3 z-20 hidden flex-wrap items-center gap-x-3 gap-y-1 rounded-full border border-[#95B2B0]/20 bg-[#0B1222]/75 px-3.5 py-1.5 text-[11px] text-[#95B2B0] backdrop-blur-md sm:flex">
          {(["flight", "train", "road_trip", "boat"] as const).map((mode) => (
            <span key={mode} className="inline-flex items-center gap-1.5">
              <span
                className="h-0.5 w-3.5 rounded-full"
                style={{ backgroundColor: MODE_META[mode].color }}
              />
              {MODE_META[mode].shortLabel}
            </span>
          ))}
          <span className="text-[#647AA3]">· Schematic routes</span>
        </div>
      )}
    </div>
  );
}
