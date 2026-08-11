import { Airline } from '../types/flight';

export const AIRLINES: Airline[] = [
  {
    code: 'AH',
    name: 'Air Algérie',
    logoColor: '#e11d48', // Red
    bgHex: '#fff1f2',
    country: 'Algérie',
    isAlgerian: true,
    popular: true,
  },
  {
    code: 'SF',
    name: 'Tassili Airlines',
    logoColor: '#0284c7', // Sky Blue
    bgHex: '#e0f2fe',
    country: 'Algérie',
    isAlgerian: true,
    popular: true,
  },
  {
    code: 'AF',
    name: 'Air France',
    logoColor: '#1d4ed8', // Royal Blue
    bgHex: '#eff6ff',
    country: 'France',
    popular: true,
  },
  {
    code: 'TO',
    name: 'Transavia France',
    logoColor: '#16a34a', // Emerald Green
    bgHex: '#f0fdf4',
    country: 'France',
    popular: true,
  },
  {
    code: 'TK',
    name: 'Turkish Airlines',
    logoColor: '#dc2626', // Turkish Red
    bgHex: '#fef2f2',
    country: 'Turquie',
    popular: true,
  },
  {
    code: 'EK',
    name: 'Emirates',
    logoColor: '#b91c1c', // Crimson
    bgHex: '#fff1f2',
    country: 'Émirats Arabes Unis',
    popular: true,
  },
  {
    code: 'QR',
    name: 'Qatar Airways',
    logoColor: '#701a75', // Burgundy / Maroon
    bgHex: '#fdf4ff',
    country: 'Qatar',
    popular: true,
  },
  {
    code: 'SV',
    name: 'Saudia',
    logoColor: '#047857', // Deep Saudi Green
    bgHex: '#ecfdf5',
    country: 'Arabie Saoudite',
    popular: true,
  },
  {
    code: 'VY',
    name: 'Vueling Airlines',
    logoColor: '#eab308', // Yellow/Gold
    bgHex: '#fefce8',
    country: 'Espagne',
    popular: true,
  },
  {
    code: 'TU',
    name: 'Tunisair',
    logoColor: '#b91c1c', // Red
    bgHex: '#fef2f2',
    country: 'Tunisie',
    popular: false,
  },
  {
    code: 'MS',
    name: 'EgyptAir',
    logoColor: '#1e40af', // Blue
    bgHex: '#eff6ff',
    country: 'Égypte',
    popular: false,
  },
  {
    code: 'LH',
    name: 'Lufthansa',
    logoColor: '#1e293b', // Navy
    bgHex: '#f8fafc',
    country: 'Allemagne',
    popular: false,
  },
  {
    code: 'PC',
    name: 'Pegasus Airlines',
    logoColor: '#f59e0b', // Amber
    bgHex: '#fffbeb',
    country: 'Turquie',
    popular: false,
  },
  {
    code: 'BA',
    name: 'British Airways',
    logoColor: '#1e3a8a', // Dark Blue
    bgHex: '#eff6ff',
    country: 'Royaume-Uni',
    popular: false,
  },
];

export function getAirlineByCode(code: string): Airline | undefined {
  return AIRLINES.find((a) => a.code.toUpperCase() === code.toUpperCase());
}
