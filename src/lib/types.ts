export type ServiceId = "damsky-strih" | "farbenie" | "pansky-strih" | "styling";

export type BookingStatus = "pending" | "confirmed" | "cancelled";

export interface Service {
  id: ServiceId;
  name: string;
  description: string;
  price: number;
  duration: number; // minutes
}

export interface Booking {
  id: string;
  serviceId: ServiceId;
  /** Price snapshot at the moment of booking */
  price: number;
  /** YYYY-MM-DD (local) */
  date: string;
  /** HH:MM */
  time: string;
  name: string;
  email: string;
  phone: string;
  note?: string;
  status: BookingStatus;
  createdAt: string;
}

export type NewBookingInput = Pick<
  Booking,
  "serviceId" | "date" | "time" | "name" | "email" | "phone" | "note"
>;
