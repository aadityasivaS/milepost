import { db, type MilepostDatabase } from "@/data/database";
import { getTodayCalendarDate } from "@/domain/calculations/dates";
import { archiveBackupSchema, journeySchema, placeSchema, placeVisitSchema } from "@/domain/schemas";
import type {
  ArchiveBackup,
  Journey,
  Place,
  PlaceVisit,
  UserPreferences,
} from "@/domain/types";

export const DEFAULT_PREFERENCES: UserPreferences = {
  id: "default",
  geekMode: false,
  selectedYear: new Date().getFullYear(),
  theme: "light",
  demoDataLoaded: false,
};

export interface ArchiveRepository {
  getAllPlaces(): Promise<Place[]>;
  savePlace(place: Place): Promise<Place>;
  findOrCreatePlace(name: string, extra?: Partial<Place>): Promise<Place>;
  deletePlace(placeId: string): Promise<{ deleted: boolean; reason?: string }>;

  getAllJourneys(): Promise<Journey[]>;
  saveJourney(journey: Journey): Promise<Journey>;
  deleteJourney(journeyId: string): Promise<void>;

  getAllPlaceVisits(): Promise<PlaceVisit[]>;
  savePlaceVisit(visit: PlaceVisit): Promise<PlaceVisit>;
  upsertPlaceVisitStatus(
    placeId: string,
    visitType: PlaceVisit["visitType"],
    date?: string,
    notes?: string
  ): Promise<PlaceVisit>;
  deletePlaceVisit(visitId: string): Promise<void>;

  getPreferences(): Promise<UserPreferences>;
  savePreferences(prefs: Partial<UserPreferences>): Promise<UserPreferences>;

  exportArchive(): Promise<ArchiveBackup>;
  importArchive(raw: unknown, mode?: "replace" | "merge"): Promise<ArchiveBackup>;
  clearAllData(): Promise<void>;
}

function normalizePlaceName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

