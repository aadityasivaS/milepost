import { z } from "zod";

const calendarDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export function isValidCalendarDate(value: string): boolean {
  if (!calendarDateRegex.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export const calendarDateSchema = z
  .string()
  .regex(calendarDateRegex, "Use YYYY-MM-DD format")
  .refine(isValidCalendarDate, "Enter a valid calendar date");

export const transportModeSchema = z.enum([
  "flight",
  "train",
  "road_trip",
  "boat",
]);

export const journeyStatusSchema = z.enum([
  "completed",
  "planned",
  "cancelled",
  "not_taken",
]);

export const distanceBasisSchema = z.enum([
  "great_circle_estimate",
  "user_entered",
  "verified",
]);

export const durationBasisSchema = z.enum([
  "user_entered",
  "scheduled",
  "actual",
]);

export const visitTypeSchema = z.enum([
  "visited",
  "overnight",
  "transit",
  "wishlist",
]);

export const placeSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1, "Place name is required").max(160),
  city: z.string().trim().max(120).optional(),
  region: z.string().trim().max(120).optional(),
  country: z.string().trim().max(120).optional(),
  countryCode: z.string().trim().max(8).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const flightDetailsSchema = z.object({
  airline: z.string().trim().max(120).optional(),
  flightNumber: z.string().trim().max(40).optional(),
  aircraftManufacturer: z.string().trim().max(80).optional(),
  aircraftType: z.string().trim().max(80).optional(),
  aircraftRegistration: z.string().trim().max(40).optional(),
  seat: z.string().trim().max(20).optional(),
  cabinClass: z.string().trim().max(60).optional(),
  bookingClass: z.string().trim().max(20).optional(),
  alliance: z.string().trim().max(60).optional(),
  loyaltyProgramme: z.string().trim().max(100).optional(),
  pointsCredited: z.number().min(0, "Points cannot be negative").optional(),
});

export const trainDetailsSchema = z.object({
  operator: z.string().trim().max(120).optional(),
  trainNumber: z.string().trim().max(40).optional(),
  trainName: z.string().trim().max(140).optional(),
  trainCategory: z.string().trim().max(80).optional(),
  trainsetType: z.string().trim().max(100).optional(),
  locomotiveClass: z.string().trim().max(80).optional(),
  coachClass: z.string().trim().max(60).optional(),
  coachNumber: z.string().trim().max(40).optional(),
  berthOrSeat: z.string().trim().max(40).optional(),
  travelClass: z.string().trim().max(60).optional(),
});

export const roadDetailsSchema = z.object({
  vehicleMake: z.string().trim().max(80).optional(),
  vehicleModel: z.string().trim().max(100).optional(),
  vehicleType: z.string().trim().max(80).optional(),
  roads: z.array(z.string().trim().min(1).max(120)).optional(),
  numberOfStops: z.number().int().min(0, "Stops cannot be negative").optional(),
});

export const boatDetailsSchema = z.object({
  operator: z.string().trim().max(120).optional(),
  vesselName: z.string().trim().max(120).optional(),
  vesselType: z.string().trim().max(80).optional(),
  cabinClass: z.string().trim().max(60).optional(),
});

export const journeySchema = z.object({
  id: z.string().min(1),
  date: calendarDateSchema,
  mode: transportModeSchema,
  originPlaceId: z.string().min(1, "Origin is required"),
  destinationPlaceId: z.string().min(1, "Destination is required"),
  status: journeyStatusSchema,
  notes: z.string().trim().max(2000).optional(),
  distanceKm: z
    .number()
    .finite()
    .min(0, "Distance cannot be negative")
    .max(50_000, "Distance looks unrealistically large")
    .optional(),
  distanceBasis: distanceBasisSchema.optional(),
  durationMinutes: z
    .number()
    .finite()
    .min(0, "Duration cannot be negative")
    .max(100_000)
    .optional(),
  durationBasis: durationBasisSchema.optional(),
  geekDetails: z
    .union([flightDetailsSchema, trainDetailsSchema, roadDetailsSchema, boatDetailsSchema])
    .optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const placeVisitSchema = z.object({
  id: z.string().min(1),
  placeId: z.string().min(1),
  date: calendarDateSchema,
  visitType: visitTypeSchema,
  notes: z.string().trim().max(1000).optional(),
});

export const userPreferencesSchema = z.object({
  id: z.literal("default"),
  geekMode: z.boolean(),
  selectedYear: z.number().int().min(1900).max(2200),
  theme: z.literal("light"),
  demoDataLoaded: z.boolean().optional(),
});

export const archiveBackupSchema = z.object({
  schemaVersion: z.number().int().min(1),
  app: z.literal("milepost"),
  exportedAt: z.string().min(1),
  places: z.array(placeSchema),
  journeys: z.array(journeySchema),
  placeVisits: z.array(placeVisitSchema),
  preferences: z
    .object({
      geekMode: z.boolean().optional(),
      selectedYear: z.number().int().min(1900).max(2200).optional(),
      theme: z.literal("light").optional(),
      demoDataLoaded: z.boolean().optional(),
    })
    .optional(),
});

