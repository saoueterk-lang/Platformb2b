'use client';

import React from 'react';
import { AirlineLogo } from '../common/AirlineLogo';
import { AIRLINES } from '../../data/airlines';
import {
  Plane,
  PhoneCall,
  Mail,
  MapPin,
  ShieldCheck,
} from 'lucide-react';

export function Footer() {
  const partnerAirlines = ['AH', 'TK', 'EK', 'AF', 'TO', 'SV', 'QR', 'VY', 'SF', 'TU', 'MS'];

  return (
    <footer className="bg-slate-900 text-slate-300 pt-16 pb-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 space-y-12">
        {/* Partner Airlines Marquee / Badges */}
        <div className="space-y-4">
          <div className="text-xs uppercase font-extrabold tracking-widest text-slate-500 text-center">
            Compagnies aériennes officielles desservant les aéroports algériens
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            {partnerAirlines.map((code) => {
              const airline = AIRLINES.find((a) => a.code === code);
              return (
                <div
                  key={code}
                  className="bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 rounded-2xl px-3.5 py-2 flex items-center gap-2.5 transition-colors"
                >
                  <AirlineLogo code={code} className="w-7 h-7 text-[10px]" />
                  <span className="text-xs font-bold text-white">
                    {airline?.name || code}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Main Footer Links Columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 pt-8 border-t border-slate-800/80">
          {/* Col 1: Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-blue-600 flex items-center justify-center text-white shadow-lg">
                <Plane className="w-5 h-5 transform -rotate-45" />
              </div>
              <div>
                <div className="font-black text-xl text-white">DzAirTicket</div>
                <div className="text-xs text-emerald-400 font-semibold">
                  Billetterie Aérienne Algérie — Monde
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Plateforme unifiée de billetterie GDS pour les agences de voyages B2B (Net & Marge
              personnalisée) et pour les particuliers B2C au meilleur tarif officiel en Dinar Algérien
              (DZD) ou en devise.
            </p>

            <div className="flex items-center gap-2 text-xs text-emerald-400 font-semibold">
              <ShieldCheck className="w-4 h-4" />
              <span>Certifié IATA — Billets confirmés</span>
            </div>
          </div>

          {/* Col 2: Aéroports Algériens */}
          <div className="space-y-3">
            <h4 className="font-extrabold text-white text-sm uppercase tracking-wider">
              Aéroports Algériens
            </h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>
                <span className="text-slate-200 font-bold">ALG :</span> Alger — Houari Boumédiène
              </li>
              <li>
                <span className="text-slate-200 font-bold">ORN :</span> Oran — Ahmed Ben Bella
              </li>
              <li>
                <span className="text-slate-200 font-bold">CZL :</span> Constantine — Mohamed Boudiaf
              </li>
              <li>
                <span className="text-slate-200 font-bold">AAE :</span> Annaba — Rabah Bitat
              </li>
              <li>
                <span className="text-slate-200 font-bold">BJJ :</span> Béjaïa — Soummam
              </li>
              <li>
                <span className="text-slate-200 font-bold">TMR :</span> Tamanrasset — Aguenar
              </li>
            </ul>
          </div>

          {/* Col 3: Destinations Mondiales */}
          <div className="space-y-3">
            <h4 className="font-extrabold text-white text-sm uppercase tracking-wider">
              Lignes Internationales
            </h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>
                <span className="text-slate-200 font-bold">Paris ORY / CDG :</span> 14 vols par jour
              </li>
              <li>
                <span className="text-slate-200 font-bold">Istanbul IST / SAW :</span> Vols directs & escales
              </li>
              <li>
                <span className="text-slate-200 font-bold">Dubaï DXB :</span> Emirates & Air Algérie
              </li>
              <li>
                <span className="text-slate-200 font-bold">Djeddah & Médine :</span> Spécial Omra & Hajj
              </li>
              <li>
                <span className="text-slate-200 font-bold">Montréal YUL :</span> Long-courrier direct
              </li>
              <li>
                <span className="text-slate-200 font-bold">Alicante / Barcelone :</span> Express Méditerranée
              </li>
            </ul>
          </div>

          {/* Col 4: Contact & Agences */}
          <div className="space-y-3">
            <h4 className="font-extrabold text-white text-sm uppercase tracking-wider">
              Assistance & Bureaux
            </h4>
            <div className="space-y-2 text-xs text-slate-400">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  14 Boulevard Didouche Mourad, Alger-Centre, Algérie
                </span>
              </div>
              <div className="flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="font-bold text-white">+213 (0) 21 00 99 88</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>booking@dzairticket.com</span>
              </div>
            </div>

            <div className="pt-2">
              <div className="text-[11px] uppercase tracking-wider font-extrabold text-slate-500 mb-2">
                Paiements acceptés en Algérie
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="bg-slate-800 text-amber-400 text-[10px] font-black px-2.5 py-1 rounded-lg border border-slate-700">
                  EDAHABIA
                </span>
                <span className="bg-slate-800 text-emerald-400 text-[10px] font-black px-2.5 py-1 rounded-lg border border-slate-700">
                  CARTE CIB
                </span>
                <span className="bg-slate-800 text-blue-400 text-[10px] font-black px-2.5 py-1 rounded-lg border border-slate-700">
                  VISA / MASTERCARD
                </span>
                <span className="bg-slate-800 text-white text-[10px] font-black px-2.5 py-1 rounded-lg border border-slate-700">
                  VIREMENT B2B
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Copyright Bar */}
        <div className="pt-8 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            &copy; {new Date().getFullYear()} DzAirTicket — Tous droits réservés. Billetterie IATA
            Certifiée.
          </div>
          <div className="flex items-center gap-6">
            <span className="hover:text-white cursor-pointer">Conditions d&apos;utilisation B2B / B2C</span>
            <span className="hover:text-white cursor-pointer">Politique de confidentialité</span>
            <span className="hover:text-white cursor-pointer">Aide & FAQ GDS</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
