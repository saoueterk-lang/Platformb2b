'use client';

import React from 'react';
import { useApp } from '../../lib/context/AppContext';
import { Currency } from '../../types/flight';
import {
  Plane,
  Building2,
  User,
  Settings,
  Wallet,
  PhoneCall,
  ShieldCheck,
  Globe2,
  BadgePercent,
  Receipt,
  Search,
  PlusCircle,
} from 'lucide-react';
import { formatPrice } from '../../lib/currency';

interface HeaderProps {
  activeTab: string;
  onSelectTab: (tab: 'search' | 'reservations' | 'omra' | 'b2b-dashboard') => void;
  onOpenAdmin: () => void;
  onOpenRechargeModal?: () => void;
}

export function Header({
  activeTab,
  onSelectTab,
  onOpenAdmin,
  onOpenRechargeModal,
}: HeaderProps) {
  const { portalMode, setPortalMode, currency, setCurrency, activeAgency } = useApp();

  return (
    <header className="sticky top-0 z-40 bg-slate-900 text-white shadow-xl border-b border-slate-800">
      {/* Top Banner Bar */}
      <div className="bg-slate-950/80 px-4 py-1.5 text-xs text-slate-300 border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
              <PhoneCall className="w-3.5 h-3.5" />
              +213 (0) 21 00 99 88 — Support 7j/7 (Alger, Oran, Constantine)
            </span>
            <span className="hidden sm:inline-block text-slate-500">|</span>
            <span className="hidden md:inline-block text-slate-300">
              Billetterie IATA & GDS officiel Algérie - Monde
            </span>
          </div>

          <div className="flex items-center gap-4">
            {/* Mode Selector Pill */}
            <div className="flex items-center bg-slate-900 rounded-full p-0.5 border border-slate-700/80">
              <button
                onClick={() => {
                  setPortalMode('B2C');
                  onSelectTab('search');
                }}
                className={`px-3 py-1 rounded-full font-medium transition-all flex items-center gap-1.5 ${
                  portalMode === 'B2C'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                Particuliers
              </button>
              <button
                onClick={() => {
                  setPortalMode('B2B');
                  onSelectTab('b2b-dashboard');
                }}
                className={`px-3 py-1 rounded-full font-medium transition-all flex items-center gap-1.5 ${
                  portalMode === 'B2B'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                Agences B2B
                <span className="bg-amber-400 text-slate-900 text-[10px] font-extrabold px-1.5 py-0.2 rounded">
                  PRO
                </span>
              </button>
            </div>

            {/* Currency Selector */}
            <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-700/80 rounded-lg px-2.5 py-1">
              <Globe2 className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as Currency)}
                className="bg-transparent text-xs font-bold text-white focus:outline-none cursor-pointer"
              >
                <option value="DZD" className="bg-slate-900 text-white">
                  DZD (DA - Dinar)
                </option>
                <option value="EUR" className="bg-slate-900 text-white">
                  EUR (€ - Euro)
                </option>
                <option value="USD" className="bg-slate-900 text-white">
                  USD ($ - Dollar)
                </option>
              </select>
            </div>

            {/* Admin / Demo Controller */}
            <button
              onClick={onOpenAdmin}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold border border-slate-700 transition-colors"
              title="Panneau d'administration & Démo de la plateforme"
            >
              <Settings className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Admin / Démo</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        {/* Logo */}
        <div
          onClick={() => onSelectTab('search')}
          className="flex items-center gap-3 cursor-pointer group"
        >
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-blue-600 flex items-center justify-center shadow-lg shadow-emerald-950/40 group-hover:scale-105 transition-transform">
            <Plane className="w-6 h-6 text-white transform -rotate-45" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-xl tracking-tight text-white">
                DzAirTicket
              </span>
              {portalMode === 'B2B' ? (
                <span className="bg-blue-600/90 text-white text-xs font-bold px-2 py-0.5 rounded-full border border-blue-400/30">
                  PORTAIL B2B PRO
                </span>
              ) : (
                <span className="bg-emerald-600/90 text-white text-xs font-bold px-2 py-0.5 rounded-full border border-emerald-400/30">
                  PARTICULIERS
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              Vols depuis l&apos;Algérie vers le monde entier
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex items-center gap-1 sm:gap-2">
          <button
            onClick={() => onSelectTab('search')}
            className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 ${
              activeTab === 'search'
                ? 'bg-slate-800 text-emerald-400 border border-slate-700'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Search className="w-4 h-4" />
            <span>Recherche vols</span>
          </button>

          <button
            onClick={() => onSelectTab('reservations')}
            className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 ${
              activeTab === 'reservations'
                ? 'bg-slate-800 text-emerald-400 border border-slate-700'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>Mes Réservations</span>
          </button>

          <button
            onClick={() => onSelectTab('omra')}
            className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 ${
              activeTab === 'omra'
                ? 'bg-slate-800 text-amber-400 border border-slate-700'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <BadgePercent className="w-4 h-4 text-amber-400" />
            <span>Spécial Omra</span>
          </button>

          {/* Agency Dashboard tab only active or highlighted in B2B */}
          <button
            onClick={() => {
              setPortalMode('B2B');
              onSelectTab('b2b-dashboard');
            }}
            className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 ${
              activeTab === 'b2b-dashboard' || portalMode === 'B2B'
                ? 'bg-blue-600 text-white shadow-md border border-blue-400'
                : 'bg-slate-800/80 text-blue-300 hover:bg-slate-800 hover:text-white border border-slate-700'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Espace Agences B2B</span>
          </button>
        </nav>
      </div>

      {/* B2B Agency Banner when in B2B mode */}
      {portalMode === 'B2B' && (
        <div className="bg-blue-950/90 border-t border-blue-900/80 px-4 py-2.5 text-sm">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-600/80 flex items-center justify-center text-white font-bold text-xs">
                {activeAgency.code.substring(3, 6)}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white">{activeAgency.name}</span>
                  {activeAgency.verified && (
                    <span className="inline-flex items-center gap-1 text-xs bg-emerald-900/80 text-emerald-300 px-2 py-0.5 rounded-md border border-emerald-700">
                      <ShieldCheck className="w-3.5 h-3.5" /> Vérifié IATA
                    </span>
                  )}
                </div>
                <p className="text-xs text-blue-300">
                  Code : <span className="font-mono">{activeAgency.code}</span> — Personne de
                  contact : {activeAgency.contactPerson}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {/* Agency Wallet Display */}
              <div className="bg-slate-900/90 px-3.5 py-1.5 rounded-xl border border-blue-800/60 flex items-center gap-3">
                <Wallet className="w-5 h-5 text-emerald-400" />
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">
                    Solde Crédit Agence
                  </div>
                  <div className="font-extrabold text-white text-base leading-tight">
                    {formatPrice(activeAgency.creditBalanceDZD, currency)}
                  </div>
                </div>
                <button
                  onClick={onOpenRechargeModal}
                  className="ml-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  Recharger
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
