export type TransportMode = "flight" | "train" | "road_trip" | "boat";

export type JourneyStatus = "completed" | "planned" | "cancelled" | "not_taken";

export type DistanceBasis = "great_circle_estimate" | "user_entered" | "verified";

export type DurationBasis = "user_entered" | "scheduled" | "actual";

export type VisitType = "visited" | "overnight" | "transit" | "wishlist";

export type Place = {
  id: string;
  name: string;
  city?: string;
  region?: string;
  country?: string;
  countryCode?: string;
  latitude?: number;
  longitude?: number;
  createdAt: string;
  updatedAt: string;
};

export type FlightDetails = {
  airline?: string;
  flightNumber?: string;
  aircraftManufacturer?: string;
  aircraftType?: string;
  aircraftRegistration?: string;
  seat?: string;
  cabinClass?: string;
  bookingClass?: string;
  alliance?: string;
  loyaltyProgramme?: string;
  pointsCredited?: number;
};

export type TrainDetails = {
  operator?: string;
  trainNumber?: string;
  trainName?: string;
  trainCategory?: string;
  trainsetType?: string;
  locomotiveClass?: string;
  coachClass?: string;
  coachNumber?: string;
  berthOrSeat?: string;
  travelClass?: string;
};

export type RoadDetails = {
  vehicleMake?: string;
  vehicleModel?: string;
  vehicleType?: string;
  roads?: string[];
  numberOfStops?: number;
};

export type BoatDetails = {
  operator?: string;
  vesselName?: string;
  vesselType?: string;
  cabinClass?: string;
};

export type GeekDetails = FlightDetails | TrainDetails | RoadDetails | BoatDetails;

export type Journey = {
  id: string;
  date: string; // YYYY-MM-DD
  mode: TransportMode;
  originPlaceId: string;
  destinationPlaceId: string;
  status: JourneyStatus;
  notes?: string;
  distanceKm?: number;
  distanceBasis?: DistanceBasis;
  durationMinutes?: number;
  durationBasis?: DurationBasis;
  geekDetails?: GeekDetails;
  createdAt: string;
  updatedAt: string;
};

export type PlaceVisit = {
  id: string;
  placeId: string;
  date: string; // YYYY-MM-DD
  visitType: VisitType;
  notes?: string;
};

export type UserPreferences = {
  id: "default";
  geekMode: boolean;
  selectedYear: number;
  theme: "light";
  demoDataLoaded?: boolean;
};

export type ArchiveBackup = {
  schemaVersion: number;
  app: "milepost";
  exportedAt: string;
  places: Place[];
  journeys: Journey[];
  placeVisits: PlaceVisit[];
  preferences?: Partial<UserPreferences>;
};

