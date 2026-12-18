import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { MotionConfig } from "motion/react";
import { toast } from "@/components/liquid-glass/glass-toast";
import { archiveRepository, DEFAULT_PREFERENCES } from "@/data/repositories/archiveRepository";
import { buildDemoArchive } from "@/data/demoData";
import {
  getAnnualSummary,
  getAvailableYears,
  type AnnualSummary,
} from "@/domain/calculations/statistics";
import type {
  ArchiveBackup,
  Journey,
  Place,
  PlaceVisit,
  UserPreferences,
  VisitType,
} from "@/domain/types";

export type ToastMessage = {
  id: string;
  text: string;
  tone: "default" | "success" | "error";
};

type ArchiveContextValue = {
  ready: boolean;
  places: Place[];
  placeMap: Map<string, Place>;
  journeys: Journey[];
  placeVisits: PlaceVisit[];
  preferences: UserPreferences;
  availableYears: number[];
  selectedYear: number;
  geekMode: boolean;
  annualSummary: AnnualSummary;
  allTimeSummary: AnnualSummary;

  addJourneyOpen: boolean;
  editingJourney: Journey | null;
  openAddJourney: (journey?: Journey | null) => void;
  closeAddJourney: () => void;

  mapSelectedPlaceId: string | null;
  setMapSelectedPlaceId: (id: string | null) => void;
  mapFocusPlaceId: string | null;
  setMapFocusPlaceId: (id: string | null) => void;
  mapSelectedJourneyId: string | null;
  setMapSelectedJourneyId: (id: string | null) => void;

  setGeekMode: (enabled: boolean) => Promise<void>;
  setSelectedYear: (year: number) => Promise<void>;

  refresh: () => Promise<void>;
  saveJourney: (journey: Journey) => Promise<Journey>;
  deleteJourney: (journeyId: string) => Promise<void>;
  findOrCreatePlace: (name: string, extra?: Partial<Place>) => Promise<Place>;
  savePlace: (place: Place) => Promise<Place>;
  deletePlace: (placeId: string) => Promise<{ deleted: boolean; reason?: string }>;
  setPlaceVisitStatus: (
    placeId: string,
    visitType: VisitType,
    date?: string,
    notes?: string
  ) => Promise<PlaceVisit>;
  removePlaceVisit: (visitId: string) => Promise<void>;

  loadDemoArchive: () => Promise<void>;
  exportArchive: () => Promise<ArchiveBackup>;
  importArchive: (raw: unknown, mode?: "replace" | "merge") => Promise<ArchiveBackup>;
  clearAllData: () => Promise<void>;

  showToast: (text: string, tone?: "default" | "success" | "error") => void;
};

const ArchiveContext = createContext<ArchiveContextValue | null>(null);

