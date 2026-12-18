import { lazy, Suspense, useState } from "react";
import { GlassSlideToConfirm } from "@/components/liquid-glass";

const ENTRY_KEY = "milepost:entered";
const AppRoutes = lazy(() =>
  import("@/app/AppRoutes").then((module) => ({ default: module.AppRoutes }))
);

export function App() {
  const [entered, setEntered] = useState(() => {
    try {
      return window.localStorage.getItem(ENTRY_KEY) === "true";
    } catch {
      return false;
    }
  });

  const enterSite = () => {
    try {
      window.localStorage.setItem(ENTRY_KEY, "true");
    } catch {
      // The current visit can still continue when browser storage is unavailable.
    }
    setEntered(true);
  };

  if (!entered) {
    return (
      <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-[#060A14] px-5 text-[#F0F4F8]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_42%,rgba(51,65,149,0.28),transparent_56%),linear-gradient(145deg,rgba(6,10,20,0)_35%,rgba(198,235,190,0.06)_100%)]"
        />
        <section className="relative z-10 w-full max-w-lg text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#95B2B0]">
            MILEPOST · TRAVEL YEARBOOK
          </p>
          <h1 className="mt-5 font-editorial text-5xl font-normal leading-tight text-[#F0F4F8] sm:text-6xl">
            Your next story starts here.
          </h1>
          <p className="mx-auto mt-4 max-w-sm text-sm leading-relaxed text-[#95B2B0]">
            Keep the places, routes, and little details that make a journey yours.
          </p>
          <div className="mx-auto mt-9 w-full max-w-sm">
            <GlassSlideToConfirm
              size="md"
              fillClassName="bg-[#334195] text-white"
              pendingLabel="Opening"
              successLabel="Welcome"
              onConfirm={enterSite}
            >
              Slide into your yearbook
            </GlassSlideToConfirm>
          </div>
        </section>
      </main>
    );
  }

  return (
    <Suspense fallback={<main className="min-h-dvh bg-[#060A14]" />}>
      <AppRoutes />
    </Suspense>
  );
}

