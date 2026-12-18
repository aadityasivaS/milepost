import Dexie, { type EntityTable } from "dexie";
import type { Journey, Place, PlaceVisit, UserPreferences } from "@/domain/types";

export class MilepostDatabase extends Dexie {
  places!: EntityTable<Place, "id">;
  journeys!: EntityTable<Journey, "id">;
  placeVisits!: EntityTable<PlaceVisit, "id">;
  preferences!: EntityTable<UserPreferences, "id">;

  constructor(name = "milepost_db") {
    super(name);

    this.version(1).stores({
      places: "id, name, city, country, countryCode",
      journeys: "id, date, mode, originPlaceId, destinationPlaceId, status",
      placeVisits: "id, placeId, date, visitType",
      preferences: "id",
    });

    // Version 2 reserved for future additive fields (e.g. demoDataLoaded flag on preferences)
    this.version(2)
      .stores({
        places: "id, name, city, country, countryCode, updatedAt",
        journeys: "id, date, mode, originPlaceId, destinationPlaceId, status, updatedAt",
        placeVisits: "id, placeId, date, visitType",
        preferences: "id",
      })
      .upgrade(async (tx) => {
        const prefs = await tx.table("preferences").get("default");
        if (prefs && prefs.demoDataLoaded === undefined) {
          await tx.table("preferences").put({ ...prefs, demoDataLoaded: false });
        }
      });
  }
}

export const db = new MilepostDatabase();

