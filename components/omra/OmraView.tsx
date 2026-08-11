'use client';

import React from 'react';
import { useApp } from '../../lib/context/AppContext';
import { FlightCard } from '../flights/FlightCard';
import { Flight, FareClass } from '../../types/flight';
import {
  Sparkles,
  Users,
  Luggage,
  HeartHandshake,
} from 'lucide-react';

interface OmraViewProps {
  onSelectBooking: (flight: Flight, selectedClass: FareClass, isHold?: boolean) => void;
}

export function OmraView({ onSelectBooking }: OmraViewProps) {
  const { allFlights } = useApp();

  // Filter Omra/Hajj flights to JED and MED
  const omraFlights = allFlights.filter(
    (f) =>
      f.destinationCode === 'JED' ||
      f.destinationCode === 'MED' ||
      f.tags?.some((t) => t.includes('Omra') || t.includes('Hajj'))
  );

  return (
    <div className="space-y-12 py-6">
      {/* Omra Special Header Banner */}
      <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-slate-900 rounded-3xl p-8 sm:p-12 text-white shadow-2xl relative overflow-hidden border border-emerald-700">
        <div className="max-w-2xl relative z-10 space-y-4">
          <div className="inline-flex items-center gap-2 bg-amber-400/20 text-amber-300 font-extrabold text-xs px-3 py-1.5 rounded-full border border-amber-300/30">
            <Sparkles className="w-4 h-4" />
            <span>BILLETTERIE OFFICIELLE OMRA & HAJJ ALGÉRIE</span>
          </div>

          <h2 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight">
            Vols Directs & Packages Omra — Alger, Oran et Constantine vers Djeddah et Médine
          </h2>

          <p className="text-emerald-100 text-sm sm:text-base leading-relaxed">
            Tarifs négociés pour agences de voyages (B2B) et pèlerins particuliers (B2C) sur Air Algérie et Saudia,
            incluant 2x23 kg de bagages + 5 litres d&apos;eau sacrée de Zamzam.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-bold text-emerald-200">
            <div className="flex items-center gap-1.5 bg-emerald-950/60 px-3 py-1.5 rounded-xl border border-emerald-700">
              <Luggage className="w-4 h-4 text-amber-400" />
              <span>Bagages 2x23 kg + 5L Zamzam inclus</span>
            </div>
            <div className="flex items-center gap-1.5 bg-emerald-950/60 px-3 py-1.5 rounded-xl border border-emerald-700">
              <Users className="w-4 h-4 text-amber-400" />
              <span>Tarifs Groupes & Familles B2B</span>
            </div>
            <div className="flex items-center gap-1.5 bg-emerald-950/60 px-3 py-1.5 rounded-xl border border-emerald-700">
              <HeartHandshake className="w-4 h-4 text-amber-400" />
              <span>Accords compagnies aériennes garantis</span>
            </div>
          </div>
        </div>
      </div>

      {/* Omra Flights List */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-2xl font-black text-slate-900">
              Vols Omra & Hajj disponibles ({omraFlights.length})
            </h3>
            <p className="text-xs text-slate-500">
              Sélectionnez un vol pour émettre votre billet ou le mettre en option 48h
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {omraFlights.map((flight) => (
            <FlightCard
              key={flight.id}
              flight={flight}
              onSelectBooking={onSelectBooking}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
