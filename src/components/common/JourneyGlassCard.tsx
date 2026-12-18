import { Link } from "react-router-dom";
import { ArrowRight, Edit3, Trash2 } from "lucide-react";
import { GlassButton, GlassCard } from "@/components/liquid-glass";
import { ModeIcon } from "@/components/common/ModeIcon";
import { formatCalendarDate } from "@/domain/calculations/dates";
import {
  formatDistanceKm,
  formatDurationMinutes,
} from "@/domain/calculations/geo";
import { MODE_META, STATUS_META } from "@/domain/constants";
import type {
  BoatDetails,
  FlightDetails,
  Journey,
  RoadDetails,
  TrainDetails,
  TransportMode,
} from "@/domain/types";

export function JourneyGlassCard({
  journey,
  originName,
  destinationName,
  geekMode = false,
  live = true,
  compact = false,
  selected = false,
  onSelect,
  onEdit,
  onDelete,
}: {
  journey: Journey;
  originName: string;
  destinationName: string;
  geekMode?: boolean;
  live?: boolean;
  compact?: boolean;
  selected?: boolean;
  onSelect?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const modeMeta = MODE_META[journey.mode];
  const statusMeta = STATUS_META[journey.status];
  const geekSummary = geekMode
    ? getGeekSummary(journey.mode, journey.geekDetails)
    : null;

  return (
    <GlassCard
      live={live}
      blur={8}
      tint={selected ? 0.34 : 0.26}
      onClick={onSelect}
      className={`pointer-events-auto rounded-[22px] border text-[#F0F4F8] transition-all ${
        selected
          ? "border-[#C6EBBE]/55 ring-1 ring-[#334195]/70"
          : "border-[#95B2B0]/22 hover:border-[#95B2B0]/45"
      } ${onSelect ? "cursor-pointer" : ""} ${compact ? "p-4" : "p-5"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {/* Date */}
          <div className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#95B2B0]">
            {formatCalendarDate(journey.date, "medium")}
          </div>

          {/* Status · Transport Mode */}
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${statusMeta.pillClass}`}
            >
              {statusMeta.label}
            </span>
            <span
              className="inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider"
              style={{ color: modeMeta.color }}
            >
              <ModeIcon mode={journey.mode} className="size-3.5" />
              {modeMeta.label}
            </span>
          </div>

          {/* Origin -> Destination */}
          <Link
            to={`/journal/${journey.id}`}
            onClick={(e) => e.stopPropagation()}
            className="mt-3 flex flex-wrap items-center gap-2 font-editorial text-xl font-normal leading-snug text-[#F0F4F8] hover:text-[#C6EBBE]"
          >
            <span className="truncate">{originName}</span>
            <ArrowRight className="size-4 shrink-0 text-[#647AA3]" />
            <span className="truncate">{destinationName}</span>
          </Link>

          {/* Distance / Duration when actually present */}
          {(journey.distanceKm !== undefined ||
            journey.durationMinutes !== undefined) && (
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-[#95B2B0]">
              {journey.distanceKm !== undefined && (
                <span>
                  {formatDistanceKm(journey.distanceKm)}
                  {journey.distanceBasis === "great_circle_estimate"
                    ? " (est.)"
                    : ""}
                </span>
              )}
              {journey.durationMinutes !== undefined && (
                <span>{formatDurationMinutes(journey.durationMinutes)}</span>
              )}
            </div>
          )}

          {/* Geek Mode summary */}
          {geekSummary && (
            <div className="mt-2 truncate font-mono text-[11px] text-[#647AA3]">
              {geekSummary}
            </div>
          )}
        </div>

        {(onEdit || onDelete) && (
          <div
            className="flex shrink-0 items-center gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            {onEdit && (
              <GlassButton
                size="sm"
                material="clear"
                className="w-8 !px-0 text-[#F0F4F8]"
                icon={<Edit3 />}
                aria-label="Edit journey"
                onClick={onEdit}
              />
            )}
            {onDelete && (
              <GlassButton
                size="sm"
                material="tinted"
                className="w-8 !px-0 bg-[#E07A7A]/20 text-[#F2B3B3]"
                icon={<Trash2 />}
                aria-label="Delete journey"
                onClick={onDelete}
              />
            )}
          </div>
        )}
      </div>
    </GlassCard>
  );
}

function getGeekSummary(
  mode: TransportMode,
  details?: FlightDetails | TrainDetails | RoadDetails | BoatDetails,
): string | null {
  if (!details) return null;
  if (mode === "flight") {
    const f = details as FlightDetails;
    return (
      [f.airline, f.flightNumber, f.aircraftType].filter(Boolean).join(" · ") ||
      null
    );
  }
  if (mode === "train") {
    const t = details as TrainDetails;
    return (
      [t.operator, t.trainNumber, t.trainName, t.coachClass]
        .filter(Boolean)
        .join(" · ") || null
    );
  }
  if (mode === "road_trip") {
    const r = details as RoadDetails;
    const vehicle = [r.vehicleMake, r.vehicleModel].filter(Boolean).join(" ");
    return [vehicle, r.roads?.[0]].filter(Boolean).join(" · ") || null;
  }
  if (mode === "boat") {
    const b = details as BoatDetails;
    return (
      [b.operator, b.vesselName, b.vesselType].filter(Boolean).join(" · ") ||
      null
    );
  }
  return null;
}
