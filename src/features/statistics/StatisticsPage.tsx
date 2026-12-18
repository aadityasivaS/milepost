import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Globe, Moon, SlidersHorizontal, Sun } from "lucide-react";
import { useArchive } from "@/app/providers";
import { GlassButton, GlassCard, GlassTabs } from "@/components/liquid-glass";
import { ModeIcon } from "@/components/common/ModeIcon";
import { formatDistanceKm, formatDurationMinutes } from "@/domain/calculations/geo";
import {
  EARTH_CIRCUMFERENCE_KM,
  EARTH_MOON_DISTANCE_KM,
  EARTH_SUN_DISTANCE_KM,
  MODE_META,
} from "@/domain/constants";
import type { RankingItem } from "@/domain/calculations/statistics";

export function StatisticsPage() {
  const {
    annualSummary,
    allTimeSummary,
    selectedYear,
    placeMap,
    geekMode,
    setGeekMode,
  } = useArchive();

  const [scope, setScope] = useState<"year" | "all">("year");
  const stats = scope === "year" ? annualSummary : allTimeSummary;
  const longest = stats.longestJourney;

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Header GlassCard */}
      <GlassCard
        live
        blur={8}
        tint={0.28}
        className="pointer-events-auto rounded-[24px] border border-[#95B2B0]/25 p-5"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#95B2B0]">
              Numbers behind the memories
            </p>
            <h1 className="font-editorial text-3xl font-normal tracking-tight text-[#F0F4F8]">
              Statistics
            </h1>
          </div>

          <GlassTabs
            aria-label="Statistics scope"
            value={scope}
            onValueChange={(v) => setScope(v)}
            size="md"
            highlightClassName="bg-[#334195] text-[#F0F4F8]"
            options={[
              { value: "year", label: String(selectedYear) },
              { value: "all", label: "All time" },
            ]}
          />
        </div>

        <p className="mt-3 text-xs text-[#95B2B0]">
          Completed journeys only ({stats.cancelledCount} cancelled / not taken and {stats.plannedCount} upcoming excluded). Distance recorded for{" "}
          <strong className="text-[#C6EBBE]">
            {stats.distance.coverage.knownCount} of {stats.distance.coverage.totalCompleted}
          </strong>
          ; duration recorded for{" "}
          <strong className="text-[#C6EBBE]">
            {stats.duration.coverage.knownCount} of {stats.duration.coverage.totalCompleted}
          </strong>
          .
        </p>
      </GlassCard>

      {/* Primary KPI Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricTile label="Completed journeys" value={String(stats.completedCount)} />
        <MetricTile
          label="Known distance"
          value={
            stats.distance.coverage.knownCount > 0
              ? formatDistanceKm(stats.distance.totalKm)
              : "—"
          }
          accent
          detail={
            stats.distance.coverage.knownCount > 0
              ? `Entered: ${formatDistanceKm(stats.distance.userEnteredKm)} · Est.: ${formatDistanceKm(stats.distance.estimatedKm)}`
              : "No distances recorded"
          }
        />
        <MetricTile
          label="Known travel time"
          value={
            stats.duration.coverage.knownCount > 0
              ? formatDurationMinutes(stats.duration.totalMinutes)
              : "—"
          }
          detail={
            stats.duration.coverage.knownCount > 0
              ? `Actual: ${formatDurationMinutes(stats.duration.actualMinutes)} · Sched.: ${formatDurationMinutes(stats.duration.scheduledMinutes)}`
              : "No durations recorded"
          }
        />
        <MetricTile
          label="Countries visited"
          value={String(stats.countriesVisitedCount)}
          detail={
            stats.countriesList.length > 0
              ? stats.countriesList.slice(0, 4).join(", ")
              : "Mark places as visited"
          }
        />
      </div>

      {/* Monthly activity chart */}
      <GlassCard
        live
        blur={8}
        tint={0.28}
        className="pointer-events-auto rounded-[24px] border border-[#95B2B0]/25 p-6"
      >
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-editorial text-2xl font-normal text-[#F0F4F8]">
            Travel rhythm by month
          </h2>
          {stats.busiestMonth && (
            <span className="font-mono text-xs text-[#C6EBBE]">
              Busiest: {stats.busiestMonth.name} ({stats.busiestMonth.count})
            </span>
          )}
        </div>
        <div className="h-[230px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats.monthlyCounts}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(149,178,176,0.16)" vertical={false} />
              <XAxis
                dataKey="shortName"
                tick={{ fontSize: 11, fill: "#95B2B0" }}
                axisLine={{ stroke: "rgba(149,178,176,0.25)" }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "#95B2B0" }}
                axisLine={false}
                tickLine={false}
                width={28}
              />
              <Tooltip
                cursor={{ fill: "rgba(51,65,149,0.2)" }}
                contentStyle={{
                  backgroundColor: "#0B1222",
                  border: "1px solid rgba(149,178,176,0.3)",
                  borderRadius: 12,
                  color: "#F0F4F8",
                  fontSize: 12,
                }}
              />
              <Bar dataKey="count" name="Journeys" fill="#C6EBBE" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      {/* Cosmic distance comparisons */}
      <section className="pointer-events-auto rounded-[24px] border border-[#95B2B0]/25 bg-[#0B1222]/70 p-6 text-[#F0F4F8]">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C6EBBE]">
          Distance comparisons (cumulative)
        </p>
        <h2 className="mt-1 font-editorial text-2xl font-normal">
          How far does {formatDistanceKm(stats.distance.totalKm)} reach?
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <GlassCard live blur={8} tint={0.28} className="rounded-2xl border border-[#95B2B0]/30 p-4">
            <Globe className="size-5 text-[#647AA3]" strokeWidth={1.6} />
            <div className="mt-3 font-editorial text-3xl tabular-nums text-[#C6EBBE]">
              {stats.comparisons.earthCircumferences.toFixed(2)}×
            </div>
            <p className="mt-1 text-xs text-[#95B2B0]">
              Around Earth&apos;s equator ({EARTH_CIRCUMFERENCE_KM.toLocaleString()} km)
            </p>
          </GlassCard>
          <GlassCard live blur={8} tint={0.28} className="rounded-2xl border border-[#95B2B0]/30 p-4">
            <Moon className="size-5 text-[#95B2B0]" strokeWidth={1.6} />
            <div className="mt-3 font-editorial text-3xl tabular-nums text-[#F0F4F8]">
              {(stats.comparisons.earthToMoonOneWay * 100).toFixed(2)}%
            </div>
            <p className="mt-1 text-xs text-[#95B2B0]">
              Of a one-way trip to the Moon ({EARTH_MOON_DISTANCE_KM.toLocaleString()} km)
            </p>
          </GlassCard>
          <GlassCard live blur={8} tint={0.28} className="rounded-2xl border border-[#95B2B0]/30 p-4">
            <Sun className="size-5 text-[#C6EBBE]" strokeWidth={1.6} />
            <div className="mt-3 font-editorial text-3xl tabular-nums text-[#F0F4F8]">
              {(stats.comparisons.earthToSunOneWay * 100).toFixed(4)}%
            </div>
            <p className="mt-1 text-xs text-[#95B2B0]">
              Of a one-way trip to the Sun ({EARTH_SUN_DISTANCE_KM.toLocaleString()} km)
            </p>
          </GlassCard>
        </div>
      </section>

      {/* Highlights */}
      <div className="grid gap-4 md:grid-cols-2">
        <GlassCard
          live
          blur={8}
          tint={0.28}
          className="pointer-events-auto rounded-[24px] border border-[#95B2B0]/25 p-5"
        >
          <h3 className="font-editorial text-xl text-[#F0F4F8]">Longest recorded journey</h3>
          {longest ? (
            <div className="mt-3">
              <div
                className="inline-flex items-center gap-1.5 text-xs font-medium"
                style={{ color: MODE_META[longest.mode].color }}
              >
                <ModeIcon mode={longest.mode} className="size-3.5" />
                {MODE_META[longest.mode].label}
              </div>
              <p className="mt-1 text-lg font-medium text-[#F0F4F8]">
                {placeMap.get(longest.originPlaceId)?.name ?? "Unknown"} →{" "}
                {placeMap.get(longest.destinationPlaceId)?.name ?? "Unknown"}
              </p>
              <p className="mt-1 font-mono text-sm text-[#C6EBBE]">
                {formatDistanceKm(longest.distanceKm ?? 0)}
                {longest.distanceBasis === "great_circle_estimate" ? " (great-circle estimate)" : ""}
              </p>
            </div>
          ) : (
            <p className="mt-3 text-xs text-[#95B2B0]">No distance recorded yet.</p>
          )}
        </GlassCard>

        <GlassCard
          live
          blur={8}
          tint={0.28}
          className="pointer-events-auto rounded-[24px] border border-[#95B2B0]/25 p-5"
        >
          <h3 className="font-editorial text-xl text-[#F0F4F8]">Most frequent routes</h3>
          {stats.mostFrequentRoutes.length === 0 ? (
            <p className="mt-3 text-xs text-[#95B2B0]">No completed routes yet.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {stats.mostFrequentRoutes.slice(0, 4).map((r) => (
                <li
                  key={`${r.originId}-${r.destinationId}`}
                  className="flex items-center justify-between border-b border-[#95B2B0]/15 pb-2 text-xs last:border-0 last:pb-0"
                >
                  <span className="truncate font-medium text-[#F0F4F8]">
                    {r.originName} → {r.destinationName}
                  </span>
                  <span className="ml-2 shrink-0 font-mono text-[#C6EBBE]">
                    {r.count}×
                  </span>
                </li>
              ))}
            </ul>
          )}
        </GlassCard>
      </div>

      {/* Geek Mode Statistics */}
      {geekMode ? (
        <section className="space-y-4">
          <div className="flex items-center gap-2 px-1">
            <SlidersHorizontal className="size-4 text-[#C6EBBE]" />
            <h2 className="font-editorial text-2xl font-normal text-[#F0F4F8]">
              Enthusiast logbook rankings
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <RankingCard title="Airlines" items={stats.geek.airlines} />
            <RankingCard
              title={`Aircraft models (${stats.geek.distinctAircraftCount} distinct)`}
              items={stats.geek.aircraftModels}
            />
            <RankingCard title="Airline alliances" items={stats.geek.alliances} />
            <RankingCard title="Frequent seats" items={stats.geek.seats} />
            <RankingCard title="Train operators" items={stats.geek.trainOperators} />
            <RankingCard title="Train categories" items={stats.geek.trainCategories} />
            <RankingCard title="Coach classes" items={stats.geek.coachClasses} />
            <RankingCard title="Trainsets & locos" items={stats.geek.trainsetsOrLocos} />
            <RankingCard title="Road vehicles" items={stats.geek.vehicles} />
            <RankingCard title="Boat operators" items={stats.geek.boatOperators} />
            <RankingCard
              title={`Vessels (${stats.geek.distinctVesselTypesCount} types)`}
              items={stats.geek.vessels}
            />
            <GlassCard
              live
              blur={8}
              tint={0.28}
              className="pointer-events-auto rounded-[22px] border border-[#95B2B0]/25 p-5"
            >
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#95B2B0]">
                Loyalty points credited
              </h3>
              <div className="mt-3 font-editorial text-3xl text-[#C6EBBE] tabular-nums">
                {stats.geek.pointsCoverageCount > 0
                  ? stats.geek.totalPointsCredited.toLocaleString()
                  : "—"}
              </div>
              <p className="mt-1 text-[11px] text-[#95B2B0]">
                Recorded on {stats.geek.pointsCoverageCount} flight(s)
              </p>
            </GlassCard>
          </div>
        </section>
      ) : (
        <GlassCard
          live
          blur={8}
          tint={0.28}
          className="pointer-events-auto flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-[#95B2B0]/25 px-5 py-4"
        >
          <p className="text-xs text-[#95B2B0]">
            Turn on <strong className="text-[#F0F4F8]">Geek Mode</strong> to explore airline, aircraft, railway, vehicle and vessel rankings.
          </p>
          <GlassButton
            size="md"
            material="tinted"
            className="bg-[#334195] text-[#F0F4F8]"
            onClick={() => void setGeekMode(true)}
          >
            Enable Geek Mode
          </GlassButton>
        </GlassCard>
      )}
    </div>
  );
}

