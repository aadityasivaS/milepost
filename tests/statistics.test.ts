import { describe, expect, it } from "vitest";
import {
  formatCalendarDate,
  defaultStatusForDate,
  getYearFromDate,
  getMonthFromDate,
} from "@/domain/calculations/dates";
import {
  buildGreatCircleSegments,
  haversineDistanceKm,
  hasCoordinates,
} from "@/domain/calculations/geo";
import {
  getAnnualSummary,
  getBusiestTravelMonth,
  getCompletedJourneyCount,
  getDistanceComparisons,
  getLongestJourney,
  getTotalKnownDistance,
  getTotalKnownDuration,
} from "@/domain/calculations/statistics";
import type { Journey, Place, PlaceVisit } from "@/domain/types";

const places: Place[] = [
  {
    id: "p_bom",
    name: "Mumbai",
    country: "India",
    latitude: 19.0896,
    longitude: 72.8656,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  },
  {
    id: "p_del",
    name: "New Delhi",
    country: "India",
    latitude: 28.5562,
    longitude: 77.1,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  },
  {
    id: "p_lon",
    name: "London",
    country: "United Kingdom",
    latitude: 51.47,
    longitude: -0.4543,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  },
  {
    id: "p_nocoord",
    name: "Secret Village",
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  },
];

const journeys: Journey[] = [
  {
    id: "j1",
    date: "2026-01-10",
    mode: "flight",
    originPlaceId: "p_bom",
    destinationPlaceId: "p_del",
    status: "completed",
    distanceKm: 1137,
    distanceBasis: "great_circle_estimate",
    durationMinutes: 135,
    durationBasis: "actual",
    geekDetails: {
      airline: "Air India",
      aircraftManufacturer: "Airbus",
      aircraftType: "A350-900",
      alliance: "Star Alliance",
      pointsCredited: 710,
    },
    createdAt: "2026-01-10T00:00:00Z",
    updatedAt: "2026-01-10T00:00:00Z",
  },
  {
    id: "j2",
    date: "2026-01-18",
    mode: "train",
    originPlaceId: "p_del",
    destinationPlaceId: "p_bom",
    status: "completed",
    distanceKm: 1384,
    distanceBasis: "user_entered",
    // Duration intentionally missing
    geekDetails: {
      operator: "Indian Railways",
      trainCategory: "Rajdhani",
      coachClass: "2A",
    },
    createdAt: "2026-01-18T00:00:00Z",
    updatedAt: "2026-01-18T00:00:00Z",
  },
  {
    id: "j3",
    date: "2026-03-04",
    mode: "road_trip",
    originPlaceId: "p_bom",
    destinationPlaceId: "p_nocoord",
    status: "completed",
    // Distance and duration intentionally missing
    createdAt: "2026-03-04T00:00:00Z",
    updatedAt: "2026-03-04T00:00:00Z",
  },
  {
    id: "j4",
    date: "2026-05-01",
    mode: "flight",
    originPlaceId: "p_bom",
    destinationPlaceId: "p_lon",
    status: "cancelled",
    distanceKm: 7206,
    distanceBasis: "great_circle_estimate",
    durationMinutes: 585,
    durationBasis: "scheduled",
    createdAt: "2026-05-01T00:00:00Z",
    updatedAt: "2026-05-01T00:00:00Z",
  },
  {
    id: "j5",
    date: "2026-12-25",
    mode: "flight",
    originPlaceId: "p_bom",
    destinationPlaceId: "p_lon",
    status: "planned",
    distanceKm: 7206,
    distanceBasis: "great_circle_estimate",
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-01T00:00:00Z",
  },
  {
    id: "j6",
    date: "2025-11-12",
    mode: "flight",
    originPlaceId: "p_del",
    destinationPlaceId: "p_lon",
    status: "completed",
    distanceKm: 6720,
    distanceBasis: "great_circle_estimate",
    durationMinutes: 540,
    durationBasis: "scheduled",
    createdAt: "2025-11-12T00:00:00Z",
    updatedAt: "2025-11-12T00:00:00Z",
  },
];

