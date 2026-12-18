import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { useArchive } from "@/app/providers";
import { GlassButton, GlassCard } from "@/components/liquid-glass";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import { GlassSelect } from "@/components/liquid-glass/glass-select";
import { JourneyGlassCard } from "@/components/common/JourneyGlassCard";
import {
  getMonthFromDate,
  getMonthName,
  getYearFromDate,
} from "@/domain/calculations/dates";
import type { TransportMode } from "@/domain/types";

export function JournalPage() {
  const {
    journeys,
    placeMap,
    availableYears,
    selectedYear,
    geekMode,
    openAddJourney,
    deleteJourney,
    mapSelectedJourneyId,
    setMapSelectedJourneyId,
    setMapFocusPlaceId,
  } = useArchive();

  const [yearFilter, setYearFilter] = useState<number | "all">(selectedYear);
  const [monthFilter, setMonthFilter] = useState<number | "all">("all");
  const [modeFilter, setModeFilter] = useState<TransportMode | "all">("all");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = journeys.filter((j) => {
      if (yearFilter !== "all" && getYearFromDate(j.date) !== yearFilter) return false;
      if (monthFilter !== "all" && getMonthFromDate(j.date) !== monthFilter) return false;
      if (modeFilter !== "all" && j.mode !== modeFilter) return false;
      if (q) {
        const origin = placeMap.get(j.originPlaceId)?.name.toLowerCase() ?? "";
        const dest = placeMap.get(j.destinationPlaceId)?.name.toLowerCase() ?? "";
        const notes = j.notes?.toLowerCase() ?? "";
        if (!origin.includes(q) && !dest.includes(q) && !notes.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) =>
      sortOrder === "newest" ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)
    );
  }, [journeys, modeFilter, monthFilter, placeMap, query, sortOrder, yearFilter]);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Floating Header & Filter GlassCard */}
      <GlassCard
        live
        blur={8}
        tint={0.28}
        className="pointer-events-auto rounded-[24px] border border-[#95B2B0]/25 p-5"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#95B2B0]">
              Chronological logbook
            </p>
            <h1 className="font-editorial text-3xl font-normal tracking-tight text-[#F0F4F8]">
              Journal
            </h1>
          </div>
          <GlassButton
            size="md"
            material="tinted"
            className="bg-[#020887] text-[#F0F4F8]"
            icon={<Plus />}
            onClick={() => openAddJourney(null)}
          >
            Log journey
          </GlassButton>
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[1.6fr_repeat(4,1fr)]">
          <GlassInput
            size="lg"
            material="clear"
            className="w-full text-[#F0F4F8]"
            start={<Search className="text-[#95B2B0]" />}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search origin, destination, notes…"
            clearable
          />

          <GlassSelect
            label={<span className="sr-only">Filter year</span>}
            value={String(yearFilter)}
            onValueChange={(v) => setYearFilter(v === "all" || !v ? "all" : Number(v))}
            options={[
              { value: "all", label: "All years" },
              ...availableYears.map((yr) => ({ value: String(yr), label: String(yr) })),
            ]}
            className="!w-full !gap-0"
          />

          <GlassSelect
            label={<span className="sr-only">Filter month</span>}
            value={String(monthFilter)}
            onValueChange={(v) => setMonthFilter(v === "all" || !v ? "all" : Number(v))}
            options={[
              { value: "all", label: "All months" },
              ...Array.from({ length: 12 }, (_, i) => i + 1).map((m) => ({
                value: String(m),
                label: getMonthName(m),
              })),
            ]}
            className="!w-full !gap-0"
          />

          <GlassSelect
            label={<span className="sr-only">Filter mode</span>}
            value={modeFilter}
            onValueChange={(v) => setModeFilter((v as TransportMode | "all") ?? "all")}
            options={[
              { value: "all", label: "All modes" },
              { value: "flight", label: "Flights" },
              { value: "train", label: "Trains" },
              { value: "road_trip", label: "Road trips" },
              { value: "boat", label: "Boats & ferries" },
            ]}
            className="!w-full !gap-0"
          />

          <GlassSelect
            label={<span className="sr-only">Sort order</span>}
            value={sortOrder}
            onValueChange={(v) => setSortOrder((v as "newest" | "oldest") ?? "newest")}
            options={[
              { value: "newest", label: "Newest first" },
              { value: "oldest", label: "Oldest first" },
            ]}
            className="!w-full !gap-0"
          />
        </div>
      </GlassCard>

      {/* Journey GlassCard List */}
      {filtered.length === 0 ? (
        <GlassCard
          live
          blur={8}
          tint={0.28}
          className="pointer-events-auto rounded-[24px] border border-[#95B2B0]/25 py-12 text-center"
        >
          <p className="font-editorial text-2xl text-[#F0F4F8]">No matching journeys</p>
          <p className="mt-1 text-xs text-[#95B2B0]">
            Adjust your filters or add a new journey to your travel diary.
          </p>
        </GlassCard>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((j) => (
            <JourneyGlassCard
              key={j.id}
              journey={j}
              originName={placeMap.get(j.originPlaceId)?.name ?? "Unknown"}
              destinationName={placeMap.get(j.destinationPlaceId)?.name ?? "Unknown"}
              geekMode={geekMode}
              selected={mapSelectedJourneyId === j.id}
              onSelect={() => {
                setMapSelectedJourneyId(j.id);
                setMapFocusPlaceId(j.destinationPlaceId);
              }}
              onEdit={() => openAddJourney(j)}
              onDelete={() => {
                if (window.confirm("Delete this journey from your archive?")) {
                  void deleteJourney(j.id);
                }
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
