import { useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Calendar, Edit3, SlidersHorizontal, Trash2 } from "lucide-react";
import { useArchive } from "@/app/providers";
import { GlassButton, GlassCard } from "@/components/liquid-glass";
import { ModeIcon } from "@/components/common/ModeIcon";
import { formatCalendarDate } from "@/domain/calculations/dates";
import {
  formatCoordinates,
  formatDistanceKm,
  formatDurationMinutes,
  hasCoordinates,
} from "@/domain/calculations/geo";
import { MODE_META, STATUS_META } from "@/domain/constants";
import type {
  BoatDetails,
  FlightDetails,
  RoadDetails,
  TrainDetails,
} from "@/domain/types";

export function JourneyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    journeys,
    placeMap,
    geekMode,
    setGeekMode,
    openAddJourney,
    deleteJourney,
    setMapSelectedJourneyId,
    setMapFocusPlaceId,
  } = useArchive();

  const journey = journeys.find((j) => j.id === id);

  useEffect(() => {
    if (!journey) return;
    setMapSelectedJourneyId(journey.id);
    setMapFocusPlaceId(journey.destinationPlaceId);
  }, [journey, setMapFocusPlaceId, setMapSelectedJourneyId]);

  if (!journey) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <GlassCard live blur={8} tint={0.28} className="pointer-events-auto p-8 text-center">
          <p className="font-editorial text-2xl text-[#F0F4F8]">Journey not found</p>
          <div className="mt-4">
            <GlassButton size="md" material="clear" asChild>
              <Link to="/journal">
                <ArrowLeft className="size-4" /> Back to Journal
              </Link>
            </GlassButton>
          </div>
        </GlassCard>
      </div>
    );
  }

  const origin = placeMap.get(journey.originPlaceId);
  const dest = placeMap.get(journey.destinationPlaceId);
  const meta = MODE_META[journey.mode];
  const statusMeta = STATUS_META[journey.status];

  const detailEntries: { label: string; value: string }[] = [];
  if (geekMode && journey.geekDetails) {
    if (journey.mode === "flight") {
      const f = journey.geekDetails as FlightDetails;
      if (f.airline) detailEntries.push({ label: "Airline", value: f.airline });
      if (f.flightNumber) detailEntries.push({ label: "Flight number", value: f.flightNumber });
      if (f.aircraftManufacturer)
        detailEntries.push({ label: "Manufacturer", value: f.aircraftManufacturer });
      if (f.aircraftType) detailEntries.push({ label: "Aircraft model", value: f.aircraftType });
      if (f.aircraftRegistration)
        detailEntries.push({ label: "Registration", value: f.aircraftRegistration });
      if (f.seat) detailEntries.push({ label: "Seat", value: f.seat });
      if (f.cabinClass) detailEntries.push({ label: "Cabin class", value: f.cabinClass });
      if (f.bookingClass) detailEntries.push({ label: "Booking class", value: f.bookingClass });
      if (f.alliance) detailEntries.push({ label: "Alliance", value: f.alliance });
      if (f.loyaltyProgramme)
        detailEntries.push({ label: "Loyalty programme", value: f.loyaltyProgramme });
      if (f.pointsCredited !== undefined)
        detailEntries.push({
          label: "Points credited",
          value: f.pointsCredited.toLocaleString(),
        });
    } else if (journey.mode === "train") {
      const t = journey.geekDetails as TrainDetails;
      if (t.operator) detailEntries.push({ label: "Operator", value: t.operator });
      if (t.trainNumber) detailEntries.push({ label: "Train number", value: t.trainNumber });
      if (t.trainName) detailEntries.push({ label: "Train name", value: t.trainName });
      if (t.trainCategory) detailEntries.push({ label: "Category", value: t.trainCategory });
      if (t.trainsetType) detailEntries.push({ label: "Trainset type", value: t.trainsetType });
      if (t.locomotiveClass)
        detailEntries.push({ label: "Locomotive class", value: t.locomotiveClass });
      if (t.coachClass) detailEntries.push({ label: "Coach class", value: t.coachClass });
      if (t.coachNumber) detailEntries.push({ label: "Coach number", value: t.coachNumber });
      if (t.berthOrSeat) detailEntries.push({ label: "Seat / berth", value: t.berthOrSeat });
      if (t.travelClass) detailEntries.push({ label: "Travel class", value: t.travelClass });
    } else if (journey.mode === "road_trip") {
      const r = journey.geekDetails as RoadDetails;
      const veh = [r.vehicleMake, r.vehicleModel].filter(Boolean).join(" ");
      if (veh) detailEntries.push({ label: "Vehicle", value: veh });
      if (r.vehicleType) detailEntries.push({ label: "Vehicle type", value: r.vehicleType });
      if (r.roads?.length) detailEntries.push({ label: "Roads / highways", value: r.roads.join(", ") });
      if (r.numberOfStops !== undefined)
        detailEntries.push({ label: "Stops", value: String(r.numberOfStops) });
    } else if (journey.mode === "boat") {
      const b = journey.geekDetails as BoatDetails;
      if (b.operator) detailEntries.push({ label: "Operator", value: b.operator });
      if (b.vesselName) detailEntries.push({ label: "Vessel name", value: b.vesselName });
      if (b.vesselType) detailEntries.push({ label: "Vessel type", value: b.vesselType });
      if (b.cabinClass) detailEntries.push({ label: "Cabin / seating", value: b.cabinClass });
    }
  }

  return (
    <div className="ml-auto max-w-2xl space-y-4">
      <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-3">
        <GlassButton
          size="sm"
          material="clear"
          className="text-[#F0F4F8]"
          icon={<ArrowLeft />}
          onClick={() => navigate("/journal")}
        >
          Back to Journal
        </GlassButton>

        <div className="flex items-center gap-2">
          <GlassButton
            size="sm"
            material="clear"
            className="text-[#F0F4F8]"
            icon={<Edit3 />}
            onClick={() => openAddJourney(journey)}
          >
            Edit
          </GlassButton>
          <GlassButton
            size="sm"
            material="tinted"
            className="bg-[#E07A7A]/20 text-[#F2B3B3]"
            icon={<Trash2 />}
            onClick={async () => {
              if (window.confirm("Delete this journey permanently?")) {
                await deleteJourney(journey.id);
                navigate("/journal");
              }
            }}
          >
            Delete
          </GlassButton>
        </div>
      </div>

      {/* Main Journey GlassCard */}
      <GlassCard
        live
        blur={8}
        tint={0.28}
        className="pointer-events-auto rounded-[28px] border border-[#95B2B0]/25 p-6 sm:p-8"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${meta.tintBg} ${meta.textClass} ${meta.borderClass}`}
          >
            <ModeIcon mode={journey.mode} className="size-3.5" />
            {meta.label}
          </span>
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium ${statusMeta.pillClass}`}
          >
            {statusMeta.label}
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#95B2B0]">
            <Calendar className="size-3.5" />
            {formatCalendarDate(journey.date, "long")}
          </span>
        </div>

        <div className="mt-6 flex flex-wrap items-baseline gap-x-4 gap-y-2">
          <h1 className="font-editorial text-4xl font-normal tracking-tight text-[#F0F4F8] sm:text-5xl">
            {origin?.name ?? "Unknown"}
          </h1>
          <ArrowRight className="size-6 shrink-0 self-center text-[#C6EBBE]" />
          <h1 className="font-editorial text-4xl font-normal tracking-tight text-[#F0F4F8] sm:text-5xl">
            {dest?.name ?? "Unknown"}
          </h1>
        </div>

        {origin && dest && (hasCoordinates(origin) || hasCoordinates(dest)) && (
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 font-mono text-[11px] text-[#647AA3]">
            <span>{origin.name}: {formatCoordinates(origin.latitude, origin.longitude)}</span>
            <span>{dest.name}: {formatCoordinates(dest.latitude, dest.longitude)}</span>
          </div>
        )}

        {journey.notes && (
          <p className="mt-6 border-l-2 border-[#C6EBBE]/50 pl-4 font-editorial text-lg leading-relaxed italic text-[#F0F4F8]/90">
            “{journey.notes}”
          </p>
        )}

        {(journey.distanceKm !== undefined || journey.durationMinutes !== undefined) && (
          <div className="mt-6 grid max-w-md grid-cols-2 gap-4 border-t border-[#95B2B0]/20 pt-5">
            <div>
              <span className="block text-[10px] font-medium uppercase tracking-wider text-[#647AA3]">
                Distance
              </span>
              <span className="mt-1 block font-editorial text-2xl text-[#C6EBBE]">
                {journey.distanceKm !== undefined ? formatDistanceKm(journey.distanceKm) : "—"}
              </span>
              {journey.distanceBasis && (
                <span className="text-[11px] text-[#95B2B0]">
                  {journey.distanceBasis === "great_circle_estimate"
                    ? "Great-circle estimate"
                    : journey.distanceBasis === "verified"
                      ? "Verified"
                      : "User entered"}
                </span>
              )}
            </div>
            <div>
              <span className="block text-[10px] font-medium uppercase tracking-wider text-[#647AA3]">
                Duration
              </span>
              <span className="mt-1 block font-editorial text-2xl text-[#F0F4F8]">
                {journey.durationMinutes !== undefined
                  ? formatDurationMinutes(journey.durationMinutes)
                  : "—"}
              </span>
              {journey.durationBasis && (
                <span className="text-[11px] text-[#95B2B0] capitalize">
                  {journey.durationBasis.replace("_", " ")}
                </span>
              )}
            </div>
          </div>
        )}
      </GlassCard>

      {/* Geek Mode Technical GlassCard */}
      {geekMode ? (
        detailEntries.length > 0 ? (
          <GlassCard
            live
            blur={8}
            tint={0.28}
            className="pointer-events-auto rounded-[24px] border border-[#95B2B0]/25 p-6"
          >
            <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C6EBBE]">
              <SlidersHorizontal className="size-3.5" />
              Technical logbook details
            </div>
            <dl className="grid gap-4 sm:grid-cols-2">
              {detailEntries.map((item) => (
                <div key={item.label} className="border-b border-[#95B2B0]/15 pb-2.5">
                  <dt className="text-[11px] uppercase tracking-wider text-[#647AA3]">
                    {item.label}
                  </dt>
                  <dd className="mt-0.5 font-mono text-sm font-medium text-[#F0F4F8]">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </GlassCard>
        ) : (
          <GlassCard
            live
            blur={8}
            tint={0.28}
            className="pointer-events-auto rounded-[22px] border border-[#95B2B0]/25 p-5 text-xs text-[#95B2B0]"
          >
            No technical details recorded for this journey yet.{" "}
            <GlassButton
              size="sm"
              material="tinted"
              className="ml-2 bg-[#334195] text-[#F0F4F8]"
              onClick={() => openAddJourney(journey)}
            >
              Edit journey
            </GlassButton>
          </GlassCard>
        )
      ) : (
        journey.geekDetails && (
          <GlassCard
            live
            blur={8}
            tint={0.28}
            className="pointer-events-auto flex items-center justify-between rounded-[22px] border border-[#95B2B0]/25 px-5 py-3 text-xs text-[#95B2B0]"
          >
            <span>Technical metadata is saved and hidden while Geek Mode is off.</span>
            <GlassButton
              size="sm"
              material="clear"
              className="text-[#C6EBBE]"
              onClick={() => void setGeekMode(true)}
            >
              Show details
            </GlassButton>
          </GlassCard>
        )
      )}
    </div>
  );
}
