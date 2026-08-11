export type Currency = 'DZD' | 'EUR' | 'USD';

export type PortalMode = 'B2C' | 'B2B' | 'ADMIN';

export interface Airport {
  code: string;
  name: string;
  city: string;
  country: string;
  isAlgerian: boolean;
  region?: 'Alger' | 'Ouest' | 'Est' | 'Sud' | 'Europe' | 'Moyen-Orient' | 'Amérique' | 'Afrique';
  popular?: boolean;
}

export interface Airline {
  code: string;
  name: string;
  logoColor: string;
  bgHex: string;
  country: string;
  isAlgerian?: boolean;
  popular?: boolean;
}

export type FareClass = 'ECONOMY_BASIC' | 'ECONOMY_FLEX' | 'BUSINESS' | 'FIRST';

export interface FareDetail {
  className: FareClass;
  label: string;
  priceMultiplier: number; // e.g. 1.0, 1.25, 2.2, 3.5
  baggageChecked: string;
  baggageCabin: string;
  refundable: boolean;
  changeable: boolean;
  loungeAccess?: boolean;
}

export interface Flight {
  id: string;
  airlineCode: string;
  flightNumber: string;
  aircraft: string;
  originCode: string;
  destinationCode: string;
  departureTime: string; // HH:mm
  arrivalTime: string;   // HH:mm
  durationMinutes: number;
  stops: number; // 0 = Direct, 1 = 1 escale
  stopAirportCode?: string;
  stopDurationMinutes?: number;
  baggageChecked: string;
  baggageCabin: string;
  isRefundable: boolean;
  isChangeable: boolean;
  netPriceDZD: number;     // Tarif NET B2B exclusif Agences
  publicPriceDZD: number;  // Tarif Public B2C recommandé
  seatsAvailable: number;
  tags?: string[]; // e.g. ["Direct", "Spécial Omra", "Promo Algérie", "Meilleur Prix"]
  daysOfWeek: number[]; // 0=Sun .. 6=Sat
}

export interface Agency {
  id: string;
  name: string;
  code: string; // e.g. "AG-SAHARA-01"
  creditBalanceDZD: number;
  creditLimitDZD: number;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  verified: boolean;
  defaultMarkupType: 'FIXED' | 'PERCENT';
  defaultMarkupValue: number; // e.g. 3000 DZD or 5%
  airlineMarkups: {
    [airlineCode: string]: {
      type: 'FIXED' | 'PERCENT';
      value: number;
    };
  };
}

export interface Passenger {
  id: string;
  type: 'ADULT' | 'CHILD' | 'INFANT';
  firstName: string;
  lastName: string;
  passportNumber: string;
  birthDate: string;
  nationality: string;
  seatNumber?: string;
  extraBaggage?: boolean;
}

export interface Booking {
  pnr: string; // e.g. "DZA89X"
  status: 'TICKETED' | 'HOLD' | 'CANCELLED' | 'REISSUED';
  createdAt: string; // ISO timestamp
  timeLimit?: string; // ISO timestamp for HOLD bookings
  portalType: 'B2C' | 'B2B';
  agencyId?: string;
  agencyName?: string;
  flightId: string;
  flight: Flight;
  departureDate: string; // YYYY-MM-DD
  returnDate?: string;   // YYYY-MM-DD (if roundtrip)
  isRoundTrip: boolean;
  passengers: Passenger[];
  selectedClass: FareClass;
  netTotalDZD: number;
  markupTotalDZD: number;
  sellTotalDZD: number;
  currency: Currency;
  paymentMethod: string;
  eTicketNumber?: string;
  contactEmail: string;
  contactPhone: string;
}

export interface SearchQuery {
  originCode: string;
  destinationCode: string;
  departureDate: string; // YYYY-MM-DD
  returnDate?: string;   // YYYY-MM-DD
  tripType: 'ROUND_TRIP' | 'ONE_WAY' | 'MULTI_CITY';
  adults: number;
  children: number;
  infants: number;
  cabinClass: FareClass;
  directOnly: boolean;
}
