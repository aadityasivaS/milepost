import { lazy, Suspense, useMemo, useState } from "react";
import { MapPin, Trash2 } from "lucide-react";
import { useArchive } from "@/app/providers";
import { GlassButton, GlassCard, GlassTabs } from "@/components/liquid-glass";
import {
  GlassDialog,
  GlassDialogContent,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import { GlassSelect } from "@/components/liquid-glass/glass-select";
import { formatCalendarDate } from "@/domain/calculations/dates";
import { formatCoordinates, hasCoordinates } from "@/domain/calculations/geo";
import { VISIT_META } from "@/domain/constants";
import type { Place, VisitType } from "@/domain/types";

const MapPinPicker = lazy(() =>
  import("@/features/atlas/MapPinPicker").then((module) => ({ default: module.MapPinPicker }))
);

const VISIT_TABS: { key: VisitType | "all"; label: string }[] = [
  { key: "all", label: "All places" },
  { key: "visited", label: "Visited" },
  { key: "overnight", label: "Overnight" },
  { key: "transit", label: "Passed through" },
  { key: "wishlist", label: "Wishlist" },
];

export function PlacesPage() {
  const {
    places,
    journeys,
    placeVisits,
    savePlace,
    deletePlace,
    setPlaceVisitStatus,
    showToast,
    setMapSelectedPlaceId,
    setMapFocusPlaceId,
  } = useArchive();

  const [tab, setTab] = useState<VisitType | "all">("all");
  const [pinTarget, setPinTarget] = useState<Place | null>(null);
  const [editingPlace, setEditingPlace] = useState<Place | null>(null);

  const visitMap = useMemo(() => {
    const m = new Map<string, { visitType: VisitType; date: string; notes?: string }>();
    for (const v of placeVisits) m.set(v.placeId, v);
    return m;
  }, [placeVisits]);

  const journeyCountMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const j of journeys) {
      if (j.status === "cancelled" || j.status === "not_taken") continue;
      m.set(j.originPlaceId, (m.get(j.originPlaceId) ?? 0) + 1);
      if (j.destinationPlaceId !== j.originPlaceId) {
        m.set(j.destinationPlaceId, (m.get(j.destinationPlaceId) ?? 0) + 1);
      }
    }
    return m;
  }, [journeys]);

  const filteredPlaces = useMemo(() => {
    if (tab === "all") return places;
    return places.filter((p) => (visitMap.get(p.id)?.visitType ?? "transit") === tab);
  }, [places, tab, visitMap]);

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Floating Header GlassCard */}
      <GlassCard
        live
        blur={8}
        tint={0.28}
        className="pointer-events-auto rounded-[24px] border border-[#95B2B0]/25 p-5"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#95B2B0]">
              Personal travel passport
            </p>
            <h1 className="font-editorial text-3xl font-normal tracking-tight text-[#F0F4F8]">
              Places
            </h1>
            <p className="mt-1 text-xs text-[#95B2B0]">
              Airports and stations you pass through aren&apos;t automatically counted as visited — set each destination&apos;s status explicitly.
            </p>
          </div>
          <div className="overflow-x-auto pb-1 sm:pb-0">
            <GlassTabs
              aria-label="Place category"
              value={tab}
              onValueChange={(v) => setTab(v)}
              size="sm"
              highlightClassName="bg-[#334195] text-[#F0F4F8]"
              options={VISIT_TABS.map((t) => ({ value: t.key, label: t.label }))}
            />
          </div>
        </div>
      </GlassCard>

      {filteredPlaces.length === 0 ? (
        <GlassCard
          live
          blur={8}
          tint={0.28}
          className="pointer-events-auto rounded-[24px] border border-[#95B2B0]/25 py-14 text-center"
        >
          <p className="font-editorial text-2xl text-[#F0F4F8]">No places in this category</p>
          <p className="mt-1 text-xs text-[#95B2B0]">
            Places are created automatically when you log a journey, or update their status here.
          </p>
        </GlassCard>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPlaces.map((place) => {
            const visit = visitMap.get(place.id);
            const visitType = visit?.visitType ?? "transit";
            const meta = VISIT_META[visitType];
            const totalJourneys = journeyCountMap.get(place.id) ?? 0;

            return (
              <GlassCard
                live
                key={place.id}
                blur={8}
                tint={0.28}
                onClick={() => {
                  if (hasCoordinates(place)) {
                    setMapSelectedPlaceId(place.id);
                    setMapFocusPlaceId(place.id);
                  }
                }}
                className="pointer-events-auto flex cursor-pointer flex-col justify-between rounded-[24px] border border-[#95B2B0]/25 p-5 text-[#F0F4F8] transition-all hover:border-[#C6EBBE]/45"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                    <div onClick={(e) => e.stopPropagation()}>
                      <GlassButton
                        size="sm"
                        material="tinted"
                        className="w-8 !px-0 bg-[#E07A7A]/20 text-[#F2B3B3]"
                        icon={<Trash2 />}
                        aria-label={`Delete ${place.name}`}
                        onClick={async () => {
                          const res = await deletePlace(place.id);
                          if (!res.deleted && res.reason) {
                            showToast(res.reason, "error");
                          }
                        }}
                      />
                    </div>
                  </div>

                  <h3 className="mt-3 font-editorial text-2xl font-normal text-[#F0F4F8]">
                    {place.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#95B2B0]">
                    {[place.city, place.country].filter(Boolean).join(", ") || "Add city / country"}
                  </p>

                  <div className="mt-3 space-y-1 font-mono text-[11px] text-[#647AA3]">
                    <div>{formatCoordinates(place.latitude, place.longitude)}</div>
                    <div className="text-[#95B2B0]">
                      {totalJourneys} {totalJourneys === 1 ? "journey" : "journeys"}
                      {visit?.date ? ` · First stamp ${formatCalendarDate(visit.date, "short")}` : ""}
                    </div>
                  </div>
                </div>

                <div
                  className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#95B2B0]/20 pt-3.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <GlassSelect
                    label={<span className="sr-only">Visit status for {place.name}</span>}
                    value={visitType}
                    onValueChange={async (v) => {
                      if (!v) return;
                      await setPlaceVisitStatus(place.id, v as VisitType);
                      showToast(`Updated ${place.name}.`, "success");
                    }}
                    options={[
                      { value: "visited", label: "Visited" },
                      { value: "overnight", label: "Overnight stay" },
                      { value: "transit", label: "Passed through" },
                      { value: "wishlist", label: "Wishlist" },
                    ]}
                    className="!w-full !gap-0"
                  />

                  <div className="flex w-full items-center gap-2">
                    <GlassButton
                      size="sm"
                      material="clear"
                      className="flex-1 text-[#F0F4F8]"
                      icon={<MapPin />}
                      aria-label={`Pin coordinates for ${place.name}`}
                      onClick={() => setPinTarget(place)}
                    >
                      {hasCoordinates(place) ? "Pin" : "Add pin"}
                    </GlassButton>

                    <GlassButton
                      size="sm"
                      material="clear"
                      className="text-[#95B2B0]"
                      onClick={() => setEditingPlace(place)}
                    >
                      Details
                    </GlassButton>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {pinTarget && (
        <Suspense fallback={null}>
          <MapPinPicker
            latitude={pinTarget.latitude}
            longitude={pinTarget.longitude}
            label={`Pin coordinates for ${pinTarget.name}`}
            onPick={async (lat, lon) => {
              await savePlace({
                ...pinTarget,
                latitude: lat,
                longitude: lon,
                updatedAt: new Date().toISOString(),
              });
              showToast(`Pinned ${pinTarget.name}.`, "success");
            }}
            onClose={() => setPinTarget(null)}
          />
        </Suspense>
      )}

      {editingPlace && (
        <PlaceEditModal
          place={editingPlace}
          onSave={async (updated) => {
            await savePlace(updated);
            showToast("Place details saved.", "success");
            setEditingPlace(null);
          }}
          onClose={() => setEditingPlace(null)}
        />
      )}
    </div>
  );
}

function PlaceEditModal({
  place,
  onSave,
  onClose,
}: {
  place: Place;
  onSave: (place: Place) => Promise<void>;
  onClose: () => void;
}) {
  const [name, setName] = useState(place.name);
  const [city, setCity] = useState(place.city ?? "");
  const [region, setRegion] = useState(place.region ?? "");
  const [country, setCountry] = useState(place.country ?? "");
  const [lat, setLat] = useState(place.latitude !== undefined ? String(place.latitude) : "");
  const [lon, setLon] = useState(place.longitude !== undefined ? String(place.longitude) : "");

  return (
    <GlassDialog open onOpenChange={(open) => !open && onClose()}>
      <GlassDialogContent className="pointer-events-auto flex max-h-[calc(100dvh-2rem)] max-w-md flex-col !overflow-hidden text-[#F0F4F8]">
        <GlassDialogTitle className="shrink-0 font-editorial text-2xl text-[#F0F4F8]">
          Edit place
        </GlassDialogTitle>
        <div className="mt-4 min-h-0 flex-1 overflow-y-auto">
          <div className="space-y-3">
            <Field label="Name" value={name} onChange={setName} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="City" value={city} onChange={setCity} />
              <Field label="Region / State" value={region} onChange={setRegion} />
            </div>
            <Field label="Country" value={country} onChange={setCountry} />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Latitude" value={lat} onChange={setLat} placeholder="e.g. 19.0896" />
              <Field label="Longitude" value={lon} onChange={setLon} placeholder="e.g. 72.8656" />
            </div>
          </div>
        </div>
        <div className="mt-6 flex shrink-0 flex-wrap justify-end gap-2">
          <GlassButton
            size="md"
            material="clear"
            className="text-[#95B2B0]"
            onClick={onClose}
          >
            Cancel
          </GlassButton>
          <GlassButton
            size="md"
            material="tinted"
            className="bg-[#020887] text-[#F0F4F8]"
            onClick={() => {
              const parsedLat = lat.trim() === "" ? undefined : Number(lat);
              const parsedLon = lon.trim() === "" ? undefined : Number(lon);
              void onSave({
                ...place,
                name: name.trim() || place.name,
                city: city.trim() || undefined,
                region: region.trim() || undefined,
                country: country.trim() || undefined,
                latitude:
                  parsedLat !== undefined && Number.isFinite(parsedLat) ? parsedLat : undefined,
                longitude:
                  parsedLon !== undefined && Number.isFinite(parsedLon) ? parsedLon : undefined,
                updatedAt: new Date().toISOString(),
              });
            }}
          >
            Save place
          </GlassButton>
        </div>
      </GlassDialogContent>
    </GlassDialog>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-[#95B2B0]">
        {label}
      </label>
      <GlassInput
        size="sm"
        material="clear"
        className="w-full text-[#F0F4F8]"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}
