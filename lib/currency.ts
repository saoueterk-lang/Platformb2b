import { Currency } from '../types/flight';

// Taux de conversion de référence pour la billetterie
export const EXCHANGE_RATES: Record<Currency, number> = {
  DZD: 1,
  EUR: 150, // 1 EUR = ~150 DA
  USD: 138, // 1 USD = ~138 DA
};

export function convertPrice(amountDZD: number, currency: Currency): number {
  if (currency === 'DZD') return Math.round(amountDZD);
  return Math.round((amountDZD / EXCHANGE_RATES[currency]) * 10) / 10;
}

export function formatPrice(amountDZD: number, currency: Currency): string {
  if (currency === 'DZD') {
    return `${Math.round(amountDZD).toLocaleString('fr-DZ')} DA`;
  }
  const val = convertPrice(amountDZD, currency);
  if (currency === 'EUR') {
    return `${val.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 1 })} €`;
  }
  return `$${val.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 1 })}`;
}
