import {
  EARTH_CIRCUMFERENCE_KM,
  EARTH_MOON_DISTANCE_KM,
  EARTH_SUN_DISTANCE_KM,
} from "@/domain/constants";
import { getMonthFromDate, getMonthName, getYearFromDate } from "@/domain/calculations/dates";
import type {
  BoatDetails,
  FlightDetails,
  Journey,
  Place,
  PlaceVisit,
  RoadDetails,
  TrainDetails,
  TransportMode,
} from "@/domain/types";

export type StatsFilter = {
  year?: number | "all";
  mode?: TransportMode;
};

export type RankingItem = {
  label: string;
  count: number;
  subtitle?: string;
};

export type CoverageStat = {
  knownCount: number;
  totalCompleted: number;
};

export type DistanceSummary = {
  totalKm: number;
  userEnteredKm: number;
  estimatedKm: number;
  verifiedKm: number;
  coverage: CoverageStat;
};

export type DurationSummary = {
  totalMinutes: number;
  actualMinutes: number;
  scheduledMinutes: number;
  userEnteredMinutes: number;
  coverage: CoverageStat;
};

export type ModeDistributionItem = {
  mode: TransportMode;
  count: number;
  distanceKm: number;
  durationMinutes: number;
  percentage: number;
};

export type RouteFrequencyItem = {
  originId: string;
  destinationId: string;
  originName: string;
  destinationName: string;
  count: number;
  modes: TransportMode[];
};

export type PlaceRankingItem = {
  placeId: string;
  placeName: string;
  country?: string;
  count: number;
  hasExplicitVisit: boolean;
};

export type DistanceComparisons = {
  earthCircumferences: number;
  earthToMoonOneWay: number;
  earthToSunOneWay: number;
};

export type AnnualSummary = {
  year: number | "all";
  completedCount: number;
  plannedCount: number;
  cancelledCount: number;
  distance: DistanceSummary;
  duration: DurationSummary;
  comparisons: DistanceComparisons;
  modeDistribution: ModeDistributionItem[];
  mostUsedMode: TransportMode | null;
  visitedPlacesCount: number;
  overnightPlacesCount: number;
  countriesVisitedCount: number;
  countriesList: string[];
  longestJourney: Journey | null;
  busiestMonth: { month: number; name: string; count: number } | null;
  monthlyCounts: { month: number; shortName: string; count: number; distanceKm: number }[];
  mostVisitedPlaces: PlaceRankingItem[];
  mostFrequentRoutes: RouteFrequencyItem[];
  geek: {
    airlines: RankingItem[];
    alliances: RankingItem[];
    aircraftModels: RankingItem[];
    distinctAircraftCount: number;
    flightNumbers: RankingItem[];
    seats: RankingItem[];
    airports: RankingItem[];
    totalPointsCredited: number;
    pointsCoverageCount: number;
    trainOperators: RankingItem[];
    trains: RankingItem[];
    trainCategories: RankingItem[];
    coachClasses: RankingItem[];
    trainsetsOrLocos: RankingItem[];
    vehicles: RankingItem[];
    totalRoadDistanceKm: number;
    roads: RankingItem[];
    boatOperators: RankingItem[];
    vessels: RankingItem[];
    distinctVesselTypesCount: number;
  };
};

function filterByScope(journeys: Journey[], filter?: StatsFilter): Journey[] {
  return journeys.filter((j) => {
    if (filter?.year !== undefined && filter.year !== "all") {
      if (getYearFromDate(j.date) !== filter.year) return false;
    }
    if (filter?.mode && j.mode !== filter.mode) return false;
    return true;
  });
}

function getCompleted(journeys: Journey[], filter?: StatsFilter): Journey[] {
  return filterByScope(journeys, filter).filter((j) => j.status === "completed");
}

