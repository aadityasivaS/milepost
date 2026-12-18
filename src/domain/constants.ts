import type { JourneyStatus, TransportMode, VisitType } from "@/domain/types";

export const EARTH_CIRCUMFERENCE_KM = 40_075;
export const EARTH_MOON_DISTANCE_KM = 384_400;
export const EARTH_SUN_DISTANCE_KM = 149_597_870;

export const MODE_META: Record<
  TransportMode,
  {
    label: string;
    shortLabel: string;
    plural: string;
    color: string;
    tintBg: string;
    textClass: string;
    borderClass: string;
    badgeBg: string;
  }
> = {
  flight: {
    label: "Flight",
    shortLabel: "Air",
    plural: "Flights",
    color: "#647AA3",
    tintBg: "bg-[#647AA3]/20",
    textClass: "text-[#B8CAE6]",
    borderClass: "border-[#647AA3]/40",
    badgeBg: "#334195",
  },
  train: {
    label: "Train",
    shortLabel: "Rail",
    plural: "Trains",
    color: "#95B2B0",
    tintBg: "bg-[#95B2B0]/20",
    textClass: "text-[#C9DFDD]",
    borderClass: "border-[#95B2B0]/40",
    badgeBg: "#95B2B0",
  },
  road_trip: {
    label: "Road trip",
    shortLabel: "Road",
    plural: "Road trips",
    color: "#7C8CE0",
    tintBg: "bg-[#334195]/30",
    textClass: "text-[#C3CCF8]",
    borderClass: "border-[#334195]/50",
    badgeBg: "#334195",
  },
  boat: {
    label: "Boat / Ferry",
    shortLabel: "Sea",
    plural: "Boats & ferries",
    color: "#C6EBBE",
    tintBg: "bg-[#C6EBBE]/15",
    textClass: "text-[#C6EBBE]",
    borderClass: "border-[#C6EBBE]/35",
    badgeBg: "#C6EBBE",
  },
};

export const STATUS_META: Record<
  JourneyStatus,
  { label: string; dotColor: string; pillClass: string }
> = {
  completed: {
    label: "Completed",
    dotColor: "#C6EBBE",
    pillClass: "bg-[#C6EBBE]/15 text-[#C6EBBE] border-[#C6EBBE]/35",
  },
  planned: {
    label: "Upcoming",
    dotColor: "#647AA3",
    pillClass: "bg-[#334195]/30 text-[#C3CCF8] border-[#647AA3]/40",
  },
  cancelled: {
    label: "Cancelled",
    dotColor: "#E07A7A",
    pillClass: "bg-[#E07A7A]/15 text-[#F2B3B3] border-[#E07A7A]/35",
  },
  not_taken: {
    label: "Not taken",
    dotColor: "#95B2B0",
    pillClass: "bg-[#95B2B0]/15 text-[#95B2B0] border-[#95B2B0]/30",
  },
};

export const VISIT_META: Record<
  VisitType,
  { label: string; description: string; badgeClass: string }
> = {
  visited: {
    label: "Visited",
    description: "You explored this destination.",
    badgeClass: "bg-[#C6EBBE]/15 text-[#C6EBBE] border-[#C6EBBE]/35",
  },
  overnight: {
    label: "Overnight stay",
    description: "Stayed at least one night here.",
    badgeClass: "bg-[#334195]/35 text-[#C3CCF8] border-[#647AA3]/45",
  },
  transit: {
    label: "Passed through",
    description: "Airport, station, or stopover only.",
    badgeClass: "bg-[#95B2B0]/15 text-[#95B2B0] border-[#95B2B0]/30",
  },
  wishlist: {
    label: "Wishlist",
    description: "Saved for a future journey.",
    badgeClass: "bg-[#647AA3]/20 text-[#B8CAE6] border-[#647AA3]/40",
  },
};

export const DEFAULT_MAP_STYLE_URL =
  import.meta.env?.VITE_MAP_STYLE_URL || "https://tiles.openfreemap.org/styles/liberty";

export const TRAIN_CATEGORIES = [
  "Rajdhani",
  "Shatabdi",
  "Vande Bharat",
  "Duronto",
  "Superfast Express",
  "Express",
  "Intercity",
  "Local / Suburban",
  "High-Speed Rail",
  "Regional",
  "Sleeper",
  "Scenic / Heritage",
];

export const CABIN_CLASSES = [
  "Economy",
  "Premium Economy",
  "Business",
  "First",
];

export const AIRLINE_ALLIANCES = [
  "Star Alliance",
  "oneworld",
  "SkyTeam",
  "Independent / LCC",
];