const visits: PlaceVisit[] = [
  { id: "v1", placeId: "p_del", date: "2026-01-10", visitType: "visited" },
  { id: "v2", placeId: "p_bom", date: "2026-01-18", visitType: "overnight" },
  { id: "v3", placeId: "p_lon", date: "2025-11-12", visitType: "overnight" },
  { id: "v4", placeId: "p_nocoord", date: "2026-03-04", visitType: "transit" },
];

describe("date helpers", () => {
  it("parses calendar dates without timezone shifting", () => {
    expect(getYearFromDate("2026-01-01")).toBe(2026);
    expect(getMonthFromDate("2026-01-01")).toBe(1);
    expect(formatCalendarDate("2026-01-01", "long")).toBe("1 January 2026");
    expect(formatCalendarDate("2026-12-31", "short")).toBe("31 Dec");
  });

  it("defaults status based on whether date is future", () => {
    expect(defaultStatusForDate("2026-01-10", "2026-06-01")).toBe("completed");
    expect(defaultStatusForDate("2026-07-01", "2026-06-01")).toBe("planned");
  });
});

describe("geo calculations", () => {
  it("computes accurate haversine distance between Mumbai and Delhi", () => {
    const km = haversineDistanceKm(19.0896, 72.8656, 28.5562, 77.1);
    expect(km).toBeGreaterThan(1120);
    expect(km).toBeLessThan(1160);
  });

  it("detects missing coordinates safely", () => {
    expect(hasCoordinates(places[0])).toBe(true);
    expect(hasCoordinates(places[3])).toBe(false);
  });

  it("splits great circle segments cleanly when crossing the antimeridian", () => {
    const segments = buildGreatCircleSegments([170, 20], [-170, 20], 16);
    expect(segments.length).toBeGreaterThanOrEqual(2);
  });
});

describe("statistics integrity", () => {
  it("excludes cancelled, planned, and other years from completed count", () => {
    expect(getCompletedJourneyCount(journeys, { year: 2026 })).toBe(3);
    expect(getCompletedJourneyCount(journeys, { year: 2025 })).toBe(1);
    expect(getCompletedJourneyCount(journeys, { year: "all" })).toBe(4);
  });

  it("tracks distance basis and coverage without treating unknowns as zero", () => {
    const dist = getTotalKnownDistance(journeys, { year: 2026 });
    expect(dist.totalKm).toBe(2521);
    expect(dist.estimatedKm).toBe(1137);
    expect(dist.userEnteredKm).toBe(1384);
    expect(dist.coverage).toEqual({ knownCount: 2, totalCompleted: 3 });
  });

  it("tracks duration basis and coverage separately", () => {
    const dur = getTotalKnownDuration(journeys, { year: 2026 });
    expect(dur.totalMinutes).toBe(135);
    expect(dur.actualMinutes).toBe(135);
    expect(dur.scheduledMinutes).toBe(0);
    expect(dur.coverage).toEqual({ knownCount: 1, totalCompleted: 3 });
  });

  it("computes accurate Earth, Moon, and Sun comparisons", () => {
    const c = getDistanceComparisons(40_075);
    expect(c.earthCircumferences).toBeCloseTo(1, 5);
    expect(c.earthToMoonOneWay).toBeCloseTo(40_075 / 384_400, 5);
    expect(c.earthToSunOneWay).toBeCloseTo(40_075 / 149_597_870, 7);
  });

  it("finds longest journey and busiest month from completed records only", () => {
    expect(getLongestJourney(journeys, { year: 2026 })?.id).toBe("j2");
    expect(getBusiestTravelMonth(journeys, { year: 2026 })?.name).toBe("January");
  });

  it("respects explicit visit records for visited places and countries", () => {
    const summary2026 = getAnnualSummary(journeys, places, visits, 2026);
    expect(summary2026.visitedPlacesCount).toBe(2);
    expect(summary2026.overnightPlacesCount).toBe(1);
    expect(summary2026.countriesList).toEqual(["India"]);
    expect(summary2026.geek.airlines[0]).toEqual({ label: "Air India", count: 1 });
    expect(summary2026.geek.aircraftModels[0]).toEqual({ label: "Airbus A350-900", count: 1 });
    expect(summary2026.geek.trainOperators[0]).toEqual({ label: "Indian Railways", count: 1 });
    expect(summary2026.geek.totalPointsCredited).toBe(710);
  });
});

