import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import { MapPin, X } from "lucide-react";
import { GlassButton } from "@/components/liquid-glass";
import {
  GlassDialog,
  GlassDialogContent,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog";
import { DEFAULT_MAP_STYLE_URL } from "@/domain/constants";
import { formatCoordinates } from "@/domain/calculations/geo";

export function MapPinPicker({
  latitude,
  longitude,
  onPick,
  onClose,
  label = "Click the map to place a pin",
}: {
  latitude?: number;
  longitude?: number;
  onPick: (lat: number, lon: number) => void;
  onClose: () => void;
  label?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(
    latitude !== undefined && longitude !== undefined ? { lat: latitude, lon: longitude } : null
  );
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;
    try {
      const map = new maplibregl.Map({
        container: containerRef.current,
        style: DEFAULT_MAP_STYLE_URL,
        center: coords ? [coords.lon, coords.lat] : [75, 22],
        zoom: coords ? 6 : 2.5,
        attributionControl: { compact: true },
      });

      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

      const placeMarker = (lat: number, lon: number) => {
        if (markerRef.current) {
          markerRef.current.setLngLat([lon, lat]);
        } else {
          markerRef.current = new maplibregl.Marker({ color: "#D97856" })
            .setLngLat([lon, lat])
            .addTo(map);
        }
      };

      if (coords) placeMarker(coords.lat, coords.lon);

      map.on("click", (e) => {
        const lat = Math.round(e.lngLat.lat * 10000) / 10000;
        const lon = Math.round(e.lngLat.lng * 10000) / 10000;
        setCoords({ lat, lon });
        placeMarker(lat, lon);
      });

      map.on("error", () => {
        if (!map.isStyleLoaded()) setError(true);
      });

      return () => {
        markerRef.current?.remove();
        markerRef.current = null;
        map.remove();
      };
    } catch {
      setError(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <GlassDialog open onOpenChange={(open) => !open && onClose()}>
      <GlassDialogContent className="pointer-events-auto flex max-h-[calc(100dvh-2rem)] max-w-2xl flex-col !w-[min(42rem,calc(100vw-2rem))] !overflow-hidden !p-0">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-black/10 px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <MapPin className="size-4 text-[#D97856]" />
            <GlassDialogTitle className="min-w-0 text-sm font-medium text-[#19242D] sm:text-base">
              {label}
            </GlassDialogTitle>
          </div>
          <GlassButton
            size="sm"
            material="tinted"
            className="w-8 !px-0 bg-[#EDE8DC] text-[#19242D]"
            icon={<X />}
            aria-label="Close map picker"
            onClick={onClose}
          />
        </div>

        <div className="relative h-[min(340px,45dvh)] min-h-24 shrink bg-[#1D2B36]">
          <div ref={containerRef} className="h-full w-full cursor-crosshair" />
          {error && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#1D2B36] p-6 text-center text-sm text-[#F5F2EA]/80">
              Map tiles are unavailable right now. You can still enter coordinates manually or leave them blank.
            </div>
          )}
        </div>

        <div className="flex shrink-0 flex-col gap-3 border-t border-black/10 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="font-mono text-xs text-[#77828A]">
            {coords ? formatCoordinates(coords.lat, coords.lon) : "No pin selected yet"}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <GlassButton
              size="md"
              material="tinted"
              className="bg-[#EDE8DC] text-[#19242D]"
              onClick={onClose}
            >
              Cancel
            </GlassButton>
            <GlassButton
              size="md"
              material="tinted"
              className="bg-[#19242D] text-[#F5F2EA]"
              disabled={!coords}
              onClick={() => {
                if (coords) {
                  onPick(coords.lat, coords.lon);
                  onClose();
                }
              }}
            >
              Use coordinates
            </GlassButton>
          </div>
        </div>
      </GlassDialogContent>
    </GlassDialog>
  );
}
