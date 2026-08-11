import { Agency } from '../types/flight';

export const AGENCIES: Agency[] = [
  {
    id: 'agency-1',
    name: 'Sahara Tours & Voyages',
    code: 'AG-SAHARA-01',
    creditBalanceDZD: 2500000,
    creditLimitDZD: 5000000,
    contactPerson: 'Karim Benali',
    email: 'contact@saharatours-dz.com',
    phone: '+213 550 12 34 56',
    address: '14 Boulevard Didouche Mourad, Alger-Centre, Algérie',
    verified: true,
    defaultMarkupType: 'FIXED',
    defaultMarkupValue: 3000, // +3 000 DA par billet
    airlineMarkups: {
      AH: { type: 'FIXED', value: 2500 }, // +2 500 DA sur Air Algérie
      TK: { type: 'FIXED', value: 3500 }, // +3 500 DA sur Turkish Airlines
      EK: { type: 'FIXED', value: 5000 }, // +5 000 DA sur Emirates
      SV: { type: 'FIXED', value: 4000 }, // +4 000 DA sur Saudia
    },
  },
  {
    id: 'agency-2',
    name: 'Al-Quds Travel & Omra',
    code: 'AG-ALQUDS-02',
    creditBalanceDZD: 4200000,
    creditLimitDZD: 10000000,
    contactPerson: 'Fouad Mansouri',
    email: 'reservation@alquds-travel.dz',
    phone: '+213 770 88 99 00',
    address: '28 Avenue Emir Abdelkader, Oran, Algérie',
    verified: true,
    defaultMarkupType: 'FIXED',
    defaultMarkupValue: 3500,
    airlineMarkups: {
      SV: { type: 'FIXED', value: 3000 },
      AH: { type: 'FIXED', value: 2000 },
    },
  },
  {
    id: 'agency-3',
    name: 'El-Djazair International Voyages',
    code: 'AG-ELDJAZAIR-03',
    creditBalanceDZD: 850000,
    creditLimitDZD: 2000000,
    contactPerson: 'Samira Haddad',
    email: 'info@eldjazair-voyages.com',
    phone: '+213 661 45 67 89',
    address: '05 Place des Martyrs, Constantine, Algérie',
    verified: true,
    defaultMarkupType: 'PERCENT',
    defaultMarkupValue: 6, // 6% de marge
    airlineMarkups: {},
  },
];

export function getAgencyById(id: string): Agency | undefined {
  return AGENCIES.find((a) => a.id === id || a.code === id);
}
