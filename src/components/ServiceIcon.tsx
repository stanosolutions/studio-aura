import { Droplets, Scissors, ScissorsLineDashed, Wind, type LucideProps } from "lucide-react";
import type { ServiceId } from "@/lib/types";

const ICONS: Record<ServiceId, React.ComponentType<LucideProps>> = {
  "damsky-strih": Scissors,
  farbenie: Droplets,
  "pansky-strih": ScissorsLineDashed,
  styling: Wind,
};

export function ServiceIcon({ id, ...props }: { id: ServiceId } & LucideProps) {
  const Icon = ICONS[id];
  return <Icon aria-hidden="true" {...props} />;
}
