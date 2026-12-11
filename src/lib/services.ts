import type { Service, ServiceId } from "./types";

export const SERVICES: Service[] = [
  {
    id: "damsky-strih",
    name: "Dámsky strih",
    description: "Konzultácia, umytie, strih a jemné dofúkanie.",
    price: 30,
    duration: 60,
  },
  {
    id: "farbenie",
    name: "Farbenie vlasov",
    description: "Celoplošné farbenie s ošetrujúcou kúrou.",
    price: 65,
    duration: 120,
  },
  {
    id: "pansky-strih",
    name: "Pánsky strih",
    description: "Strih nožnicami alebo strojčekom, úprava kontúr.",
    price: 20,
    duration: 30,
  },
  {
    id: "styling",
    name: "Styling",
    description: "Fúkaná, vlny alebo účes na špeciálnu príležitosť.",
    price: 25,
    duration: 45,
  },
];

export function getService(id: ServiceId): Service {
  return SERVICES.find((s) => s.id === id) ?? SERVICES[0];
}

export function formatPrice(value: number): string {
  return `${value.toLocaleString("sk-SK")} €`;
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h && m) return `${h} h ${m} min`;
  if (h) return `${h} h`;
  return `${m} min`;
}
