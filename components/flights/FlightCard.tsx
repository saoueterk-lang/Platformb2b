'use client';

import React, { useState } from 'react';
import { useApp } from '../../lib/context/AppContext';
import { Flight, FareClass } from '../../types/flight';
import { AirlineLogo } from '../common/AirlineLogo';
import { formatPrice } from '../../lib/currency';
import { getAirlineByCode } from '../../data/airlines';
import {
  Plane,
  Clock,
  Briefcase,
  Luggage,
  ShieldCheck,
  Building2,
  ArrowRight,
  CheckCircle2,
  CalendarDays,
  Coins,
} from 'lucide-react';

interface FlightCardProps {
  flight: Flight;
  onSelectBooking: (flight: Flight, selectedClass: FareClass, isHold?: boolean) => void;
}

export function FlightCard({ flight, onSelectBooking }: FlightCardProps) {
  const { portalMode, currency, activeAgency } = useApp();
  const [showCabinSelect, setShowCabinSelect] = useState(false);

  const airline = getAirlineByCode(flight.airlineCode);

  // Calculate duration display
  const hours = Math.floor(flight.durationMinutes / 60);
  const mins = flight.durationMinutes % 60;
  const durationStr = `${hours}h ${mins > 0 ? `${mins}m` : ''}`;

  // Calculate B2B Markup for this airline
  const getB2BMarkup = () => {
    const customMarkup = activeAgency.airlineMarkups[flight.airlineCode];
    if (customMarkup) {
      if (customMarkup.type === 'FIXED') return customMarkup.value;
      return Math.round((flight.netPriceDZD * customMarkup.value) / 100);
    }
    if (activeAgency.defaultMarkupType === 'FIXED') {
      return activeAgency.defaultMarkupValue;
    }
    return Math.round((flight.netPriceDZD * activeAgency.defaultMarkupValue) / 100);
  };

  const markupAmountDZD = getB2BMarkup();
  const b2bSellPriceDZD = flight.netPriceDZD + markupAmountDZD;

  const fareClasses: {
    code: FareClass;
    name: string;
    multiplier: number;
    baggage: string;
    refundable: boolean;
  }[] = [
    {
      code: 'ECONOMY_BASIC',
      name: 'Éco Basic',
      multiplier: 1.0,
      baggage: flight.baggageChecked,
      refundable: flight.isRefundable,
    },
    {
      code: 'ECONOMY_FLEX',
      name: 'Éco Flex',
      multiplier: 1.18,
      baggage: '2x23 kg en soute',
      refundable: true,
    },
    {
      code: 'BUSINESS',
      name: 'Affaires',
      multiplier: 2.1,
      baggage: '2x32 kg en soute + Salon',
      refundable: true,
    },
  ];

  return (
    <div className="bg-white rounded-3xl shadow-sm hover:shadow-lg border border-slate-200/80 transition-all duration-300 overflow-hidden">
      {/* Top Banner Tags */}
      {flight.tags && flight.tags.length > 0 && (
        <div className="px-5 pt-3 flex flex-wrap items-center gap-2">
          {flight.tags.map((tag, idx) => (
            <span
              key={idx}
              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                tag.includes('Omra') || tag.includes('Hajj')
                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                  : tag.includes('Direct')
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {tag}
            </span>
          ))}
          {flight.seatsAvailable <= 12 && (
            <span className="text-[11px] font-bold text-rose-600 bg-rose-50 px-2.5 py-0.5 rounded-full">
              Plus que {flight.seatsAvailable} sièges
            </span>
          )}
        </div>
      )}

      {/* Main Flight Info Row */}
      <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Airline & Flight Number */}
        <div className="md:col-span-3 flex items-center gap-3">
          <AirlineLogo code={flight.airlineCode} className="w-12 h-12 text-sm" />
          <div>
            <div className="font-extrabold text-slate-900 text-base leading-tight">
              {airline?.name || flight.airlineCode}
            </div>
            <div className="text-xs font-semibold text-slate-500">
              {flight.flightNumber} — <span className="text-slate-400">{flight.aircraft}</span>
            </div>
          </div>
        </div>

        {/* Itinerary Schedule */}
        <div className="md:col-span-5 flex items-center justify-between gap-4 px-2">
          {/* Origin */}
          <div className="text-left">
            <div className="font-black text-2xl text-slate-900 leading-none">
              {flight.departureTime}
            </div>
            <div className="font-extrabold text-sm text-slate-600 mt-1">
              {flight.originCode}
            </div>
          </div>

          {/* Duration & Stops Visual Line */}
          <div className="flex-1 flex flex-col items-center px-3">
            <div className="text-xs font-semibold text-slate-500 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>{durationStr}</span>
            </div>

            <div className="w-full flex items-center my-1">
              <div className="h-[2px] bg-slate-300 flex-1"></div>
              <Plane className="w-4 h-4 text-emerald-600 transform rotate-90 mx-1" />
              <div className="h-[2px] bg-slate-300 flex-1"></div>
            </div>

            {flight.stops === 0 ? (
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                Direct (Sans escale)
              </span>
            ) : (
              <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                1 escale ({flight.stopAirportCode})
              </span>
            )}
          </div>

          {/* Destination */}
          <div className="text-right">
            <div className="font-black text-2xl text-slate-900 leading-none">
              {flight.arrivalTime}
            </div>
            <div className="font-extrabold text-sm text-slate-600 mt-1">
              {flight.destinationCode}
            </div>
          </div>
        </div>

        {/* Baggage & Refundable Badges */}
        <div className="md:col-span-2 flex flex-col justify-center gap-1.5 text-xs text-slate-600">
          <div className="flex items-center gap-1.5">
            <Luggage className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-semibold">{flight.baggageChecked}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Briefcase className="w-4 h-4 text-slate-500 shrink-0" />
            <span className="text-slate-500">{flight.baggageCabin}</span>
          </div>
          {flight.isRefundable ? (
            <div className="flex items-center gap-1 text-emerald-700 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" /> Remboursable
            </div>
          ) : (
            <div className="text-slate-400 text-[11px]">Non remboursable basic</div>
          )}
        </div>

        {/* Price & Primary CTA */}
        <div className="md:col-span-2 text-right flex flex-col items-end justify-center border-t md:border-t-0 pt-4 md:pt-0 border-slate-100">
          {portalMode === 'B2B' ? (
            // B2B Mode: Show Net vs Sell Price badge
            <div className="text-right w-full">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Tarif Net Agence
              </div>
              <div className="font-extrabold text-lg text-slate-700 line-through">
                {formatPrice(flight.publicPriceDZD, currency)}
              </div>
              <div className="font-black text-2xl text-blue-600 leading-none my-1">
                {formatPrice(flight.netPriceDZD, currency)}
              </div>
              <div className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded inline-block mt-1">
                + Marge : {formatPrice(markupAmountDZD, currency)}
              </div>
            </div>
          ) : (
            // B2C Mode: Show Public Consumer Price
            <div className="text-right w-full">
              <div className="text-xs text-slate-400 font-semibold">À partir de</div>
              <div className="font-black text-2xl text-slate-900 leading-none">
                {formatPrice(flight.publicPriceDZD, currency)}
              </div>
              <div className="text-xs text-emerald-600 font-semibold mt-1">
                Aller simple ou retour
              </div>
            </div>
          )}

          <button
            onClick={() => setShowCabinSelect(!showCabinSelect)}
            className={`mt-3 w-full py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              portalMode === 'B2B'
                ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-md'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md'
            }`}
          >
            <span>{portalMode === 'B2B' ? 'Actions B2B / GDS' : 'Choisir ce vol'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Expanded Cabin / B2B Action Tray */}
      {showCabinSelect && (
        <div className="bg-slate-50 border-t border-slate-200/80 p-5 animate-in fade-in slide-in-from-top-2">
          {portalMode === 'B2B' ? (
            // B2B Advanced Agency Actions
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4 mb-4 pb-3 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-blue-600" />
                  <div>
                    <h4 className="font-extrabold text-slate-800 text-sm">
                      Détails Tarification Agence — {activeAgency.name}
                    </h4>
                    <p className="text-xs text-slate-500">
                      Solde crédit agence disponible :{' '}
                      <span className="font-bold text-slate-700">
                        {formatPrice(activeAgency.creditBalanceDZD, currency)}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs bg-white px-3 py-1.5 rounded-lg border border-slate-200 font-semibold text-slate-700">
                  <Coins className="w-4 h-4 text-emerald-600" />
                  <span>
                    Tarif Net : {formatPrice(flight.netPriceDZD, currency)} + Marge ({formatPrice(
                      markupAmountDZD,
                      currency
                    )}) = <strong className="text-emerald-700">{formatPrice(b2bSellPriceDZD, currency)}</strong>
                  </span>
                </div>
              </div>

              {/* B2B Action Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Hold Booking Button */}
                <button
                  onClick={() => {
                    onSelectBooking(flight, 'ECONOMY_BASIC', true);
                    setShowCabinSelect(false);
                  }}
                  className="bg-white hover:bg-slate-100 border-2 border-slate-300 text-slate-800 font-extrabold py-3 px-4 rounded-2xl flex items-center justify-between transition-colors text-left"
                >
                  <div>
                    <div className="text-sm">Mettre en option (Time Limit 48h)</div>
                    <div className="text-xs font-normal text-slate-500">
                      Réservation sans débit du crédit agence
                    </div>
                  </div>
                  <CalendarDays className="w-5 h-5 text-slate-400" />
                </button>

                {/* Instant Ticketing Button */}
                <button
                  onClick={() => {
                    onSelectBooking(flight, 'ECONOMY_BASIC', false);
                    setShowCabinSelect(false);
                  }}
                  className="bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-extrabold py-3 px-4 rounded-2xl flex items-center justify-between shadow-lg shadow-blue-600/30 transition-all text-left"
                >
                  <div>
                    <div className="text-sm">Émission Immédiate (Billet IATA)</div>
                    <div className="text-xs font-normal text-blue-100">
                      Débit immédiat du solde ({formatPrice(flight.netPriceDZD, currency)})
                    </div>
                  </div>
                  <CheckCircle2 className="w-5 h-5 text-white" />
                </button>
              </div>
            </div>
          ) : (
            // B2C Consumer Cabin Selector
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Choisissez votre tarif et flexibilité :
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {fareClasses.map((fare) => {
                  const priceDZD = Math.round(flight.publicPriceDZD * fare.multiplier);
                  return (
                    <div
                      key={fare.code}
                      onClick={() => {
                        onSelectBooking(flight, fare.code, false);
                        setShowCabinSelect(false);
                      }}
                      className="bg-white hover:border-emerald-500 border-2 border-slate-200 rounded-2xl p-4 cursor-pointer transition-all flex flex-col justify-between group shadow-sm hover:shadow-md"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-extrabold text-slate-900 text-sm">
                            {fare.name}
                          </span>
                          {fare.code === 'ECONOMY_FLEX' && (
                            <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                              Populaire
                            </span>
                          )}
                        </div>

                        <div className="space-y-1 text-xs text-slate-600 mb-4">
                          <div className="flex items-center gap-1.5">
                            <Luggage className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{fare.baggage}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <ShieldCheck
                              className={`w-3.5 h-3.5 ${
                                fare.refundable ? 'text-emerald-600' : 'text-slate-400'
                              }`}
                            />
                            <span>
                              {fare.refundable
                                ? 'Billet remboursable'
                                : 'Non remboursable'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                        <div>
                          <div className="text-[11px] text-slate-400">Total</div>
                          <div className="font-black text-slate-900 text-base">
                            {formatPrice(priceDZD, currency)}
                          </div>
                        </div>
                        <span className="bg-slate-900 group-hover:bg-emerald-600 text-white font-bold text-xs px-3 py-1.5 rounded-xl transition-colors">
                          Sélectionner
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