export function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export class DexieArchiveRepository implements ArchiveRepository {
  constructor(private readonly database: MilepostDatabase = db) {}

  async getAllPlaces(): Promise<Place[]> {
    return this.database.places.orderBy("name").toArray();
  }

  async savePlace(place: Place): Promise<Place> {
    const validated = placeSchema.parse(place);
    await this.database.places.put(validated);
    return validated;
  }

  async findOrCreatePlace(name: string, extra?: Partial<Place>): Promise<Place> {
    const trimmed = name.trim();
    const norm = normalizePlaceName(trimmed);
    const existing = await this.database.places.toArray();
    const match = existing.find((p) => normalizePlaceName(p.name) === norm);
    const now = new Date().toISOString();

    if (match) {
      // Only enrich missing optional metadata if explicitly provided
      const shouldUpdate =
        (extra?.latitude !== undefined && match.latitude === undefined) ||
        (extra?.longitude !== undefined && match.longitude === undefined) ||
        (extra?.country && !match.country) ||
        (extra?.city && !match.city);

      if (shouldUpdate) {
        const updated: Place = {
          ...match,
          city: match.city ?? extra?.city,
          region: match.region ?? extra?.region,
          country: match.country ?? extra?.country,
          countryCode: match.countryCode ?? extra?.countryCode,
          latitude: match.latitude ?? extra?.latitude,
          longitude: match.longitude ?? extra?.longitude,
          updatedAt: now,
        };
        return this.savePlace(updated);
      }
      return match;
    }

    const created: Place = {
      id: createId("plc"),
      name: trimmed,
      city: extra?.city?.trim() || undefined,
      region: extra?.region?.trim() || undefined,
      country: extra?.country?.trim() || undefined,
      countryCode: extra?.countryCode?.trim() || undefined,
      latitude: extra?.latitude,
      longitude: extra?.longitude,
      createdAt: now,
      updatedAt: now,
    };
    return this.savePlace(created);
  }

  async deletePlace(placeId: string): Promise<{ deleted: boolean; reason?: string }> {
    const referencingCount = await this.database.journeys
      .filter((j) => j.originPlaceId === placeId || j.destinationPlaceId === placeId)
      .count();

    if (referencingCount > 0) {
      return {
        deleted: false,
        reason: `This place is used by ${referencingCount} ${referencingCount === 1 ? "journey" : "journeys"}. Delete or reassign those journeys first.`,
      };
    }

    await this.database.transaction("rw", [this.database.places, this.database.placeVisits], async () => {
      await this.database.placeVisits.where("placeId").equals(placeId).delete();
      await this.database.places.delete(placeId);
    });

    return { deleted: true };
  }

  async getAllJourneys(): Promise<Journey[]> {
    const rows = await this.database.journeys.toArray();
    return rows.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }

  async saveJourney(journey: Journey): Promise<Journey> {
    const validated = journeySchema.parse(journey);
    await this.database.journeys.put(validated);
    return validated;
  }

  async deleteJourney(journeyId: string): Promise<void> {
    await this.database.journeys.delete(journeyId);
  }

  async getAllPlaceVisits(): Promise<PlaceVisit[]> {
    return this.database.placeVisits.toArray();
  }

  async savePlaceVisit(visit: PlaceVisit): Promise<PlaceVisit> {
    const validated = placeVisitSchema.parse(visit);
    await this.database.placeVisits.put(validated);
    return validated;
  }

  async upsertPlaceVisitStatus(
    placeId: string,
    visitType: PlaceVisit["visitType"],
    date = getTodayCalendarDate(),
    notes?: string
  ): Promise<PlaceVisit> {
    const existing = await this.database.placeVisits
      .where("placeId")
      .equals(placeId)
      .toArray();

    if (existing.length > 0) {
      const primary = existing[0];
      const updated: PlaceVisit = {
        ...primary,
        visitType,
        date: primary.date || date,
        notes: notes !== undefined ? notes : primary.notes,
      };
      return this.savePlaceVisit(updated);
    }

    const created: PlaceVisit = {
      id: createId("vis"),
      placeId,
      date,
      visitType,
      notes,
    };
    return this.savePlaceVisit(created);
  }

  async deletePlaceVisit(visitId: string): Promise<void> {
    await this.database.placeVisits.delete(visitId);
  }

  async getPreferences(): Promise<UserPreferences> {
    const prefs = await this.database.preferences.get("default");
    if (!prefs) {
      await this.database.preferences.put(DEFAULT_PREFERENCES);
      return { ...DEFAULT_PREFERENCES };
    }
    return { ...DEFAULT_PREFERENCES, ...prefs };
  }

  async savePreferences(partial: Partial<UserPreferences>): Promise<UserPreferences> {
    const current = await this.getPreferences();
    const next: UserPreferences = {
      ...current,
      ...partial,
      id: "default",
      theme: "light",
    };
    await this.database.preferences.put(next);
    return next;
  }

  async exportArchive(): Promise<ArchiveBackup> {
    const [places, journeys, placeVisits, preferences] = await Promise.all([
      this.getAllPlaces(),
      this.getAllJourneys(),
      this.getAllPlaceVisits(),
      this.getPreferences(),
    ]);

    return {
      schemaVersion: 2,
      app: "milepost",
      exportedAt: new Date().toISOString(),
      places,
      journeys,
      placeVisits,
      preferences: {
        geekMode: preferences.geekMode,
        selectedYear: preferences.selectedYear,
        theme: "light",
        demoDataLoaded: preferences.demoDataLoaded,
      },
    };
  }

  async importArchive(raw: unknown, mode: "replace" | "merge" = "replace"): Promise<ArchiveBackup> {
    const parsed = archiveBackupSchema.parse(raw);

    // Ensure referential integrity before touching the database
    const placeIds = new Set(parsed.places.map((p) => p.id));
    if (mode === "merge") {
      const existingPlaces = await this.database.places.toArray();
      for (const p of existingPlaces) placeIds.add(p.id);
    }

    for (const j of parsed.journeys) {
      if (!placeIds.has(j.originPlaceId) || !placeIds.has(j.destinationPlaceId)) {
        throw new Error(
          `Import rejected: journey "${j.id}" references a missing place ID.`
        );
      }
    }

    for (const v of parsed.placeVisits) {
      if (!placeIds.has(v.placeId)) {
        throw new Error(
          `Import rejected: place visit "${v.id}" references a missing place ID.`
        );
      }
    }

    await this.database.transaction(
      "rw",
      [
        this.database.places,
        this.database.journeys,
        this.database.placeVisits,
        this.database.preferences,
      ],
      async () => {
        if (mode === "replace") {
          await Promise.all([
            this.database.places.clear(),
            this.database.journeys.clear(),
            this.database.placeVisits.clear(),
          ]);
        }

        if (parsed.places.length > 0) await this.database.places.bulkPut(parsed.places);
        if (parsed.journeys.length > 0) await this.database.journeys.bulkPut(parsed.journeys);
        if (parsed.placeVisits.length > 0) {
          await this.database.placeVisits.bulkPut(parsed.placeVisits);
        }

        if (parsed.preferences) {
          const current = (await this.database.preferences.get("default")) ?? DEFAULT_PREFERENCES;
          await this.database.preferences.put({
            ...current,
            ...parsed.preferences,
            id: "default",
            theme: "light",
          });
        }
      }
    );

    return parsed;
  }

  async clearAllData(): Promise<void> {
    await this.database.transaction(
      "rw",
      [
        this.database.places,
        this.database.journeys,
        this.database.placeVisits,
        this.database.preferences,
      ],
      async () => {
        await Promise.all([
          this.database.places.clear(),
          this.database.journeys.clear(),
          this.database.placeVisits.clear(),
        ]);
        await this.database.preferences.put({
          ...DEFAULT_PREFERENCES,
          selectedYear: new Date().getFullYear(),
          demoDataLoaded: false,
        });
      }
    );
  }
}

export const archiveRepository: ArchiveRepository = new DexieArchiveRepository();

