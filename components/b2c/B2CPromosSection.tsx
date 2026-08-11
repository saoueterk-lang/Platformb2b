'use client';

import React from 'react';
import { useApp } from '../../lib/context/AppContext';
import { formatPrice } from '../../lib/currency';
import {
  Sparkles,
  Plane,
  ShieldCheck,
  CreditCard,
  Headphones,
  ArrowRight,
  Globe2,
} from 'lucide-react';

interface B2CPromosSectionProps {
  onQuickSearch: (orig: string, dest: string) => void;
}

export function B2CPromosSection({ onQuickSearch }: B2CPromosSectionProps) {
  const { currency } = useApp();

  const popularRoutes = [
    {
      orig: 'ALG',
      origCity: 'Alger (Houari Boumédiène)',
      dest: 'ORY',
      destCity: 'Paris Orly (France)',
      airline: 'Air Algérie / Transavia',
      priceDZD: 34800,
      badge: 'Vol Direct — Best Seller',
      color: 'from-blue-600 to-indigo-700',
    },
    {
      orig: 'ALG',
      origCity: 'Alger (Houari Boumédiène)',
      dest: 'IST',
      destCity: 'Istanbul (Turquie)',
      airline: 'Turkish Airlines / Air Algérie',
      priceDZD: 46800,
      badge: '2x23 kg en soute',
      color: 'from-rose-600 to-red-700',
    },
    {
      orig: 'ORN',
      origCity: 'Oran (Ahmed Ben Bella)',
      dest: 'ALC',
      destCity: 'Alicante (Espagne)',
      airline: 'Air Algérie / Vueling',
      priceDZD: 24500,
      badge: 'Spécial Ouest - Rapide',
      color: 'from-amber-600 to-orange-600',
    },
    {
      orig: 'ALG',
      origCity: 'Alger (Houari Boumédiène)',
      dest: 'DXB',
      destCity: 'Dubaï (Émirats)',
      airline: 'Emirates / Air Algérie',
      priceDZD: 79000,
      badge: 'Gros Porteur A330 / B777',
      color: 'from-emerald-600 to-teal-700',
    },
    {
      orig: 'ALG',
      origCity: 'Alger (Houari Boumédiène)',
      dest: 'JED',
      destCity: 'Djeddah (Arabie Saoudite)',
      airline: 'Saudia / Air Algérie',
      priceDZD: 86500,
      badge: '⭐ Spécial Omra & Hajj',
      color: 'from-emerald-800 to-emerald-950',
    },
    {
      orig: 'CZL',
      origCity: 'Constantine (Mohamed Boudiaf)',
      dest: 'LYS',
      destCity: 'Lyon (France)',
      airline: 'Air Algérie',
      priceDZD: 36000,
      badge: 'Vol Direct Est',
      color: 'from-sky-600 to-blue-800',
    },
  ];

  return (
    <div className="space-y-16 py-8">
      {/* Popular Algerian Departure Routes Grid */}
      <div>
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 text-emerald-600 font-extrabold text-xs uppercase tracking-wider mb-1">
              <Sparkles className="w-4 h-4" />
              <span>OFFRES OFFICIELLES GDS & IATA ALGÉRIE</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Vols les plus recherchés depuis l&apos;Algérie
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Tarifs temps réel négociés avec Air Algérie, Turkish Airlines, Emirates, Air France et Saudia.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {popularRoutes.map((route, idx) => (
            <div
              key={idx}
              onClick={() => onQuickSearch(route.orig, route.dest)}
              className="bg-white rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden group cursor-pointer flex flex-col justify-between"
            >
              {/* Colorful route header */}
              <div
                className={`bg-gradient-to-r ${route.color} p-5 text-white relative overflow-hidden`}
              >
                <div className="flex items-center justify-between relative z-10">
                  <span className="text-[11px] font-extrabold uppercase bg-white/20 backdrop-blur-md px-2.5 py-1 rounded-full">
                    {route.badge}
                  </span>
                  <Plane className="w-5 h-5 text-white/80 group-hover:translate-x-1 transition-transform" />
                </div>

                <div className="mt-4 relative z-10">
                  <div className="font-extrabold text-xs text-white/80">
                    Départ : {route.origCity}
                  </div>
                  <div className="font-black text-xl text-white tracking-tight leading-tight mt-0.5">
                    {route.destCity}
                  </div>
                  <div className="text-xs text-white/70 mt-1">{route.airline}</div>
                </div>

                {/* Decorative circle */}
                <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-white/10 pointer-events-none"></div>
              </div>

              {/* Price & Action footer */}
              <div className="p-5 flex items-center justify-between bg-white">
                <div>
                  <div className="text-xs text-slate-400 font-semibold">
                    Aller-retour à partir de
                  </div>
                  <div className="font-black text-2xl text-slate-900 leading-none mt-0.5">
                    {formatPrice(route.priceDZD, currency)}
                  </div>
                </div>

                <button className="bg-slate-900 group-hover:bg-emerald-600 text-white font-extrabold text-xs px-4 py-2.5 rounded-xl transition-colors flex items-center gap-1.5">
                  <span>Réserver</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Why Book With DzAirTicket Banner */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 rounded-3xl p-8 sm:p-12 text-white shadow-2xl relative overflow-hidden border border-slate-800">
        <div className="max-w-3xl relative z-10">
          <div className="inline-flex items-center gap-2 bg-emerald-500/20 text-emerald-300 font-bold text-xs px-3 py-1 rounded-full border border-emerald-400/30 mb-4">
            <ShieldCheck className="w-4 h-4" />
            <span>Portail IATA Certifié — B2B & B2C</span>
          </div>
          <h3 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
            Pourquoi les agences de voyages et les Algériens choisissent DzAirTicket ?
          </h3>
          <p className="text-slate-300 text-sm sm:text-base mt-3 leading-relaxed">
            Un seul portail unifié pour comparer instantanément et émettre des billets authentiques vers 
            Paris, Istanbul, Djeddah, Montréal, Dubaï et plus de 120 destinations mondiales.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-8 pt-8 border-t border-slate-800">
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                <CreditCard className="w-5 h-5" />
              </div>
              <h4 className="font-extrabold text-base">Paiement 100% Algérien & Devise</h4>
              <p className="text-xs text-slate-400">
                Paiement instantané par carte Edahabia, carte CIB, ou cartes internationales Visa / Mastercard sans surcoût.
              </p>
            </div>

            <div className="space-y-2">
              <div className="w-10 h-10 rounded-2xl bg-blue-500/20 text-blue-400 flex items-center justify-center">
                <Globe2 className="w-5 h-5" />
              </div>
              <h4 className="font-extrabold text-base">Accès Agence B2B Marque Blanche</h4>
              <p className="text-xs text-slate-400">
                Les agences de voyages bénéficient de tarifs nets négociés, d&apos;options 48h (Time Limit) et d&apos;E-tickets sans prix net.
              </p>
            </div>

            <div className="space-y-2">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                <Headphones className="w-5 h-5" />
              </div>
              <h4 className="font-extrabold text-base">Support Client 7j/7 Algérie</h4>
              <p className="text-xs text-slate-400">
                Une équipe basée à Alger, Oran et Constantine à votre écoute en arabe, français et anglais.
              </p>
            </div>
          </div>
        </div>

        {/* Decorative background planes */}
        <Plane className="w-96 h-96 text-white/5 absolute -right-20 -top-20 transform -rotate-45 pointer-events-none" />
      </div>
    </div>
  );
}
