import { Car, Plane, Ship, TrainFront } from "lucide-react";
import type { TransportMode } from "@/domain/types";

export function ModeIcon({
  mode,
  className = "size-4",
}: {
  mode: TransportMode;
  className?: string;
}) {
  switch (mode) {
    case "flight":
      return <Plane className={className} strokeWidth={1.75} />;
    case "train":
      return <TrainFront className={className} strokeWidth={1.75} />;
    case "road_trip":
      return <Car className={className} strokeWidth={1.75} />;
    case "boat":
      return <Ship className={className} strokeWidth={1.75} />;
  }
}

