import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toPng } from "html-to-image";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Globe,
  Sparkles,
} from "lucide-react";
import { useArchive } from "@/app/providers";
import {
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassCard,
} from "@/components/liquid-glass";
import { GlassSelect } from "@/components/liquid-glass/glass-select";
import { ModeIcon } from "@/components/common/ModeIcon";
import { getYearFromDate } from "@/domain/calculations/dates";
import { formatDistanceKm, formatDurationMinutes } from "@/domain/calculations/geo";
import { MODE_META } from "@/domain/constants";

const TravelMap = lazy(() =>
  import("@/features/atlas/TravelMap").then((module) => ({ default: module.TravelMap }))
);

type StorySlide = {
  id: string;
  content: React.ReactNode;
};

export function WrappedPage() {
  const {
    journeys,
    places,
    placeMap,
    placeVisits,
    availableYears,
    selectedYear,
    setSelectedYear,
    annualSummary,
    geekMode,
    showToast,
  } = useArchive();

  const [index, setIndex] = useState(0);
  const [exporting, setExporting] = useState(false);
  const cardRef = useRef<HTMLDivElement | null>(null);

  const yearJourneys = useMemo(
    () =>
      journeys.filter(
        (j) => getYearFromDate(j.date) === selectedYear && j.status === "completed"
      ),
    [journeys, selectedYear]
  );

  const slides = useMemo<StorySlide[]>(() => {
    const list: StorySlide[] = [];

    list.push({
      id: "intro",
      content: (
        <div className="flex h-full flex-col justify-between">
          <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.22em] text-[#C6EBBE]">
            <span>MILEPOST WRAPPED</span>
            <span>{selectedYear}</span>
          </div>
          <div className="my-auto">
            <h2 className="font-editorial text-5xl leading-[1.05] font-normal tracking-tight text-[#F0F4F8] sm:text-6xl">
              Your year, <br />
              <span className="italic text-[#C6EBBE]">in motion.</span>
            </h2>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-[#95B2B0]">
              A quiet recap of everywhere the calendar took you in {selectedYear}. Built strictly from the journeys you logged.
            </p>
          </div>
          <div className="font-mono text-[11px] text-[#647AA3]">
            {annualSummary.completedCount} completed{" "}
            {annualSummary.completedCount === 1 ? "journey" : "journeys"}
          </div>
        </div>
      ),
    });

    if (annualSummary.completedCount === 0) return list;

    list.push({
      id: "journeys",
      content: (
        <div className="flex h-full flex-col justify-between">
          <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#95B2B0]">
            Chapter 01 · Momentum
          </div>
          <div className="my-auto">
            <p className="text-sm text-[#95B2B0]">This year you completed</p>
            <div className="mt-2 font-editorial text-7xl font-normal tracking-tight text-[#F0F4F8] sm:text-8xl tabular-nums">
              {annualSummary.completedCount}
            </div>
            <p className="mt-2 font-editorial text-3xl italic text-[#C6EBBE]">
              {annualSummary.completedCount === 1 ? "journey." : "journeys."}
            </p>
            {annualSummary.busiestMonth && (
              <p className="mt-6 max-w-sm text-sm text-[#95B2B0]">
                <strong className="text-[#F0F4F8]">{annualSummary.busiestMonth.name}</strong> was your busiest month with{" "}
                {annualSummary.busiestMonth.count} departures.
              </p>
            )}
          </div>
          <div className="font-mono text-[11px] text-[#647AA3]">
            Cancelled &amp; upcoming trips are excluded.
          </div>
        </div>
      ),
    });

    if (annualSummary.distance.coverage.knownCount > 0) {
      list.push({
        id: "distance",
        content: (
          <div className="flex h-full flex-col justify-between">
            <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#95B2B0]">
              Chapter 02 · Distance
            </div>
            <div className="my-auto">
              <p className="text-sm text-[#95B2B0]">Across recorded journeys, you covered</p>
              <div className="mt-2 font-editorial text-6xl font-normal tracking-tight text-[#C6EBBE] tabular-nums sm:text-7xl">
                {formatDistanceKm(annualSummary.distance.totalKm)}
              </div>
              <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#95B2B0]/25 bg-[#0B1222]/60 px-4 py-2 text-xs text-[#F0F4F8]">
                <Globe className="size-4 text-[#C6EBBE]" />
                <span>
                  {(annualSummary.comparisons.earthCircumferences * 100).toFixed(1)}% of the way around Earth
                </span>
              </div>
              {annualSummary.duration.coverage.knownCount > 0 && (
                <p className="mt-4 text-xs text-[#95B2B0]">
                  With {formatDurationMinutes(annualSummary.duration.totalMinutes)} of recorded travel time.
                </p>
              )}
            </div>
            <div className="font-mono text-[11px] text-[#647AA3]">
              Distance known for {annualSummary.distance.coverage.knownCount} of{" "}
              {annualSummary.distance.coverage.totalCompleted} journeys.
            </div>
          </div>
        ),
      });
    }

    list.push({
      id: "modes",
      content: (
        <div className="flex h-full flex-col justify-between">
          <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#95B2B0]">
            Chapter 03 · How you moved
          </div>
          <div className="my-auto space-y-5">
            {annualSummary.mostUsedMode && (
              <p className="font-editorial text-3xl leading-tight text-[#F0F4F8] sm:text-4xl">
                Your signature way to travel was by{" "}
                <span className="italic text-[#C6EBBE]">
                  {MODE_META[annualSummary.mostUsedMode].label.toLowerCase()}
                </span>
                .
              </p>
            )}
            <div className="space-y-3 pt-2">
              {annualSummary.modeDistribution
                .filter((m) => m.count > 0)
                .map((m) => (
                  <div key={m.mode} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-medium text-[#F0F4F8]">
                      <span className="inline-flex items-center gap-2">
                        <ModeIcon mode={m.mode} className="size-3.5" />
                        {MODE_META[m.mode].plural}
                      </span>
                      <span className="font-mono text-[#95B2B0]">
                        {m.count} ({m.percentage}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#95B2B0]/15">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${m.percentage}%`,
                          backgroundColor: MODE_META[m.mode].color,
                        }}
                      />
                    </div>
                  </div>
                ))}
            </div>
          </div>
          <div className="font-mono text-[11px] text-[#647AA3]">
            Four modes, one personal archive.
          </div>
        </div>
      ),
    });

    if (annualSummary.mostVisitedPlaces.length > 0) {
      const top = annualSummary.mostVisitedPlaces[0];
      list.push({
        id: "top-place",
        content: (
          <div className="flex h-full flex-col justify-between">
            <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#95B2B0]">
              Chapter 04 · Familiar ground
            </div>
            <div className="my-auto">
              <p className="text-sm text-[#95B2B0]">You arrived most often in</p>
              <h3 className="mt-2 font-editorial text-5xl font-normal tracking-tight text-[#F0F4F8] sm:text-6xl">
                {top.placeName}
              </h3>
              {top.country && (
                <p className="mt-2 font-mono text-xs uppercase tracking-[0.2em] text-[#C6EBBE]">
                  {top.country}
                </p>
              )}
              <p className="mt-5 text-sm text-[#95B2B0]">
                {top.count} completed {top.count === 1 ? "arrival" : "arrivals"} in {selectedYear}.
              </p>
            </div>
            <div className="font-mono text-[11px] text-[#647AA3]">
              {annualSummary.visitedPlacesCount} destinations marked visited in Places.
            </div>
          </div>
        ),
      });
    }

    if (annualSummary.longestJourney) {
      const l = annualSummary.longestJourney;
      list.push({
        id: "longest",
        content: (
          <div className="flex h-full flex-col justify-between">
            <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#95B2B0]">
              Chapter 05 · Longest leg
            </div>
            <div className="my-auto">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#95B2B0]/25 px-3 py-1 text-xs text-[#C6EBBE]">
                <ModeIcon mode={l.mode} className="size-3.5" />
                {MODE_META[l.mode].label}
              </span>
              <h3 className="mt-5 font-editorial text-4xl leading-tight text-[#F0F4F8] sm:text-5xl">
                {placeMap.get(l.originPlaceId)?.name ?? "Unknown"}
                <span className="mx-3 italic text-[#C6EBBE]">to</span>
                {placeMap.get(l.destinationPlaceId)?.name ?? "Unknown"}
              </h3>
              <p className="mt-4 font-mono text-xl text-[#95B2B0]">
                {formatDistanceKm(l.distanceKm ?? 0)}
                {l.distanceBasis === "great_circle_estimate" ? " (estimate)" : ""}
              </p>
            </div>
            <div className="font-mono text-[11px] text-[#647AA3]">
              Based on recorded distance values.
            </div>
          </div>
        ),
      });
    }

    const favAirline = annualSummary.geek.airlines[0];
    const favTrain = annualSummary.geek.trainOperators[0];
    if (geekMode && (favAirline || favTrain)) {
      list.push({
        id: "favourite-operator",
        content: (
          <div className="flex h-full flex-col justify-between">
            <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#C6EBBE]">
              Geek Mode · Operators
            </div>
            <div className="my-auto space-y-6">
              {favAirline && (
                <div>
                  <p className="text-xs uppercase tracking-wider text-[#95B2B0]">Top airline</p>
                  <p className="mt-1 font-editorial text-4xl text-[#F0F4F8] sm:text-5xl">
                    {favAirline.label}
                  </p>
                  <p className="mt-1 font-mono text-xs text-[#647AA3]">
                    {favAirline.count} {favAirline.count === 1 ? "flight" : "flights"}
                  </p>
                </div>
              )}
              {favTrain && (
                <div>
                  <p className="text-xs uppercase tracking-wider text-[#95B2B0]">
                    Top railway operator
                  </p>
                  <p className="mt-1 font-editorial text-3xl text-[#F0F4F8] sm:text-4xl">
                    {favTrain.label}
                  </p>
                  <p className="mt-1 font-mono text-xs text-[#647AA3]">
                    {favTrain.count} {favTrain.count === 1 ? "journey" : "journeys"}
                  </p>
                </div>
              )}
            </div>
            <div className="font-mono text-[11px] text-[#647AA3]">
              Derived strictly from your entered logbook metadata.
            </div>
          </div>
        ),
      });
    }

    list.push({
      id: "map",
      content: (
        <div className="flex h-full flex-col gap-4">
          <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.22em] text-[#95B2B0]">
            <span>Your {selectedYear} atlas</span>
            <span className="text-[#C6EBBE]">{annualSummary.countriesVisitedCount} countries</span>
          </div>
          <div className="min-h-0 flex-1 overflow-hidden rounded-2xl border border-[#95B2B0]/20">
            <Suspense fallback={<div className="h-full w-full bg-[#060A14]" />}>
              <TravelMap
                places={places}
                journeys={yearJourneys}
                placeVisits={placeVisits}
                compact
                showLegend={false}
                interactive={false}
                preserveDrawingBuffer
                className="h-full"
              />
            </Suspense>
          </div>
          <p className="text-[11px] text-[#647AA3]">
            Schematic endpoint connections for pinned places only.
          </p>
        </div>
      ),
    });

    list.push({
      id: "summary",
      content: (
        <div className="flex h-full flex-col justify-between">
          <div className="flex items-center justify-between border-b border-[#95B2B0]/20 pb-4">
            <div>
              <div className="text-xs font-semibold tracking-[0.18em] text-[#F0F4F8]">
                MILEPOST
              </div>
              <div className="font-editorial text-xs italic text-[#95B2B0]">
                Year in motion
              </div>
            </div>
            <div className="font-editorial text-3xl text-[#C6EBBE]">{selectedYear}</div>
          </div>

          <div className="my-auto grid grid-cols-2 gap-6 py-4">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#647AA3]">
                Journeys
              </span>
              <div className="mt-1 font-editorial text-4xl text-[#F0F4F8] tabular-nums">
                {annualSummary.completedCount}
              </div>
            </div>
            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#647AA3]">
                Known Distance
              </span>
              <div className="mt-1 font-editorial text-4xl text-[#C6EBBE] tabular-nums">
                {annualSummary.distance.coverage.knownCount > 0
                  ? formatDistanceKm(annualSummary.distance.totalKm)
                  : "—"}
              </div>
            </div>
            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#647AA3]">
                Countries
              </span>
              <div className="mt-1 font-editorial text-4xl text-[#F0F4F8] tabular-nums">
                {annualSummary.countriesVisitedCount}
              </div>
            </div>
            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#647AA3]">
                Top Mode
              </span>
              <div className="mt-1 font-editorial text-3xl text-[#F0F4F8]">
                {annualSummary.mostUsedMode
                  ? MODE_META[annualSummary.mostUsedMode].label
                  : "—"}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#95B2B0]/20 pt-4 font-mono text-[10px] uppercase tracking-wider text-[#647AA3]">
            <span>Personal travel archive</span>
            <span>{selectedYear} Edition</span>
          </div>
        </div>
      ),
    });

    return list;
  }, [annualSummary, geekMode, placeMap, placeVisits, places, selectedYear, yearJourneys]);

  useEffect(() => {
    setIndex(0);
  }, [selectedYear, slides.length]);

  const goPrev = useCallback(() => setIndex((i) => Math.max(0, i - 1)), []);
  const goNext = useCallback(
    () => setIndex((i) => Math.min(slides.length - 1, i + 1)),
    [slides.length]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "ArrowRight") goNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goNext, goPrev]);

  const handleExportPng = async () => {
    if (!cardRef.current) return;
    setExporting(true);
    try {
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 2, cacheBust: true });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `milepost-wrapped-${selectedYear}-${slides[index].id}.png`;
      a.click();
      showToast("Recap card exported as PNG.", "success");
    } catch {
      showToast("Could not export this card image.", "error");
    } finally {
      setExporting(false);
    }
  };

  const activeSlide = slides[Math.min(index, slides.length - 1)];

  return (
    <div className="flex min-h-[calc(100dvh-10rem)] flex-col items-center justify-center py-2 lg:min-h-[calc(100dvh-9rem)]">
      {/* Top controls */}
      <div className="pointer-events-auto mb-4 flex w-full max-w-lg items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 text-xs font-medium text-[#F0F4F8]">
          <Sparkles className="size-4 text-[#C6EBBE]" />
          <span>Wrapped</span>
          <GlassSelect
            label={<span className="sr-only">Wrapped year</span>}
            value={String(selectedYear)}
            onValueChange={(v) => v && void setSelectedYear(Number(v))}
            options={availableYears.map((yr) => ({ value: String(yr), label: String(yr) }))}
            className="!w-24 !gap-0"
          />
        </div>

        <GlassButton
          size="md"
          material="clear"
          className="text-[#F0F4F8]"
          icon={<Download />}
          disabled={exporting}
          onClick={() => void handleExportPng()}
        >
          {exporting ? "Exporting…" : "Save PNG"}
        </GlassButton>
      </div>

      {/* Progress segments */}
      <div className="pointer-events-auto mb-4 flex w-full max-w-lg gap-1.5">
        {slides.map((s, idx) => (
          <div
            key={s.id}
            role="button"
            tabIndex={0}
            aria-label={`Go to slide ${idx + 1}`}
            onClick={() => setIndex(idx)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") setIndex(idx);
            }}
            className="h-1 flex-1 cursor-pointer overflow-hidden rounded-full bg-[#95B2B0]/25"
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                idx <= index ? "w-full bg-[#C6EBBE]" : "w-0"
              }`}
            />
          </div>
        ))}
      </div>

      {/* Story Card rendered inside GlassCard over the live map */}
      <div
        ref={cardRef}
        className="pointer-events-auto w-full max-w-[min(32rem,calc(80dvh-16rem))]"
      >
        <GlassCard
          live
          blur={12}
          tint={0.24}
          className="aspect-[4/5] w-full rounded-[28px] border border-[#95B2B0]/25 p-8 sm:p-10"
        >
          {activeSlide.content}
        </GlassCard>
      </div>

      {/* Navigation controls */}
      <div className="pointer-events-auto mt-5 flex items-center gap-4">
        <GlassButtonGroup aria-label="Story navigation" size="md">
          <GlassButtonGroupItem
            aria-label="Previous story card"
            disabled={index === 0}
            onClick={goPrev}
          >
            <ChevronLeft />
          </GlassButtonGroupItem>
          <GlassButtonGroupItem
            aria-label="Next story card"
            disabled={index === slides.length - 1}
            onClick={goNext}
          >
            <ChevronRight />
          </GlassButtonGroupItem>
        </GlassButtonGroup>
        <span className="font-mono text-xs text-[#95B2B0]">
          {index + 1} / {slides.length}
        </span>
      </div>
    </div>
  );
}
