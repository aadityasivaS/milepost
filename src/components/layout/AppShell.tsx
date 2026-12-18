import { lazy, Suspense, useMemo, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Compass, Plus, Settings } from "lucide-react";
import { useArchive } from "@/app/providers";
import { GlassButton, GlassTabs } from "@/components/liquid-glass";
import { GlassSelect } from "@/components/liquid-glass/glass-select";
import { GlassToaster } from "@/components/liquid-glass/glass-toast";
import { Switch } from "@/components/liquid-glass/controls/Switch";
import { getYearFromDate } from "@/domain/calculations/dates";
import { AddJourneyModal } from "@/features/journeys/AddJourneyModal";

const TravelMap = lazy(() =>
  import("@/features/atlas/TravelMap").then((module) => ({ default: module.TravelMap }))
);

type NavKey =
  | "overview"
  | "atlas"
  | "journal"
  | "places"
  | "statistics"
  | "wrapped"
  | "settings";

const ROUTE_BY_KEY: Record<NavKey, string> = {
  overview: "/",
  atlas: "/atlas",
  journal: "/journal",
  places: "/places",
  statistics: "/statistics",
  wrapped: "/wrapped",
  settings: "/settings",
};

function getNavKey(pathname: string): NavKey {
  if (pathname.startsWith("/atlas")) return "atlas";
  if (pathname.startsWith("/journal")) return "journal";
  if (pathname.startsWith("/places")) return "places";
  if (pathname.startsWith("/statistics")) return "statistics";
  if (pathname.startsWith("/wrapped")) return "wrapped";
  if (pathname.startsWith("/settings")) return "settings";
  return "overview";
}

export function AppShell({ children }: { children: ReactNode }) {
  const {
    ready,
    places,
    journeys,
    placeVisits,
    availableYears,
    selectedYear,
    setSelectedYear,
    geekMode,
    setGeekMode,
    openAddJourney,
    mapSelectedPlaceId,
    setMapSelectedPlaceId,
    mapFocusPlaceId,
    mapSelectedJourneyId,
  } = useArchive();

  const location = useLocation();
  const navigate = useNavigate();
  const activeKey = getNavKey(location.pathname);

  const yearOptions = useMemo(
    () => availableYears.map((yr) => ({ value: String(yr), label: String(yr) })),
    [availableYears]
  );

  const mapJourneys = useMemo(
    () => journeys.filter((j) => getYearFromDate(j.date) === selectedYear),
    [journeys, selectedYear]
  );

  return (
    <div className="relative min-h-dvh w-full text-[#F0F4F8]">
      {/* Layer 1: Full-Viewport Interactive Map Background */}
      <div className="fixed inset-0 z-0">
        {ready && (
          <Suspense fallback={null}>
            <TravelMap
              places={places}
              journeys={mapJourneys}
              placeVisits={placeVisits}
              selectedPlaceId={mapSelectedPlaceId}
              selectedJourneyId={mapSelectedJourneyId}
              focusPlaceId={mapFocusPlaceId}
              onSelectPlace={(id) => {
                setMapSelectedPlaceId(id);
                if (activeKey !== "atlas" && activeKey !== "places") {
                  navigate("/atlas");
                }
              }}
              controlsPosition="bottom-right"
              preserveDrawingBuffer
              className="h-full w-full"
            />
          </Suspense>
        )}
      </div>

      {/* Subtle top gradient scrim only for legibility of floating header over bright labels */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-10 h-24 bg-gradient-to-b from-[#060A14]/70 via-[#060A14]/25 to-transparent" />

      {/* Layer 3: Floating Horizontal Glass Navigation & Controls (No Sidebar) */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-col gap-2 px-3 pt-3 sm:px-5 sm:pt-4">
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-2.5">
          {/* Brand identity */}
          <div className="pointer-events-auto flex items-center gap-2">
            <GlassButton
              size="md"
              material="clear"
              className="text-[#F0F4F8]"
              icon={<Compass className="text-[#C6EBBE]" />}
              onClick={() => navigate("/")}
            >
              <span className="tracking-[0.16em] font-semibold">MILEPOST</span>
            </GlassButton>
          </div>

          {/* Primary Horizontal GlassTabs Navigation */}
          <div className="pointer-events-auto order-3 w-full overflow-x-auto pb-1 lg:order-2 lg:w-auto lg:pb-0">
            <GlassTabs
              aria-label="Main navigation"
              value={activeKey === "settings" ? null : activeKey}
              onValueChange={(val) => navigate(ROUTE_BY_KEY[val])}
              size="md"
              highlightClassName="bg-[#334195] text-[#F0F4F8]"
              className="mx-auto w-max"
              options={[
                { value: "overview", label: "Overview" },
                { value: "atlas", label: "Atlas" },
                { value: "journal", label: "Journal" },
                { value: "places", label: "Places" },
                { value: "statistics", label: "Statistics" },
                { value: "wrapped", label: "Wrapped" },
              ]}
            />
          </div>

          {/* Compact Utility Controls */}
          <div className="pointer-events-auto order-2 flex items-center gap-2 lg:order-3">
            <GlassSelect
              label={<span className="sr-only">Selected year</span>}
              value={String(selectedYear)}
              onValueChange={(v) => v && void setSelectedYear(Number(v))}
              options={yearOptions}
              className="!w-24 !gap-0"
            />

            <div className="hidden sm:flex items-center">
              <Switch
                checked={geekMode}
                onChange={(checked) => void setGeekMode(checked)}
                label="Geek"
                size="sm"
                color="#334195"
                labelSide="left"
                theme="dark"
              />
            </div>

            <GlassButton
              size="md"
              material="tinted"
              className="bg-[#020887] text-[#F0F4F8]"
              icon={<Plus />}
              onClick={() => openAddJourney(null)}
            >
              <span className="hidden sm:inline">Add Journey</span>
              <span className="sm:hidden">Add</span>
            </GlassButton>

            <GlassButton
              size="md"
              material={activeKey === "settings" ? "tinted" : "clear"}
              className={`w-10 !px-0 ${activeKey === "settings" ? "bg-[#334195] text-[#F0F4F8]" : "text-[#F0F4F8]"}`}
              icon={<Settings />}
              aria-label="Settings"
              onClick={() => navigate("/settings")}
            />
          </div>
        </div>
      </header>

      {/* Layer 4: Floating Glass Panels & Cards over the Map */}
      <main className="pointer-events-none relative z-20 min-h-dvh px-3 pt-28 pb-12 sm:px-6 lg:pt-24">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto max-w-[1440px]"
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Layer 5: Dialogs & Toasts */}
      <AddJourneyModal />
      <GlassToaster title="MILEPOST" />
    </div>
  );
}
