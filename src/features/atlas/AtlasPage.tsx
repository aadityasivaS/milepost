import { lazy, Suspense, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, MapPin, X } from "lucide-react";
import { useArchive } from "@/app/providers";
import { GlassButton, GlassCard } from "@/components/liquid-glass";
import { GlassSelect } from "@/components/liquid-glass/glass-select";
import { ModeIcon } from "@/components/common/ModeIcon";
import { formatCalendarDate, getYearFromDate } from "@/domain/calculations/dates";
import { formatCoordinates, hasCoordinates } from "@/domain/calculations/geo";
import { MODE_META, VISIT_META } from "@/domain/constants";
import type { TransportMode, VisitType } from "@/domain/types";

const MapPinPicker = lazy(() =>
  import("@/features/atlas/MapPinPicker").then((module) => ({ default: module.MapPinPicker }))
);

export function AtlasPage() {
  const {
    places,
    placeMap,
    journeys,
    placeVisits,
    availableYears,
    selectedYear,
    savePlace,
    setPlaceVisitStatus,
    showToast,
    mapSelectedPlaceId,
    setMapSelectedPlaceId,
    setMapFocusPlaceId,
  } = useArchive();

  const [yearFilter, setYearFilter] = useState<number | "all">(selectedYear);
  const [modeFilter, setModeFilter] = useState<TransportMode | "all">("all");
  const [onlyVisited, setOnlyVisited] = useState(false);
  const [pinEditingPlaceId, setPinEditingPlaceId] = useState<string | null>(null);

  const visitByPlace = useMemo(() => {
    const map = new Map<string, VisitType>();
    for (const v of placeVisits) map.set(v.placeId, v.visitType);
    return map;
  }, [placeVisits]);

  const filteredJourneys = useMemo(
    () =>
      journeys.filter((j) => {
        if (yearFilter !== "all" && getYearFromDate(j.date) !== yearFilter) return false;
        if (modeFilter !== "all" && j.mode !== modeFilter) return false;
        return true;
      }),
    [journeys, modeFilter, yearFilter]
  );

  const filteredPlaces = useMemo(() => {
    if (!onlyVisited) return places;
    return places.filter((p) => {
      const status = visitByPlace.get(p.id);
      return status === "visited" || status === "overnight";
    });
  }, [onlyVisited, places, visitByPlace]);

  const selectedPlace = mapSelectedPlaceId ? placeMap.get(mapSelectedPlaceId) : null;
  const selectedPlaceJourneys = useMemo(() => {
    if (!mapSelectedPlaceId) return [];
    return filteredJourneys.filter(
      (j) =>
        j.originPlaceId === mapSelectedPlaceId ||
        j.destinationPlaceId === mapSelectedPlaceId
    );
  }, [filteredJourneys, mapSelectedPlaceId]);

  const pinEditingPlace = pinEditingPlaceId ? placeMap.get(pinEditingPlaceId) : null;

  return (
    <div className="flex min-h-[calc(100dvh-10rem)] flex-col justify-between gap-4 lg:min-h-[calc(100dvh-9rem)] lg:flex-row lg:items-start">
      {/* Floating Filter Strip (top-left, map remains open underneath) */}
      <GlassCard
        live
        blur={8}
        tint={0.28}
        className="pointer-events-auto flex flex-wrap items-center gap-2.5 rounded-[22px] border border-[#95B2B0]/25 p-3"
      >
        <GlassSelect
          label={<span className="sr-only">Filter year</span>}
          value={String(yearFilter)}
          onValueChange={(v) => setYearFilter(v === "all" || !v ? "all" : Number(v))}
          options={[
            { value: "all", label: "All years" },
            ...availableYears.map((yr) => ({ value: String(yr), label: String(yr) })),
          ]}
          className="!w-28 !gap-0"
        />

        <GlassSelect
          label={<span className="sr-only">Filter transport mode</span>}
          value={modeFilter}
          onValueChange={(v) => setModeFilter((v as TransportMode | "all") ?? "all")}
          options={[
            { value: "all", label: "All modes" },
            { value: "flight", label: "Flights" },
            { value: "train", label: "Trains" },
            { value: "road_trip", label: "Road trips" },
            { value: "boat", label: "Boats & ferries" },
          ]}
          className="!w-36 !gap-0"
        />

        <GlassButton
          size="lg"
          material={onlyVisited ? "tinted" : "clear"}
          className={onlyVisited ? "bg-[#334195] text-[#F0F4F8]" : "text-[#F0F4F8]"}
          onClick={() => setOnlyVisited((v) => !v)}
        >
          Visited only
        </GlassButton>
      </GlassCard>

      {/* Floating Destination Inspector GlassCard (right side) */}
      <aside
        className="pointer-events-auto flex max-h-[62vh] w-full flex-col overflow-hidden rounded-[26px] border border-[#95B2B0]/25 bg-[#0B1222]/55 lg:max-h-[calc(100dvh-10rem)] lg:w-[350px]"
      >
        {selectedPlace ? (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex items-start justify-between border-b border-[#95B2B0]/20 p-5">
              <div>
                <h2 className="font-editorial text-2xl font-normal text-[#F0F4F8]">
                  {selectedPlace.name}
                </h2>
                <p className="mt-0.5 text-xs text-[#95B2B0]">
                  {[selectedPlace.city, selectedPlace.country].filter(Boolean).join(", ") ||
                    "Location details not set"}
                </p>
                <p className="mt-1.5 font-mono text-[11px] text-[#647AA3]">
                  {formatCoordinates(selectedPlace.latitude, selectedPlace.longitude)}
                </p>
              </div>
              <GlassButton
                size="sm"
                material="clear"
                className="w-8 !px-0 text-[#F0F4F8]"
                icon={<X />}
                aria-label="Clear selection"
                onClick={() => {
                  setMapSelectedPlaceId(null);
                  setMapFocusPlaceId(null);
                }}
              />
            </div>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
              <GlassSelect
                label={
                  <span className="text-[11px] font-medium uppercase tracking-wider text-[#95B2B0]">
                    Visit status
                  </span>
                }
                value={visitByPlace.get(selectedPlace.id) ?? "transit"}
                onValueChange={async (v) => {
                  if (!v) return;
                  await setPlaceVisitStatus(selectedPlace.id, v as VisitType);
                  showToast(
                    `Marked ${selectedPlace.name} as ${VISIT_META[v as VisitType].label}.`,
                    "success"
                  );
                }}
                options={[
                  { value: "visited", label: "Visited" },
                  { value: "overnight", label: "Overnight stay" },
                  { value: "transit", label: "Passed through" },
                  { value: "wishlist", label: "Wishlist" },
                ]}
                className="!w-full"
              />

              <GlassButton
                size="md"
                material="tinted"
                className="w-full bg-[#334195] text-[#F0F4F8]"
                icon={<MapPin />}
                onClick={() => setPinEditingPlaceId(selectedPlace.id)}
              >
                {hasCoordinates(selectedPlace) ? "Update map pin" : "Pin on map"}
              </GlassButton>

              <div>
                <span className="mb-2 block text-[11px] font-medium uppercase tracking-wider text-[#95B2B0]">
                  Journeys ({selectedPlaceJourneys.length})
                </span>
                <div className="space-y-2">
                  {selectedPlaceJourneys.map((j) => {
                    const o = placeMap.get(j.originPlaceId);
                    const d = placeMap.get(j.destinationPlaceId);
                    return (
                      <Link key={j.id} to={`/journal/${j.id}`} className="block rounded-xl">
                        <GlassCard
                          live
                          material="clear"
                          blur={8}
                          tint={0.26}
                          className="rounded-xl border border-[#95B2B0]/30 p-3 transition-colors hover:border-[#C6EBBE]/60"
                        >
                          <div className="flex items-center justify-between text-[11px] text-[#95B2B0]">
                            <span className="inline-flex items-center gap-1 font-medium text-[#F0F4F8]">
                              <span style={{ color: MODE_META[j.mode].color }}>
                                <ModeIcon mode={j.mode} className="size-3" />
                              </span>
                              {MODE_META[j.mode].label}
                            </span>
                            <span className="font-mono">
                              {formatCalendarDate(j.date, "short")}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center gap-1 text-xs font-medium text-[#F0F4F8]">
                            <span className="truncate">{o?.name ?? "?"}</span>
                            <ArrowRight className="size-3 shrink-0 text-[#647AA3]" />
                            <span className="truncate">{d?.name ?? "?"}</span>
                          </div>
                        </GlassCard>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col p-5">
            <h2 className="font-editorial text-2xl font-normal text-[#F0F4F8]">
              Atlas destinations
            </h2>
            <p className="mt-1 text-xs text-[#95B2B0]">
              Click any pin on the map or choose a destination below to inspect routes.
            </p>
            <div className="mt-4 min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
              {filteredPlaces.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#95B2B0]">
                  No places match the current filter.
                </p>
              ) : (
                filteredPlaces.map((p) => {
                  const status = visitByPlace.get(p.id);
                  return (
                    <GlassButton
                      key={p.id}
                      size="sm"
                      material="clear"
                      className="w-full justify-between text-[#F0F4F8]"
                      onClick={() => {
                        setMapSelectedPlaceId(p.id);
                        setMapFocusPlaceId(p.id);
                      }}
                    >
                      <span className="min-w-0 truncate">{p.name}</span>
                      <span className="ml-2 shrink-0 text-[10px] text-[#95B2B0]">
                        {hasCoordinates(p)
                          ? status
                            ? VISIT_META[status].label
                            : "Pinned"
                          : "No pin"}
                      </span>
                    </GlassButton>
                  );
                })
              )}
            </div>
          </div>
        )}
      </aside>

      {pinEditingPlace && (
        <Suspense fallback={null}>
          <MapPinPicker
            latitude={pinEditingPlace.latitude}
            longitude={pinEditingPlace.longitude}
            label={`Set coordinates for ${pinEditingPlace.name}`}
            onPick={async (lat, lon) => {
              await savePlace({
                ...pinEditingPlace,
                latitude: lat,
                longitude: lon,
                updatedAt: new Date().toISOString(),
              });
              showToast(`Coordinates saved for ${pinEditingPlace.name}.`, "success");
            }}
            onClose={() => setPinEditingPlaceId(null)}
          />
        </Suspense>
      )}
    </div>
  );
}
