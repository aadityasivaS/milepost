import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { MilepostDatabase } from "@/data/database";
import { DexieArchiveRepository } from "@/data/repositories/archiveRepository";
import { journeySchema } from "@/domain/schemas";

describe("DexieArchiveRepository", () => {
  let db: MilepostDatabase;
  let repo: DexieArchiveRepository;

  beforeEach(async () => {
    db = new MilepostDatabase(`test_milepost_${Math.random().toString(36).slice(2)}`);
    repo = new DexieArchiveRepository(db);
  });

  it("reuses existing places instead of duplicating by name", async () => {
    const p1 = await repo.findOrCreatePlace("Mumbai");
    const p2 = await repo.findOrCreatePlace("  mumbai  ");
    expect(p1.id).toBe(p2.id);
    const all = await repo.getAllPlaces();
    expect(all).toHaveLength(1);
  });

  it("prevents deleting a place referenced by a journey", async () => {
    const bom = await repo.findOrCreatePlace("Mumbai");
    const del = await repo.findOrCreatePlace("Delhi");
    const now = new Date().toISOString();
    await repo.saveJourney({
      id: "j_ref",
      date: "2026-02-01",
      mode: "flight",
      originPlaceId: bom.id,
      destinationPlaceId: del.id,
      status: "completed",
      createdAt: now,
      updatedAt: now,
    });

    const result = await repo.deletePlace(bom.id);
    expect(result.deleted).toBe(false);
    expect(result.reason).toContain("1 journey");
  });

  it("preserves geek metadata across preference toggles", async () => {
    await repo.savePreferences({ geekMode: true });
    const bom = await repo.findOrCreatePlace("Mumbai");
    const del = await repo.findOrCreatePlace("Delhi");
    const now = new Date().toISOString();

    await repo.saveJourney({
      id: "j_geek",
      date: "2026-04-01",
      mode: "flight",
      originPlaceId: bom.id,
      destinationPlaceId: del.id,
      status: "completed",
      geekDetails: {
        airline: "IndiGo",
        aircraftType: "A321neo",
        seat: "12F",
      },
      createdAt: now,
      updatedAt: now,
    });

    await repo.savePreferences({ geekMode: false });
    const prefs = await repo.getPreferences();
    expect(prefs.geekMode).toBe(false);

    const journeys = await repo.getAllJourneys();
    expect(journeys[0].geekDetails).toEqual({
      airline: "IndiGo",
      aircraftType: "A321neo",
      seat: "12F",
    });
  });

  it("rejects malformed backup JSON without corrupting existing data", async () => {
    const bom = await repo.findOrCreatePlace("Mumbai");
    await expect(
      repo.importArchive({ app: "wrong", bad: true }, "replace")
    ).rejects.toThrow();
    const places = await repo.getAllPlaces();
    expect(places.map((p) => p.id)).toEqual([bom.id]);
  });

  it("rejects invalid dates and negative distances", () => {
    const now = new Date().toISOString();
    expect(() =>
      journeySchema.parse({
        id: "bad1",
        date: "2026-02-31",
        mode: "flight",
        originPlaceId: "a",
        destinationPlaceId: "b",
        status: "completed",
        createdAt: now,
        updatedAt: now,
      })
    ).toThrow();

    expect(() =>
      journeySchema.parse({
        id: "bad2",
        date: "2026-02-10",
        mode: "flight",
        originPlaceId: "a",
        destinationPlaceId: "b",
        status: "completed",
        distanceKm: -100,
        createdAt: now,
        updatedAt: now,
      })
    ).toThrow();
  });
});

