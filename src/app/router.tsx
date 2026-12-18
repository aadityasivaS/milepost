import { createBrowserRouter } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { OverviewPage } from "@/features/overview/OverviewPage";
import { AtlasPage } from "@/features/atlas/AtlasPage";
import { JournalPage } from "@/features/journal/JournalPage";
import { JourneyDetailPage } from "@/features/journeys/JourneyDetailPage";
import { PlacesPage } from "@/features/places/PlacesPage";
import { StatisticsPage } from "@/features/statistics/StatisticsPage";
import { WrappedPage } from "@/features/wrapped/WrappedPage";
import { SettingsPage } from "@/features/settings/SettingsPage";

function withShell(element: React.ReactNode) {
  return <AppShell>{element}</AppShell>;
}

export const router = createBrowserRouter([
  { path: "/", element: withShell(<OverviewPage />) },
  { path: "/atlas", element: withShell(<AtlasPage />) },
  { path: "/journal", element: withShell(<JournalPage />) },
  { path: "/journal/:id", element: withShell(<JourneyDetailPage />) },
  { path: "/places", element: withShell(<PlacesPage />) },
  { path: "/statistics", element: withShell(<StatisticsPage />) },
  { path: "/wrapped", element: withShell(<WrappedPage />) },
  { path: "/settings", element: withShell(<SettingsPage />) },
]);