function MetricTile({
  label,
  value,
  detail,
  accent = false,
}: {
  label: string;
  value: string;
  detail?: string;
  accent?: boolean;
}) {
  return (
    <GlassCard
      live
      blur={8}
      tint={0.28}
      className="pointer-events-auto rounded-[22px] border border-[#95B2B0]/25 p-5"
    >
      <p className="text-[11px] font-medium uppercase tracking-wider text-[#647AA3]">
        {label}
      </p>
      <div
        className={`mt-2 font-editorial text-3xl tabular-nums ${
          accent ? "text-[#C6EBBE]" : "text-[#F0F4F8]"
        }`}
      >
        {value}
      </div>
      {detail && <p className="mt-1 text-[11px] text-[#95B2B0]">{detail}</p>}
    </GlassCard>
  );
}

function RankingCard({ title, items }: { title: string; items: RankingItem[] }) {
  return (
    <GlassCard
      live
      blur={8}
      tint={0.28}
      className="pointer-events-auto rounded-[22px] border border-[#95B2B0]/25 p-5"
    >
      <h3 className="text-xs font-semibold uppercase tracking-wider text-[#95B2B0]">
        {title}
      </h3>
      {items.length === 0 ? (
        <p className="mt-3 text-xs text-[#647AA3]">No data recorded yet.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {items.slice(0, 5).map((item) => (
            <li key={item.label} className="flex items-center justify-between text-xs">
              <span className="truncate font-medium text-[#F0F4F8]">{item.label}</span>
              <span className="ml-2 shrink-0 font-mono text-[#C6EBBE]">{item.count}</span>
            </li>
          ))}
        </ul>
      )}
    </GlassCard>
  );
}