function buildRanking(values: (string | undefined)[]): RankingItem[] {
  const counts = new Map<string, number>();
  for (const raw of values) {
    const clean = raw?.trim();
    if (!clean) continue;
    counts.set(clean, (counts.get(clean) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export function getCompletedJourneyCount(journeys: Journey[], filter?: StatsFilter): number {
  return getCompleted(journeys, filter).length;
}

export function getTotalKnownDistance(
  journeys: Journey[],
  filter?: StatsFilter
): DistanceSummary {
  const completed = getCompleted(journeys, filter);
  let totalKm = 0;
  let userEnteredKm = 0;
  let estimatedKm = 0;
  let verifiedKm = 0;
  let knownCount = 0;

  for (const j of completed) {
    if (typeof j.distanceKm === "number" && Number.isFinite(j.distanceKm) && j.distanceKm >= 0) {
      totalKm += j.distanceKm;
      knownCount += 1;
      if (j.distanceBasis === "verified") {
        verifiedKm += j.distanceKm;
      } else if (j.distanceBasis === "great_circle_estimate") {
        estimatedKm += j.distanceKm;
      } else {
        userEnteredKm += j.distanceKm;
      }
    }
  }

  return {
    totalKm: Math.round(totalKm * 10) / 10,
    userEnteredKm: Math.round(userEnteredKm * 10) / 10,
    estimatedKm: Math.round(estimatedKm * 10) / 10,
    verifiedKm: Math.round(verifiedKm * 10) / 10,
    coverage: { knownCount, totalCompleted: completed.length },
  };
}

export function getTotalKnownDuration(
  journeys: Journey[],
  filter?: StatsFilter
): DurationSummary {
  const completed = getCompleted(journeys, filter);
  let totalMinutes = 0;
  let actualMinutes = 0;
  let scheduledMinutes = 0;
  let userEnteredMinutes = 0;
  let knownCount = 0;

  for (const j of completed) {
    if (
      typeof j.durationMinutes === "number" &&
      Number.isFinite(j.durationMinutes) &&
      j.durationMinutes >= 0
    ) {
      totalMinutes += j.durationMinutes;
      knownCount += 1;
      if (j.durationBasis === "actual") {
        actualMinutes += j.durationMinutes;
      } else if (j.durationBasis === "scheduled") {
        scheduledMinutes += j.durationMinutes;
      } else {
        userEnteredMinutes += j.durationMinutes;
      }
    }
  }

  return {
    totalMinutes: Math.round(totalMinutes),
    actualMinutes: Math.round(actualMinutes),
    scheduledMinutes: Math.round(scheduledMinutes),
    userEnteredMinutes: Math.round(userEnteredMinutes),
    coverage: { knownCount, totalCompleted: completed.length },
  };
}

export function getDistanceComparisons(distanceKm: number): DistanceComparisons {
  return {
    earthCircumferences: distanceKm / EARTH_CIRCUMFERENCE_KM,
    earthToMoonOneWay: distanceKm / EARTH_MOON_DISTANCE_KM,
    earthToSunOneWay: distanceKm / EARTH_SUN_DISTANCE_KM,
  };
}

export function getTransportModeDistribution(
  journeys: Journey[],
  filter?: StatsFilter
): ModeDistributionItem[] {
  const completed = getCompleted(journeys, filter);
  const modes: TransportMode[] = ["flight", "train", "road_trip", "boat"];
  const map = new Map<TransportMode, { count: number; distanceKm: number; durationMinutes: number }>();
  for (const m of modes) map.set(m, { count: 0, distanceKm: 0, durationMinutes: 0 });

  for (const j of completed) {
    const entry = map.get(j.mode)!;
    entry.count += 1;
    if (typeof j.distanceKm === "number" && Number.isFinite(j.distanceKm)) {
      entry.distanceKm += j.distanceKm;
    }
    if (typeof j.durationMinutes === "number" && Number.isFinite(j.durationMinutes)) {
      entry.durationMinutes += j.durationMinutes;
    }
  }

  return modes
    .map((mode) => {
      const entry = map.get(mode)!;
      return {
        mode,
        count: entry.count,
        distanceKm: Math.round(entry.distanceKm * 10) / 10,
        durationMinutes: Math.round(entry.durationMinutes),
        percentage:
          completed.length > 0 ? Math.round((entry.count / completed.length) * 100) : 0,
      };
    })
    .sort((a, b) => b.count - a.count || b.distanceKm - a.distanceKm);
}

export function getMostVisitedPlaces(
  journeys: Journey[],
  places: Place[],
  placeVisits: PlaceVisit[] = [],
  filter?: StatsFilter
): PlaceRankingItem[] {
  const completed = getCompleted(journeys, filter);
  const placeMap = new Map(places.map((p) => [p.id, p]));
  const explicitVisitedSet = new Set(
    placeVisits
      .filter((v) => v.visitType === "visited" || v.visitType === "overnight")
      .map((v) => v.placeId)
  );

  const counts = new Map<string, number>();
  for (const j of completed) {
    counts.set(j.destinationPlaceId, (counts.get(j.destinationPlaceId) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .map(([placeId, count]) => {
      const place = placeMap.get(placeId);
      return {
        placeId,
        placeName: place?.name ?? "Unknown place",
        country: place?.country,
        count,
        hasExplicitVisit: explicitVisitedSet.has(placeId),
      };
    })
    .sort((a, b) => b.count - a.count || a.placeName.localeCompare(b.placeName));
}

export function getMostFrequentRoutes(
  journeys: Journey[],
  places: Place[],
  filter?: StatsFilter
): RouteFrequencyItem[] {
  const completed = getCompleted(journeys, filter);
  const placeMap = new Map(places.map((p) => [p.id, p]));
  const map = new Map<string, RouteFrequencyItem>();

  for (const j of completed) {
    const key = `${j.originPlaceId}__${j.destinationPlaceId}`;
    const existing = map.get(key);
    if (existing) {
      existing.count += 1;
      if (!existing.modes.includes(j.mode)) existing.modes.push(j.mode);
    } else {
      map.set(key, {
        originId: j.originPlaceId,
        destinationId: j.destinationPlaceId,
        originName: placeMap.get(j.originPlaceId)?.name ?? "Unknown",
        destinationName: placeMap.get(j.destinationPlaceId)?.name ?? "Unknown",
        count: 1,
        modes: [j.mode],
      });
    }
  }

  return Array.from(map.values()).sort(
    (a, b) => b.count - a.count || a.originName.localeCompare(b.originName)
  );
}

export function getLongestJourney(
  journeys: Journey[],
  filter?: StatsFilter
): Journey | null {
  const completed = getCompleted(journeys, filter).filter(
    (j) => typeof j.distanceKm === "number" && Number.isFinite(j.distanceKm) && j.distanceKm > 0
  );
  if (completed.length === 0) return null;
  return completed.reduce((best, cur) =>
    (cur.distanceKm ?? 0) > (best.distanceKm ?? 0) ? cur : best
  );
}

export function getBusiestTravelMonth(
  journeys: Journey[],
  filter?: StatsFilter
): { month: number; name: string; count: number } | null {
  const completed = getCompleted(journeys, filter);
  if (completed.length === 0) return null;
  const counts = new Map<number, number>();
  for (const j of completed) {
    const m = getMonthFromDate(j.date);
    counts.set(m, (counts.get(m) ?? 0) + 1);
  }
  const top = Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
  if (!top) return null;
  return { month: top[0], name: getMonthName(top[0]), count: top[1] };
}

export function getAirlineRankings(journeys: Journey[], filter?: StatsFilter): RankingItem[] {
  const flights = getCompleted(journeys, { ...filter, mode: "flight" });
  return buildRanking(flights.map((j) => (j.geekDetails as FlightDetails | undefined)?.airline));
}

export function getAircraftRankings(journeys: Journey[], filter?: StatsFilter): RankingItem[] {
  const flights = getCompleted(journeys, { ...filter, mode: "flight" });
  return buildRanking(
    flights.map((j) => {
      const d = j.geekDetails as FlightDetails | undefined;
      if (!d?.aircraftType) return undefined;
      return d.aircraftManufacturer &&
        !d.aircraftType.toLowerCase().includes(d.aircraftManufacturer.toLowerCase())
        ? `${d.aircraftManufacturer} ${d.aircraftType}`
        : d.aircraftType;
    })
  );
}

export function getTrainOperatorRankings(
  journeys: Journey[],
  filter?: StatsFilter
): RankingItem[] {
  const trains = getCompleted(journeys, { ...filter, mode: "train" });
  return buildRanking(trains.map((j) => (j.geekDetails as TrainDetails | undefined)?.operator));
}

export function getTrainCategoryRankings(
  journeys: Journey[],
  filter?: StatsFilter
): RankingItem[] {
  const trains = getCompleted(journeys, { ...filter, mode: "train" });
  return buildRanking(
    trains.map((j) => (j.geekDetails as TrainDetails | undefined)?.trainCategory)
  );
}

export function getVesselRankings(journeys: Journey[], filter?: StatsFilter): RankingItem[] {
  const boats = getCompleted(journeys, { ...filter, mode: "boat" });
  return buildRanking(boats.map((j) => (j.geekDetails as BoatDetails | undefined)?.vesselName));
}

export function getAvailableYears(journeys: Journey[]): number[] {
  const set = new Set<number>();
  for (const j of journeys) {
    const y = getYearFromDate(j.date);
    if (Number.isFinite(y) && y > 1900) set.add(y);
  }
  const currentYear = new Date().getFullYear();
  set.add(currentYear);
  return Array.from(set).sort((a, b) => b - a);
}

export function getAnnualSummary(
  journeys: Journey[],
  places: Place[],
  placeVisits: PlaceVisit[],
  year: number | "all"
): AnnualSummary {
  const scoped = filterByScope(journeys, { year });
  const completed = scoped.filter((j) => j.status === "completed");
  const plannedCount = scoped.filter((j) => j.status === "planned").length;
  const cancelledCount = scoped.filter(
    (j) => j.status === "cancelled" || j.status === "not_taken"
  ).length;

  const distance = getTotalKnownDistance(journeys, { year });
  const duration = getTotalKnownDuration(journeys, { year });
  const comparisons = getDistanceComparisons(distance.totalKm);
  const modeDistribution = getTransportModeDistribution(journeys, { year });
  const mostUsedMode =
    modeDistribution.length > 0 && modeDistribution[0].count > 0
      ? modeDistribution[0].mode
      : null;

  const placeMap = new Map(places.map((p) => [p.id, p]));

  // Explicit visit tracking scoped by year when year is specified
  const scopedVisits =
    year === "all"
      ? placeVisits
      : placeVisits.filter((v) => getYearFromDate(v.date) === year);

  const visitedPlaceIds = new Set(
    scopedVisits
      .filter((v) => v.visitType === "visited" || v.visitType === "overnight")
      .map((v) => v.placeId)
  );
  const overnightPlaceIds = new Set(
    scopedVisits.filter((v) => v.visitType === "overnight").map((v) => v.placeId)
  );

  // Countries derived strictly from places with explicit visited/overnight status OR
  // destinations with country data when no explicit visits exist? Keep strict: explicit visits.
  const countriesSet = new Set<string>();
  for (const placeId of visitedPlaceIds) {
    const country = placeMap.get(placeId)?.country?.trim();
    if (country) countriesSet.add(country);
  }
  const countriesList = Array.from(countriesSet).sort((a, b) => a.localeCompare(b));

  const monthlyCounts = Array.from({ length: 12 }, (_, idx) => {
    const month = idx + 1;
    const monthJourneys = completed.filter((j) => getMonthFromDate(j.date) === month);
    const monthDistance = monthJourneys.reduce(
      (sum, j) => sum + (typeof j.distanceKm === "number" ? j.distanceKm : 0),
      0
    );
    return {
      month,
      shortName: getMonthName(month, true),
      count: monthJourneys.length,
      distanceKm: Math.round(monthDistance * 10) / 10,
    };
  });

  // Geek mode aggregations
  const flights = completed.filter((j) => j.mode === "flight");
  const trains = completed.filter((j) => j.mode === "train");
  const roads = completed.filter((j) => j.mode === "road_trip");
  const boats = completed.filter((j) => j.mode === "boat");

  const flightAirports: (string | undefined)[] = [];
  let totalPointsCredited = 0;
  let pointsCoverageCount = 0;
  for (const f of flights) {
    flightAirports.push(placeMap.get(f.originPlaceId)?.name);
    flightAirports.push(placeMap.get(f.destinationPlaceId)?.name);
    const fd = f.geekDetails as FlightDetails | undefined;
    if (typeof fd?.pointsCredited === "number" && Number.isFinite(fd.pointsCredited)) {
      totalPointsCredited += fd.pointsCredited;
      pointsCoverageCount += 1;
    }
  }

  const aircraftModels = getAircraftRankings(journeys, { year });
  const totalRoadDistanceKm = roads.reduce(
    (sum, r) => sum + (typeof r.distanceKm === "number" ? r.distanceKm : 0),
    0
  );
  const roadNames: string[] = [];
  for (const r of roads) {
    const rd = r.geekDetails as RoadDetails | undefined;
    if (rd?.roads) {
      for (const name of rd.roads) {
        if (name.trim()) roadNames.push(name.trim());
      }
    }
  }

  const vesselTypes = new Set<string>();
  for (const b of boats) {
    const vt = (b.geekDetails as BoatDetails | undefined)?.vesselType?.trim();
    if (vt) vesselTypes.add(vt);
  }

  return {
    year,
    completedCount: completed.length,
    plannedCount,
    cancelledCount,
    distance,
    duration,
    comparisons,
    modeDistribution,
    mostUsedMode,
    visitedPlacesCount: visitedPlaceIds.size,
    overnightPlacesCount: overnightPlaceIds.size,
    countriesVisitedCount: countriesList.length,
    countriesList,
    longestJourney: getLongestJourney(journeys, { year }),
    busiestMonth: getBusiestTravelMonth(journeys, { year }),
    monthlyCounts,
    mostVisitedPlaces: getMostVisitedPlaces(journeys, places, placeVisits, { year }),
    mostFrequentRoutes: getMostFrequentRoutes(journeys, places, { year }),
    geek: {
      airlines: getAirlineRankings(journeys, { year }),
      alliances: buildRanking(
        flights.map((j) => (j.geekDetails as FlightDetails | undefined)?.alliance)
      ),
      aircraftModels,
      distinctAircraftCount: aircraftModels.length,
      flightNumbers: buildRanking(
        flights.map((j) => (j.geekDetails as FlightDetails | undefined)?.flightNumber)
      ),
      seats: buildRanking(
        flights.map((j) => (j.geekDetails as FlightDetails | undefined)?.seat)
      ),
      airports: buildRanking(flightAirports),
      totalPointsCredited,
      pointsCoverageCount,
      trainOperators: getTrainOperatorRankings(journeys, { year }),
      trains: buildRanking(
        trains.map((j) => {
          const td = j.geekDetails as TrainDetails | undefined;
          if (td?.trainNumber && td?.trainName) return `${td.trainNumber} ${td.trainName}`;
          return td?.trainName || td?.trainNumber;
        })
      ),
      trainCategories: getTrainCategoryRankings(journeys, { year }),
      coachClasses: buildRanking(
        trains.map(
          (j) =>
            (j.geekDetails as TrainDetails | undefined)?.coachClass ||
            (j.geekDetails as TrainDetails | undefined)?.travelClass
        )
      ),
      trainsetsOrLocos: buildRanking(
        trains.map(
          (j) =>
            (j.geekDetails as TrainDetails | undefined)?.locomotiveClass ||
            (j.geekDetails as TrainDetails | undefined)?.trainsetType
        )
      ),
      vehicles: buildRanking(
        roads.map((j) => {
          const rd = j.geekDetails as RoadDetails | undefined;
          const combined = [rd?.vehicleMake, rd?.vehicleModel].filter(Boolean).join(" ").trim();
          return combined || rd?.vehicleType;
        })
      ),
      totalRoadDistanceKm: Math.round(totalRoadDistanceKm * 10) / 10,
      roads: buildRanking(roadNames),
      boatOperators: buildRanking(
        boats.map((j) => (j.geekDetails as BoatDetails | undefined)?.operator)
      ),
      vessels: getVesselRankings(journeys, { year }),
      distinctVesselTypesCount: vesselTypes.size,
    },
  };
}

