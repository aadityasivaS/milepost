import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, MapPin, Plus, SlidersHorizontal, X } from "lucide-react";
import { useArchive } from "@/app/providers";
import { GlassActionButton, GlassButton, GlassTabs } from "@/components/liquid-glass";
import {
  GlassDialog,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import { GlassSelect } from "@/components/liquid-glass/glass-select";
import { ModeIcon } from "@/components/common/ModeIcon";
import { createId } from "@/data/repositories/archiveRepository";
import { defaultStatusForDate, getTodayCalendarDate } from "@/domain/calculations/dates";
import { haversineDistanceKm, hasCoordinates } from "@/domain/calculations/geo";
import {
  AIRLINE_ALLIANCES,
  CABIN_CLASSES,
  MODE_META,
  STATUS_META,
  TRAIN_CATEGORIES,
} from "@/domain/constants";
import { journeySchema } from "@/domain/schemas";
import type {
  BoatDetails,
  DistanceBasis,
  DurationBasis,
  FlightDetails,
  GeekDetails,
  Journey,
  JourneyStatus,
  RoadDetails,
  TrainDetails,
  TransportMode,
} from "@/domain/types";

const MapPinPicker = lazy(() =>
  import("@/features/atlas/MapPinPicker").then((module) => ({ default: module.MapPinPicker }))
);

const MODES: TransportMode[] = ["flight", "train", "road_trip", "boat"];
const STATUSES: JourneyStatus[] = ["completed", "planned", "cancelled", "not_taken"];

export function AddJourneyModal() {
  const {
    addJourneyOpen,
    editingJourney,
    closeAddJourney,
    places,
    placeMap,
    geekMode,
    setGeekMode,
    findOrCreatePlace,
    saveJourney,
    showToast,
  } = useArchive();

  const [date, setDate] = useState(getTodayCalendarDate());
  const [mode, setMode] = useState<TransportMode>("flight");
  const [originName, setOriginName] = useState("");
  const [destName, setDestName] = useState("");
  const [originCoords, setOriginCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [destCoords, setDestCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [status, setStatus] = useState<JourneyStatus>("completed");
  const [statusTouched, setStatusTouched] = useState(false);
  const [notes, setNotes] = useState("");

  // Optional numeric metrics
  const [distanceKm, setDistanceKm] = useState("");
  const [distanceBasis, setDistanceBasis] = useState<DistanceBasis>("user_entered");
  const [durationMinutes, setDurationMinutes] = useState("");
  const [durationBasis, setDurationBasis] = useState<DurationBasis>("actual");

  // Geek mode fields
  const [flight, setFlight] = useState<FlightDetails>({});
  const [train, setTrain] = useState<TrainDetails>({});
  const [road, setRoad] = useState<RoadDetails>({});
  const [roadsText, setRoadsText] = useState("");
  const [boat, setBoat] = useState<BoatDetails>({});

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [pinTarget, setPinTarget] = useState<"origin" | "dest" | null>(null);

  useEffect(() => {
    if (!addJourneyOpen) return;
    setErrorMsg(null);
    setResetKey((k) => k + 1);

    if (editingJourney) {
      setDate(editingJourney.date);
      setMode(editingJourney.mode);
      const oPlace = placeMap.get(editingJourney.originPlaceId);
      const dPlace = placeMap.get(editingJourney.destinationPlaceId);
      setOriginName(oPlace?.name ?? "");
      setDestName(dPlace?.name ?? "");
      setOriginCoords(
        hasCoordinates(oPlace) ? { lat: oPlace.latitude, lon: oPlace.longitude } : null
      );
      setDestCoords(
        hasCoordinates(dPlace) ? { lat: dPlace.latitude, lon: dPlace.longitude } : null
      );
      setStatus(editingJourney.status);
      setStatusTouched(true);
      setNotes(editingJourney.notes ?? "");
      setDistanceKm(
        editingJourney.distanceKm !== undefined ? String(editingJourney.distanceKm) : ""
      );
      setDistanceBasis(editingJourney.distanceBasis ?? "user_entered");
      setDurationMinutes(
        editingJourney.durationMinutes !== undefined
          ? String(editingJourney.durationMinutes)
          : ""
      );
      setDurationBasis(editingJourney.durationBasis ?? "actual");

      if (editingJourney.mode === "flight") {
        setFlight((editingJourney.geekDetails as FlightDetails) ?? {});
      } else setFlight({});

      if (editingJourney.mode === "train") {
        setTrain((editingJourney.geekDetails as TrainDetails) ?? {});
      } else setTrain({});

      if (editingJourney.mode === "road_trip") {
        const rd = (editingJourney.geekDetails as RoadDetails) ?? {};
        setRoad(rd);
        setRoadsText(rd.roads?.join(", ") ?? "");
      } else {
        setRoad({});
        setRoadsText("");
      }

      if (editingJourney.mode === "boat") {
        setBoat((editingJourney.geekDetails as BoatDetails) ?? {});
      } else setBoat({});
    } else {
      const today = getTodayCalendarDate();
      setDate(today);
      setMode("flight");
      setOriginName("");
      setDestName("");
      setOriginCoords(null);
      setDestCoords(null);
      setStatus("completed");
      setStatusTouched(false);
      setNotes("");
      setDistanceKm("");
      setDistanceBasis("user_entered");
      setDurationMinutes("");
      setDurationBasis("actual");
      setFlight({});
      setTrain({});
      setRoad({});
      setRoadsText("");
      setBoat({});
    }
  }, [addJourneyOpen, editingJourney, placeMap]);

  // Default status automatically based on date unless manually changed
  const handleDateChange = (nextDate: string) => {
    setDate(nextDate);
    if (!statusTouched && !editingJourney) {
      setStatus(defaultStatusForDate(nextDate));
    }
  };

  // Show whether a flight great-circle distance estimate is available
  const estimatedFlightDistance = useMemo(() => {
    if (mode !== "flight") return null;
    const oMatch =
      originCoords ??
      (() => {
        const found = places.find(
          (p) => p.name.trim().toLowerCase() === originName.trim().toLowerCase()
        );
        return hasCoordinates(found) ? { lat: found.latitude, lon: found.longitude } : null;
      })();
    const dMatch =
      destCoords ??
      (() => {
        const found = places.find(
          (p) => p.name.trim().toLowerCase() === destName.trim().toLowerCase()
        );
        return hasCoordinates(found) ? { lat: found.latitude, lon: found.longitude } : null;
      })();
    if (!oMatch || !dMatch) return null;
    return haversineDistanceKm(oMatch.lat, oMatch.lon, dMatch.lat, dMatch.lon);
  }, [destCoords, destName, mode, originCoords, originName, places]);

  const handleSave = async () => {
    setErrorMsg(null);
    const trimmedOrigin = originName.trim();
    const trimmedDest = destName.trim();

    if (!date) throw new Error("Please select a date.");
    if (!trimmedOrigin) throw new Error("Please enter an origin place.");
    if (!trimmedDest) throw new Error("Please enter a destination place.");

    const parsedDistance =
      distanceKm.trim() === "" ? undefined : Number(distanceKm.trim());
    if (parsedDistance !== undefined && (!Number.isFinite(parsedDistance) || parsedDistance < 0)) {
      throw new Error("Distance must be a non-negative number.");
    }

    const parsedDuration =
      durationMinutes.trim() === "" ? undefined : Number(durationMinutes.trim());
    if (parsedDuration !== undefined && (!Number.isFinite(parsedDuration) || parsedDuration < 0)) {
      throw new Error("Duration must be a non-negative number of minutes.");
    }

    // Preserve any existing geek metadata when Geek Mode is turned OFF during edit
    let geekDetails: GeekDetails | undefined;
    if (!geekMode && editingJourney && editingJourney.mode === mode) {
      geekDetails = editingJourney.geekDetails;
    } else if (geekMode) {
      if (mode === "flight") {
        const clean: FlightDetails = {
          airline: flight.airline?.trim() || undefined,
          flightNumber: flight.flightNumber?.trim() || undefined,
          aircraftManufacturer: flight.aircraftManufacturer?.trim() || undefined,
          aircraftType: flight.aircraftType?.trim() || undefined,
          aircraftRegistration: flight.aircraftRegistration?.trim() || undefined,
          seat: flight.seat?.trim() || undefined,
          cabinClass: flight.cabinClass?.trim() || undefined,
          bookingClass: flight.bookingClass?.trim() || undefined,
          alliance: flight.alliance?.trim() || undefined,
          loyaltyProgramme: flight.loyaltyProgramme?.trim() || undefined,
          pointsCredited:
            typeof flight.pointsCredited === "number" && Number.isFinite(flight.pointsCredited)
              ? flight.pointsCredited
              : undefined,
        };
        if (Object.values(clean).some((v) => v !== undefined)) geekDetails = clean;
      } else if (mode === "train") {
        const clean: TrainDetails = {
          operator: train.operator?.trim() || undefined,
          trainNumber: train.trainNumber?.trim() || undefined,
          trainName: train.trainName?.trim() || undefined,
          trainCategory: train.trainCategory?.trim() || undefined,
          trainsetType: train.trainsetType?.trim() || undefined,
          locomotiveClass: train.locomotiveClass?.trim() || undefined,
          coachClass: train.coachClass?.trim() || undefined,
          coachNumber: train.coachNumber?.trim() || undefined,
          berthOrSeat: train.berthOrSeat?.trim() || undefined,
          travelClass: train.travelClass?.trim() || undefined,
        };
        if (Object.values(clean).some((v) => v !== undefined)) geekDetails = clean;
      } else if (mode === "road_trip") {
        const roadsList = roadsText
          .split(",")
          .map((r) => r.trim())
          .filter(Boolean);
        const clean: RoadDetails = {
          vehicleMake: road.vehicleMake?.trim() || undefined,
          vehicleModel: road.vehicleModel?.trim() || undefined,
          vehicleType: road.vehicleType?.trim() || undefined,
          roads: roadsList.length > 0 ? roadsList : undefined,
          numberOfStops:
            typeof road.numberOfStops === "number" && Number.isFinite(road.numberOfStops)
              ? road.numberOfStops
              : undefined,
        };
        if (Object.values(clean).some((v) => v !== undefined)) geekDetails = clean;
      } else if (mode === "boat") {
        const clean: BoatDetails = {
          operator: boat.operator?.trim() || undefined,
          vesselName: boat.vesselName?.trim() || undefined,
          vesselType: boat.vesselType?.trim() || undefined,
          cabinClass: boat.cabinClass?.trim() || undefined,
        };
        if (Object.values(clean).some((v) => v !== undefined)) geekDetails = clean;
      }
    }

    // Reuse or create places without duplicating
    const originPlace = await findOrCreatePlace(
      trimmedOrigin,
      originCoords ? { latitude: originCoords.lat, longitude: originCoords.lon } : undefined
    );
    const destPlace = await findOrCreatePlace(
      trimmedDest,
      destCoords ? { latitude: destCoords.lat, longitude: destCoords.lon } : undefined
    );

    const now = new Date().toISOString();
    const record: Journey = {
      id: editingJourney?.id ?? createId("jrn"),
      date,
      mode,
      originPlaceId: originPlace.id,
      destinationPlaceId: destPlace.id,
      status,
      notes: notes.trim() || undefined,
      distanceKm: parsedDistance,
      distanceBasis: parsedDistance !== undefined ? distanceBasis : undefined,
      durationMinutes: parsedDuration,
      durationBasis: parsedDuration !== undefined ? durationBasis : undefined,
      geekDetails,
      createdAt: editingJourney?.createdAt ?? now,
      updatedAt: now,
    };

    journeySchema.parse(record);

    // Brief beat so the GlassActionButton droplet merge animation reads clearly
    await Promise.all([
      saveJourney(record),
      new Promise((resolve) => window.setTimeout(resolve, 420)),
    ]);

    showToast(
      editingJourney ? "Journey updated." : "Journey added to your archive.",
      "success"
    );

    window.setTimeout(() => {
      closeAddJourney();
    }, 520);
  };

  const labelClass = "mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#77828A]";

  return (
    <>
      <GlassDialog
        open={addJourneyOpen}
        onOpenChange={(open) => {
          if (!open) closeAddJourney();
        }}
      >
        <GlassDialogContent className="flex max-h-[92dvh] max-w-2xl flex-col overflow-hidden !p-0">
              {/* Header */}
              <div className="flex items-start justify-between border-b border-black/10 px-6 py-4">
                <div>
                  <GlassDialogTitle className="font-editorial text-2xl font-normal tracking-tight text-[#19242D]">
                    {editingJourney ? "Edit journey" : "Log a journey"}
                  </GlassDialogTitle>
                  <GlassDialogDescription className="mt-0.5 text-xs text-[#77828A]">
                    {geekMode
                      ? "Geek Mode is on — optional technical fields are ready below."
                      : "Just date, mode, origin and destination. Done in seconds."}
                  </GlassDialogDescription>
                </div>
                <GlassButton
                  size="sm"
                  material="tinted"
                  className="w-8 !px-0 bg-[#EDE8DC] text-[#19242D]"
                  icon={<X />}
                  aria-label="Close journey form"
                  onClick={closeAddJourney}
                />
              </div>

              {/* Scrollable form body */}
              <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
                <div className="space-y-5">
                  {/* Transport mode selector */}
                  <div>
                    <span className={labelClass}>Transport mode</span>
                    <GlassTabs
                      aria-label="Transport mode"
                      value={mode}
                      onValueChange={(v) => setMode(v)}
                      size="lg"
                      className="w-full justify-between"
                      options={MODES.map((m) => ({
                        value: m,
                        label: MODE_META[m].label,
                        icon: <ModeIcon mode={m} className="size-4" />,
                      }))}
                    />
                  </div>

                  {/* Origin -> Destination */}
                  <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <label htmlFor="journey-from" className="text-xs font-medium uppercase tracking-wider text-[#77828A]">
                          From *
                        </label>
                        <GlassButton
                          size="sm"
                          material="tinted"
                          className="bg-[#EDE8DC] text-[#19242D]"
                          icon={<MapPin />}
                          onClick={() => setPinTarget("origin")}
                        >
                          {originCoords ? "Pinned" : "Pin map"}
                        </GlassButton>
                      </div>
                      <GlassInput
                        id="journey-from"
                        size="md"
                        material="tinted"
                        className="w-full bg-white text-[#19242D]"
                        list="milepost-places-list"
                        value={originName}
                        onChange={(e) => setOriginName(e.target.value)}
                        placeholder="e.g. Mumbai (BOM)"
                        required
                      />
                    </div>

                    <div className="hidden h-10 items-center justify-center text-[#77828A] sm:flex">
                      <ArrowRight className="size-4" />
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <label htmlFor="journey-to" className="text-xs font-medium uppercase tracking-wider text-[#77828A]">
                          To *
                        </label>
                        <GlassButton
                          size="sm"
                          material="tinted"
                          className="bg-[#EDE8DC] text-[#19242D]"
                          icon={<MapPin />}
                          onClick={() => setPinTarget("dest")}
                        >
                          {destCoords ? "Pinned" : "Pin map"}
                        </GlassButton>
                      </div>
                      <GlassInput
                        id="journey-to"
                        size="md"
                        material="tinted"
                        className="w-full bg-white text-[#19242D]"
                        list="milepost-places-list"
                        value={destName}
                        onChange={(e) => setDestName(e.target.value)}
                        placeholder="e.g. Kyoto Station"
                        required
                      />
                    </div>
                  </div>

                  <datalist id="milepost-places-list">
                    {places.map((p) => (
                      <option key={p.id} value={p.name} />
                    ))}
                  </datalist>

                  {/* Date & Status */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="journey-date" className={labelClass}>
                        Date *
                      </label>
                      <input
                        id="journey-date"
                        type="date"
                        value={date}
                        onChange={(e) => handleDateChange(e.target.value)}
                        className="h-12 w-full rounded-full border border-black/10 bg-white px-4 text-sm text-[#19242D] focus:border-[#19242D] focus:outline-none"
                        required
                      />
                    </div>
                    <div>
                      <GlassSelect
                        label={<span className={labelClass}>Status</span>}
                        value={status}
                        onValueChange={(v) => {
                          if (!v) return;
                          setStatus(v as JourneyStatus);
                          setStatusTouched(true);
                        }}
                        options={STATUSES.map((s) => ({
                          value: s,
                          label: STATUS_META[s].label,
                        }))}
                        className="!w-full"
                      />
                    </div>
                  </div>

                  {/* Personal note */}
                  <div>
                    <label htmlFor="journey-notes" className={labelClass}>
                      Personal note <span className="font-normal normal-case text-[#77828A]/70">(optional)</span>
                    </label>
                    <textarea
                      id="journey-notes"
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="A memory, the weather outside the window, who you travelled with…"
                      className="w-full rounded-xl border border-[#E3DDD0] bg-white px-3.5 py-2.5 text-sm text-[#19242D] placeholder:text-[#77828A]/70 focus:border-[#19242D] focus:outline-none focus:ring-2 focus:ring-[#19242D]/10"
                    />
                  </div>

                  {/* Toggle link to reveal Geek Mode inline */}
                  {!geekMode && (
                    <div className="flex items-center justify-between rounded-xl border border-dashed border-[#D6CEBC] bg-[#F5F2EA]/60 px-4 py-2.5">
                      <span className="text-xs text-[#77828A]">
                        Want to record aircraft, train numbers, vessels or distance?
                      </span>
                      <GlassButton
                        size="sm"
                        material="tinted"
                        className="bg-[#EDE8DC] text-[#19242D]"
                        icon={<SlidersHorizontal />}
                        onClick={() => void setGeekMode(true)}
                      >
                        Enable Geek Mode
                      </GlassButton>
                    </div>
                  )}

                  {/* Geek Mode optional technical fields */}
                  <AnimatePresence initial={false}>
                    {geekMode && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="space-y-4 rounded-2xl border border-[#E3DDD0] bg-[#F5F2EA]/70 p-4">
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#19242D]">
                              <SlidersHorizontal className="size-3.5 text-[#D97856]" />
                              {MODE_META[mode].label} technical details
                            </span>
                            <span className="text-[11px] text-[#77828A]">All optional</span>
                          </div>

                          {/* Distance & Duration */}
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div className="space-y-1.5">
                              <label className="block text-[11px] font-medium text-[#77828A]">
                                Distance (km)
                              </label>
                              <div className="flex gap-2">
                                <GlassInput
                                  size="sm"
                                  material="tinted"
                                  className="flex-1 bg-white text-[#19242D]"
                                  type="number"
                                  min="0"
                                  step="0.1"
                                  value={distanceKm}
                                  onChange={(e) => setDistanceKm(e.target.value)}
                                  placeholder="Leave blank if unknown"
                                />
                                <GlassSelect
                                  label={<span className="sr-only">Distance basis</span>}
                                  value={distanceBasis}
                                  onValueChange={(v) => v && setDistanceBasis(v as DistanceBasis)}
                                  options={[
                                    { value: "user_entered", label: "Entered" },
                                    { value: "great_circle_estimate", label: "Estimate" },
                                    { value: "verified", label: "Verified" },
                                  ]}
                                  className="!w-28 !gap-0"
                                />
                              </div>
                              {estimatedFlightDistance !== null && (
                                <GlassButton
                                  size="sm"
                                  material="tinted"
                                  className="bg-[#4A7C9B]/15 text-[#366079]"
                                  onClick={() => {
                                    setDistanceKm(String(Math.round(estimatedFlightDistance)));
                                    setDistanceBasis("great_circle_estimate");
                                  }}
                                >
                                  Use estimate (~{Math.round(estimatedFlightDistance).toLocaleString()} km)
                                </GlassButton>
                              )}
                            </div>

                            <div className="space-y-1.5">
                              <label className="block text-[11px] font-medium text-[#77828A]">
                                Duration (minutes)
                              </label>
                              <div className="flex gap-2">
                                <GlassInput
                                  size="sm"
                                  material="tinted"
                                  className="flex-1 bg-white text-[#19242D]"
                                  type="number"
                                  min="0"
                                  step="1"
                                  value={durationMinutes}
                                  onChange={(e) => setDurationMinutes(e.target.value)}
                                  placeholder="e.g. 135"
                                />
                                <GlassSelect
                                  label={<span className="sr-only">Duration basis</span>}
                                  value={durationBasis}
                                  onValueChange={(v) => v && setDurationBasis(v as DurationBasis)}
                                  options={[
                                    { value: "actual", label: "Actual" },
                                    { value: "scheduled", label: "Scheduled" },
                                    { value: "user_entered", label: "Entered" },
                                  ]}
                                  className="!w-28 !gap-0"
                                />
                              </div>
                            </div>
                          </div>

                          {/* Mode-specific fields */}
                          {mode === "flight" && (
                            <div className="grid gap-3 sm:grid-cols-3">
                              <SmallField
                                label="Airline"
                                value={flight.airline ?? ""}
                                onChange={(v) => setFlight((s) => ({ ...s, airline: v }))}
                                placeholder="Air India"
                              />
                              <SmallField
                                label="Flight number"
                                value={flight.flightNumber ?? ""}
                                onChange={(v) => setFlight((s) => ({ ...s, flightNumber: v }))}
                                placeholder="AI 866"
                              />
                              <SmallField
                                label="Aircraft manufacturer"
                                value={flight.aircraftManufacturer ?? ""}
                                onChange={(v) => setFlight((s) => ({ ...s, aircraftManufacturer: v }))}
                                placeholder="Airbus"
                              />
                              <SmallField
                                label="Aircraft model / type"
                                value={flight.aircraftType ?? ""}
                                onChange={(v) => setFlight((s) => ({ ...s, aircraftType: v }))}
                                placeholder="A350-900"
                              />
                              <SmallField
                                label="Registration"
                                value={flight.aircraftRegistration ?? ""}
                                onChange={(v) => setFlight((s) => ({ ...s, aircraftRegistration: v }))}
                                placeholder="VT-JRA"
                              />
                              <SmallField
                                label="Seat"
                                value={flight.seat ?? ""}
                                onChange={(v) => setFlight((s) => ({ ...s, seat: v }))}
                                placeholder="18A"
                              />
                              <GlassSelect
                                label={<span className="text-[11px] font-medium text-[#77828A]">Cabin class</span>}
                                value={flight.cabinClass ?? ""}
                                onValueChange={(v) => setFlight((s) => ({ ...s, cabinClass: v ?? "" }))}
                                placeholder="—"
                                options={[
                                  { value: "", label: "—" },
                                  ...CABIN_CLASSES.map((c) => ({ value: c, label: c })),
                                ]}
                                className="!w-full"
                              />
                              <SmallField
                                label="Booking class"
                                value={flight.bookingClass ?? ""}
                                onChange={(v) => setFlight((s) => ({ ...s, bookingClass: v }))}
                                placeholder="Y / J / Q"
                              />
                              <GlassSelect
                                label={<span className="text-[11px] font-medium text-[#77828A]">Alliance</span>}
                                value={flight.alliance ?? ""}
                                onValueChange={(v) => setFlight((s) => ({ ...s, alliance: v ?? "" }))}
                                placeholder="—"
                                options={[
                                  { value: "", label: "—" },
                                  ...AIRLINE_ALLIANCES.map((a) => ({ value: a, label: a })),
                                ]}
                                className="!w-full"
                              />
                              <SmallField
                                label="Loyalty programme"
                                value={flight.loyaltyProgramme ?? ""}
                                onChange={(v) => setFlight((s) => ({ ...s, loyaltyProgramme: v }))}
                                placeholder="Maharaja Club"
                              />
                              <SmallField
                                label="Points credited"
                                type="number"
                                value={flight.pointsCredited !== undefined ? String(flight.pointsCredited) : ""}
                                onChange={(v) =>
                                  setFlight((s) => ({
                                    ...s,
                                    pointsCredited: v === "" ? undefined : Number(v),
                                  }))
                                }
                                placeholder="710"
                              />
                            </div>
                          )}

                          {mode === "train" && (
                            <div className="grid gap-3 sm:grid-cols-3">
                              <SmallField
                                label="Operator"
                                value={train.operator ?? ""}
                                onChange={(v) => setTrain((s) => ({ ...s, operator: v }))}
                                placeholder="Indian Railways"
                              />
                              <SmallField
                                label="Train number"
                                value={train.trainNumber ?? ""}
                                onChange={(v) => setTrain((s) => ({ ...s, trainNumber: v }))}
                                placeholder="22436"
                              />
                              <SmallField
                                label="Train name"
                                value={train.trainName ?? ""}
                                onChange={(v) => setTrain((s) => ({ ...s, trainName: v }))}
                                placeholder="Vande Bharat Express"
                              />
                              <GlassSelect
                                label={<span className="text-[11px] font-medium text-[#77828A]">Train category</span>}
                                value={train.trainCategory ?? ""}
                                onValueChange={(v) => setTrain((s) => ({ ...s, trainCategory: v ?? "" }))}
                                placeholder="—"
                                options={[
                                  { value: "", label: "—" },
                                  ...TRAIN_CATEGORIES.map((c) => ({ value: c, label: c })),
                                ]}
                                className="!w-full"
                              />
                              <SmallField
                                label="Trainset type"
                                value={train.trainsetType ?? ""}
                                onChange={(v) => setTrain((s) => ({ ...s, trainsetType: v }))}
                                placeholder="Train 18 EMU / N700S"
                              />
                              <SmallField
                                label="Locomotive class"
                                value={train.locomotiveClass ?? ""}
                                onChange={(v) => setTrain((s) => ({ ...s, locomotiveClass: v }))}
                                placeholder="WAP-7"
                              />
                              <SmallField
                                label="Coach class"
                                value={train.coachClass ?? ""}
                                onChange={(v) => setTrain((s) => ({ ...s, coachClass: v }))}
                                placeholder="CC / 2A / 1A"
                              />
                              <SmallField
                                label="Coach number"
                                value={train.coachNumber ?? ""}
                                onChange={(v) => setTrain((s) => ({ ...s, coachNumber: v }))}
                                placeholder="C4"
                              />
                              <SmallField
                                label="Seat / berth"
                                value={train.berthOrSeat ?? ""}
                                onChange={(v) => setTrain((s) => ({ ...s, berthOrSeat: v }))}
                                placeholder="23 (W)"
                              />
                              <SmallField
                                label="Travel class"
                                value={train.travelClass ?? ""}
                                onChange={(v) => setTrain((s) => ({ ...s, travelClass: v }))}
                                placeholder="Executive"
                              />
                            </div>
                          )}

                          {mode === "road_trip" && (
                            <div className="grid gap-3 sm:grid-cols-2">
                              <SmallField
                                label="Vehicle make"
                                value={road.vehicleMake ?? ""}
                                onChange={(v) => setRoad((s) => ({ ...s, vehicleMake: v }))}
                                placeholder="Hyundai"
                              />
                              <SmallField
                                label="Vehicle model"
                                value={road.vehicleModel ?? ""}
                                onChange={(v) => setRoad((s) => ({ ...s, vehicleModel: v }))}
                                placeholder="Creta"
                              />
                              <SmallField
                                label="Vehicle type"
                                value={road.vehicleType ?? ""}
                                onChange={(v) => setRoad((s) => ({ ...s, vehicleType: v }))}
                                placeholder="Compact SUV"
                              />
                              <SmallField
                                label="Number of stops"
                                type="number"
                                value={road.numberOfStops !== undefined ? String(road.numberOfStops) : ""}
                                onChange={(v) =>
                                  setRoad((s) => ({
                                    ...s,
                                    numberOfStops: v === "" ? undefined : Number(v),
                                  }))
                                }
                                placeholder="2"
                              />
                              <div className="sm:col-span-2">
                                <SmallField
                                  label="Roads or highways (comma-separated)"
                                  value={roadsText}
                                  onChange={setRoadsText}
                                  placeholder="NH 48, Mumbai–Pune Expressway"
                                />
                              </div>
                            </div>
                          )}

                          {mode === "boat" && (
                            <div className="grid gap-3 sm:grid-cols-2">
                              <SmallField
                                label="Operator"
                                value={boat.operator ?? ""}
                                onChange={(v) => setBoat((s) => ({ ...s, operator: v }))}
                                placeholder="Shikoku Kisen"
                              />
                              <SmallField
                                label="Vessel name"
                                value={boat.vesselName ?? ""}
                                onChange={(v) => setBoat((s) => ({ ...s, vesselName: v }))}
                                placeholder="Asahi"
                              />
                              <SmallField
                                label="Vessel type"
                                value={boat.vesselType ?? ""}
                                onChange={(v) => setBoat((s) => ({ ...s, vesselType: v }))}
                                placeholder="Passenger Ferry"
                              />
                              <SmallField
                                label="Cabin / seating class"
                                value={boat.cabinClass ?? ""}
                                onChange={(v) => setBoat((s) => ({ ...s, cabinClass: v }))}
                                placeholder="Main Deck"
                              />
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {errorMsg && (
                    <div
                      role="alert"
                      className="rounded-xl border border-[#A64B4B]/30 bg-[#A64B4B]/10 px-4 py-2.5 text-xs font-medium text-[#843838]"
                    >
                      {errorMsg}
                    </div>
                  )}
                </div>
              </div>

              {/* Footer — 48px control row with GlassActionButton as primary async save action */}
              <div className="flex items-center justify-between gap-3 border-t border-black/10 bg-[#F5F2EA]/70 px-6 py-3.5">
                <GlassButton
                  size="lg"
                  material="tinted"
                  className="bg-[#EDE8DC] text-[#19242D]"
                  onClick={closeAddJourney}
                >
                  Cancel
                </GlassButton>
                <GlassActionButton
                  resetKey={resetKey}
                  size="lg"
                  material="tinted"
                  className="bg-[#D97856] text-white"
                  icon={<Plus className="size-4" />}
                  pendingLabel="Saving journey"
                  successLabel={editingJourney ? "Updated" : "Saved"}
                  errorLabel="Check details & retry"
                  onAction={handleSave}
                  onActionError={(err) => {
                    const msg =
                      err instanceof Error ? err.message : "Could not save journey.";
                    setErrorMsg(msg);
                  }}
                >
                  {editingJourney ? "Save changes" : "Add Journey"}
                </GlassActionButton>
              </div>
        </GlassDialogContent>
      </GlassDialog>

      {pinTarget && (
        <Suspense fallback={null}>
          <MapPinPicker
            latitude={pinTarget === "origin" ? originCoords?.lat : destCoords?.lat}
            longitude={pinTarget === "origin" ? originCoords?.lon : destCoords?.lon}
            label={
              pinTarget === "origin"
                ? `Pin coordinates for ${originName.trim() || "origin"}`
                : `Pin coordinates for ${destName.trim() || "destination"}`
            }
            onPick={(lat, lon) => {
              if (pinTarget === "origin") setOriginCoords({ lat, lon });
              else setDestCoords({ lat, lon });
            }}
            onClose={() => setPinTarget(null)}
          />
        </Suspense>
      )}
    </>
  );
}

function SmallField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <div>
      <label className="mb-1 block text-[11px] font-medium text-[#77828A]">
        {label}
      </label>
      <GlassInput
        size="sm"
        material="tinted"
        className="w-full bg-white text-[#19242D]"
        type={type}
        min={type === "number" ? "0" : undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