export function AppProviders({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [places, setPlaces] = useState<Place[]>([]);
  const [journeys, setJourneys] = useState<Journey[]>([]);
  const [placeVisits, setPlaceVisits] = useState<PlaceVisit[]>([]);
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [addJourneyOpen, setAddJourneyOpen] = useState(false);
  const [editingJourney, setEditingJourney] = useState<Journey | null>(null);
  const [mapSelectedPlaceId, setMapSelectedPlaceId] = useState<string | null>(null);
  const [mapFocusPlaceId, setMapFocusPlaceId] = useState<string | null>(null);
  const [mapSelectedJourneyId, setMapSelectedJourneyId] = useState<string | null>(null);

  const showToast = useCallback(
    (text: string, tone: "default" | "success" | "error" = "default") => {
      if (tone === "error") toast.error({ title: text });
      else if (tone === "success") toast.success({ title: text });
      else toast.info({ title: text });
    },
    []
  );

  const refresh = useCallback(async () => {
    const [p, j, v, pref] = await Promise.all([
      archiveRepository.getAllPlaces(),
      archiveRepository.getAllJourneys(),
      archiveRepository.getAllPlaceVisits(),
      archiveRepository.getPreferences(),
    ]);
    setPlaces(p);
    setJourneys(j);
    setPlaceVisits(v);
    setPreferences(pref);
    setReady(true);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const placeMap = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);

  const availableYears = useMemo(() => getAvailableYears(journeys), [journeys]);

  const selectedYear = preferences.selectedYear;
  const geekMode = preferences.geekMode;

  const annualSummary = useMemo(
    () => getAnnualSummary(journeys, places, placeVisits, selectedYear),
    [journeys, places, placeVisits, selectedYear]
  );

  const allTimeSummary = useMemo(
    () => getAnnualSummary(journeys, places, placeVisits, "all"),
    [journeys, places, placeVisits]
  );

  const setGeekMode = useCallback(async (enabled: boolean) => {
    const next = await archiveRepository.savePreferences({ geekMode: enabled });
    setPreferences(next);
  }, []);

  const setSelectedYear = useCallback(async (year: number) => {
    const next = await archiveRepository.savePreferences({ selectedYear: year });
    setPreferences(next);
  }, []);

  const openAddJourney = useCallback((journey?: Journey | null) => {
    setEditingJourney(journey ?? null);
    setAddJourneyOpen(true);
  }, []);

  const closeAddJourney = useCallback(() => {
    setAddJourneyOpen(false);
    setEditingJourney(null);
  }, []);

  const saveJourney = useCallback(
    async (journey: Journey) => {
      const saved = await archiveRepository.saveJourney(journey);
      await refresh();
      return saved;
    },
    [refresh]
  );

  const deleteJourney = useCallback(
    async (journeyId: string) => {
      await archiveRepository.deleteJourney(journeyId);
      await refresh();
      showToast("Journey removed from your archive.", "default");
    },
    [refresh, showToast]
  );

  const findOrCreatePlace = useCallback(
    async (name: string, extra?: Partial<Place>) => {
      const saved = await archiveRepository.findOrCreatePlace(name, extra);
      const all = await archiveRepository.getAllPlaces();
      setPlaces(all);
      return saved;
    },
    []
  );

  const savePlace = useCallback(
    async (place: Place) => {
      const saved = await archiveRepository.savePlace(place);
      await refresh();
      return saved;
    },
    [refresh]
  );

  const deletePlace = useCallback(
    async (placeId: string) => {
      const result = await archiveRepository.deletePlace(placeId);
      if (result.deleted) {
        await refresh();
        showToast("Place removed.", "default");
      }
      return result;
    },
    [refresh, showToast]
  );

  const setPlaceVisitStatus = useCallback(
    async (
      placeId: string,
      visitType: VisitType,
      date?: string,
      notes?: string
    ) => {
      const saved = await archiveRepository.upsertPlaceVisitStatus(
        placeId,
        visitType,
        date,
        notes
      );
      await refresh();
      return saved;
    },
    [refresh]
  );

  const removePlaceVisit = useCallback(
    async (visitId: string) => {
      await archiveRepository.deletePlaceVisit(visitId);
      await refresh();
    },
    [refresh]
  );

  const loadDemoArchive = useCallback(async () => {
    const demo = buildDemoArchive(selectedYear);
    await archiveRepository.importArchive(demo, "replace");
    await refresh();
    showToast("Example archive loaded (18 fictional journeys).", "success");
  }, [refresh, selectedYear, showToast]);

  const exportArchive = useCallback(() => archiveRepository.exportArchive(), []);

  const importArchive = useCallback(
    async (raw: unknown, mode: "replace" | "merge" = "replace") => {
      const imported = await archiveRepository.importArchive(raw, mode);
      await refresh();
      return imported;
    },
    [refresh]
  );

  const clearAllData = useCallback(async () => {
    await archiveRepository.clearAllData();
    await refresh();
    showToast("All local travel data cleared.", "default");
  }, [refresh, showToast]);

  const value: ArchiveContextValue = {
    ready,
    places,
    placeMap,
    journeys,
    placeVisits,
    preferences,
    availableYears,
    selectedYear,
    geekMode,
    annualSummary,
    allTimeSummary,
    addJourneyOpen,
    editingJourney,
    openAddJourney,
    closeAddJourney,
    mapSelectedPlaceId,
    setMapSelectedPlaceId,
    mapFocusPlaceId,
    setMapFocusPlaceId,
    mapSelectedJourneyId,
    setMapSelectedJourneyId,
    setGeekMode,
    setSelectedYear,
    refresh,
    saveJourney,
    deleteJourney,
    findOrCreatePlace,
    savePlace,
    deletePlace,
    setPlaceVisitStatus,
    removePlaceVisit,
    loadDemoArchive,
    exportArchive,
    importArchive,
    clearAllData,
    showToast,
  };

  return (
    <MotionConfig reducedMotion="user">
      <ArchiveContext.Provider value={value}>{children}</ArchiveContext.Provider>
    </MotionConfig>
  );
}

export function useArchive(): ArchiveContextValue {
  const ctx = useContext(ArchiveContext);
  if (!ctx) throw new Error("useArchive must be used inside AppProviders");
  return ctx;
}

