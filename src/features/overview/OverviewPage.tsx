import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { Compass, Plus, Sparkles } from "lucide-react";
import { useArchive } from "@/app/providers";
import { GlassButton, GlassCard } from "@/components/liquid-glass";
import { AnimatedNumber } from "@/components/common/AnimatedNumber";
import { JourneyGlassCard } from "@/components/common/JourneyGlassCard";
import { ModeIcon } from "@/components/common/ModeIcon";
import { getYearFromDate } from "@/domain/calculations/dates";
import { formatDurationMinutes } from "@/domain/calculations/geo";
import { MODE_META } from "@/domain/constants";

export function OverviewPage() {
  const navigate = useNavigate();
  const {
    ready,
    journeys,
    placeMap,
    selectedYear,
    geekMode,
    annualSummary,
    openAddJourney,
    loadDemoArchive,
    mapSelectedJourneyId,
    setMapSelectedJourneyId,
    setMapFocusPlaceId,
  } = useArchive();

  const yearJourneys = journeys.filter((j) => getYearFromDate(j.date) === selectedYear);
  const recentJourneys = yearJourneys.slice(0, 3);
  const hasAnyData = journeys.length > 0;

  if (!ready) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <GlassCard live blur={8} tint={0.28} className="pointer-events-auto px-6 py-4">
          <p className="font-editorial text-lg italic text-[#95B2B0]">Opening your yearbook…</p>
        </GlassCard>
      </div>
    );
  }

  if (!hasAnyData) {
    return (
      <div className="flex min-h-[72vh] items-center justify-center">
        <GlassCard
          live
          blur={8}
          tint={0.28}
          className="pointer-events-auto max-w-xl rounded-[28px] border border-[#95B2B0]/25 p-8 text-center sm:p-10"
        >
          <div className="mx-auto mb-5 flex size-12 items-center justify-center rounded-2xl bg-[#020887] text-[#C6EBBE]">
            <Compass className="size-6" strokeWidth={1.6} />
          </div>
          <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#95B2B0]">
            {selectedYear} Travel Yearbook
          </p>
          <h1 className="font-editorial text-4xl font-normal tracking-tight text-[#F0F4F8] sm:text-5xl">
            Every journey deserves a milepost.
          </h1>
          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-[#95B2B0]">
            Record your flights, trains, road trips and ferries in seconds. The map behind you comes alive as your archive grows.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <GlassButton
              size="lg"
              material="tinted"
              className="bg-[#020887] text-[#F0F4F8]"
              icon={<Plus />}
              onClick={() => openAddJourney(null)}
            >
              Log your first journey
            </GlassButton>
            <GlassButton
              size="lg"
              material="clear"
              className="text-[#C6EBBE]"
              icon={<Sparkles />}
              onClick={() => void loadDemoArchive()}
            >
              Load example archive
            </GlassButton>
          </div>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100dvh-10rem)] flex-col justify-between gap-6 lg:min-h-[calc(100dvh-9rem)] lg:flex-row lg:items-end">
      {/* Left Floating Summary GlassCard — leaves center/top of map open */}
      <GlassCard
        live
        blur={8}
        tint={0.28}
        className="pointer-events-auto w-full rounded-[26px] border border-[#95B2B0]/25 p-6 lg:max-w-[430px]"
      >
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#95B2B0]">
          Annual travel chronicle
        </p>
        <h1 className="mt-1.5 font-editorial text-4xl font-normal tracking-tight text-[#F0F4F8]">
          Your <span className="italic text-[#C6EBBE]">{selectedYear}</span>, in motion.
        </h1>

        {/* 2x2 Compact Metrics */}
        <div className="mt-5 grid grid-cols-2 gap-3 border-y border-[#95B2B0]/20 py-4">
          <div>
            <span className="text-[10px] font-medium uppercase tracking-wider text-[#647AA3]">
              Completed
            </span>
            <div className="mt-0.5 font-editorial text-3xl text-[#F0F4F8]">
              <AnimatedNumber value={annualSummary.completedCount} />
            </div>
            <span className="text-[10px] text-[#95B2B0]">
              {annualSummary.plannedCount > 0 ? `${annualSummary.plannedCount} upcoming` : "Journeys"}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-medium uppercase tracking-wider text-[#647AA3]">
              Distance
            </span>
            <div className="mt-0.5 font-editorial text-3xl text-[#C6EBBE]">
              <AnimatedNumber value={annualSummary.distance.totalKm} suffix=" km" />
            </div>
            <span className="text-[10px] text-[#95B2B0]">
              {annualSummary.distance.coverage.knownCount}/{annualSummary.distance.coverage.totalCompleted} recorded
            </span>
          </div>
          <div>
            <span className="text-[10px] font-medium uppercase tracking-wider text-[#647AA3]">
              Time
            </span>
            <div className="mt-0.5 font-editorial text-2xl text-[#F0F4F8]">
              {annualSummary.duration.coverage.knownCount > 0
                ? formatDurationMinutes(annualSummary.duration.totalMinutes)
                : "—"}
            </div>
          </div>
          <div>
            <span className="text-[10px] font-medium uppercase tracking-wider text-[#647AA3]">
              Destinations
            </span>
            <div className="mt-0.5 font-editorial text-2xl text-[#F0F4F8]">
              <AnimatedNumber value={annualSummary.visitedPlacesCount} />
            </div>
          </div>
        </div>

        {/* Mode distribution */}
        {annualSummary.completedCount > 0 && (
          <div className="mt-4 space-y-2">
            {annualSummary.modeDistribution
              .filter((item) => item.count > 0)
              .map((item) => {
                const meta = MODE_META[item.mode];
                return (
                  <div key={item.mode} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="inline-flex items-center gap-1.5 text-[#F0F4F8]">
                        <span style={{ color: meta.color }}>
                          <ModeIcon mode={item.mode} className="size-3.5" />
                        </span>
                        {meta.plural}
                      </span>
                      <span className="font-mono text-[#95B2B0]">
                        {item.count} · {item.percentage}%
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-[#95B2B0]/15">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${item.percentage}%` }}
                        transition={{ duration: 0.55 }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: meta.color }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <GlassButton
            size="sm"
            material="tinted"
            className="bg-[#334195] text-[#F0F4F8]"
            icon={<Sparkles />}
            onClick={() => navigate("/wrapped")}
          >
            Open Wrapped
          </GlassButton>
          <GlassButton
            size="sm"
            material="clear"
            className="text-[#95B2B0]"
            onClick={() => navigate("/journal")}
          >
            Full journal
          </GlassButton>
        </div>
      </GlassCard>

      {/* Right Floating Recent Journey GlassCards */}
      <div className="flex w-full flex-col gap-3 lg:max-w-[380px]">
        {recentJourneys.map((j) => (
          <JourneyGlassCard
            key={j.id}
            journey={j}
            originName={placeMap.get(j.originPlaceId)?.name ?? "Unknown"}
            destinationName={placeMap.get(j.destinationPlaceId)?.name ?? "Unknown"}
            geekMode={geekMode}
            live
            compact
            selected={mapSelectedJourneyId === j.id}
            onSelect={() => {
              setMapSelectedJourneyId(j.id);
              setMapFocusPlaceId(j.destinationPlaceId);
            }}
          />
        ))}
      </div>
    </div>
  );
}
