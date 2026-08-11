'use client';

import React, { useState } from 'react';
import { useApp } from '../../lib/context/AppContext';
import { AirportSelect } from './AirportSelect';
import {
  ArrowLeftRight,
  Calendar,
  Users,
  Search,
  CheckCircle,
  Sparkles,
  Award,
} from 'lucide-react';
import { FareClass } from '../../types/flight';

interface FlightSearchBoxProps {
  onSearch?: () => void;
}

export function FlightSearchBox({ onSearch }: FlightSearchBoxProps) {
  const { searchQuery, setSearchQuery, portalMode } = useApp();
  const [showPassengerModal, setShowPassengerModal] = useState(false);

  const totalPassengers =
    searchQuery.adults + searchQuery.children + searchQuery.infants;

  const handleSwapAirports = () => {
    setSearchQuery((prev) => ({
      ...prev,
      originCode: prev.destinationCode,
      destinationCode: prev.originCode,
    }));
  };

  const handleQuickRoute = (orig: string, dest: string) => {
    setSearchQuery((prev) => ({
      ...prev,
      originCode: orig,
      destinationCode: dest,
    }));
    if (onSearch) onSearch();
  };

  const getCabinName = (cabin: FareClass) => {
    switch (cabin) {
      case 'ECONOMY_BASIC':
        return 'Économique Basic';
      case 'ECONOMY_FLEX':
        return 'Économique Flex (Remboursable)';
      case 'BUSINESS':
        return 'Classe Affaires';
      case 'FIRST':
        return 'Première Classe';
      default:
        return 'Économique Basic';
    }
  };

  return (
    <div className="bg-white rounded-3xl shadow-2xl border border-slate-200/80 p-6 relative z-30">
      {/* Top Bar with Trip Type Tabs and B2B/B2C Mode badge */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() =>
              setSearchQuery((prev) => ({ ...prev, tripType: 'ROUND_TRIP' }))
            }
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
              searchQuery.tripType === 'ROUND_TRIP'
                ? 'bg-slate-900 text-white shadow-md'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Aller-retour
          </button>
          <button
            onClick={() =>
              setSearchQuery((prev) => ({ ...prev, tripType: 'ONE_WAY' }))
            }
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
              searchQuery.tripType === 'ONE_WAY'
                ? 'bg-slate-900 text-white shadow-md'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Aller simple
          </button>
        </div>

        {portalMode === 'B2B' ? (
          <div className="flex items-center gap-2 bg-blue-50 text-blue-800 px-3 py-1.5 rounded-xl border border-blue-200 text-xs font-semibold">
            <Award className="w-4 h-4 text-blue-600" />
            Tarifs NETS Agences & Marge personnalisée activés
          </div>
        ) : (
          <div className="flex items-center gap-2 bg-emerald-50 text-emerald-800 px-3 py-1.5 rounded-xl border border-emerald-200 text-xs font-semibold">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            Meilleurs prix officiels depuis les aéroports algériens
          </div>
        )}
      </div>

      {/* Main Search Inputs Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        {/* Origin */}
        <div className="md:col-span-4 flex items-center gap-2">
          <AirportSelect
            label="Départ depuis l'Algérie ou Monde"
            value={searchQuery.originCode}
            onChange={(code) =>
              setSearchQuery((prev) => ({ ...prev, originCode: code }))
            }
            type="origin"
          />

          {/* Swap button */}
          <button
            onClick={handleSwapAirports}
            className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors mt-6 shadow-sm border border-slate-200"
            title="Inverser le départ et l'arrivée"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>
        </div>

        {/* Destination */}
        <div className="md:col-span-3">
          <AirportSelect
            label="Arrivée (Paris, Istanbul, Dubaï...)"
            value={searchQuery.destinationCode}
            onChange={(code) =>
              setSearchQuery((prev) => ({ ...prev, destinationCode: code }))
            }
            type="destination"
          />
        </div>

        {/* Dates */}
        <div className="md:col-span-3 grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
              Date d&apos;Aller
            </label>
            <div className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 bg-white hover:border-emerald-500 transition-colors shadow-sm">
              <Calendar className="w-4 h-4 text-emerald-600 shrink-0" />
              <input
                type="date"
                value={searchQuery.departureDate}
                onChange={(e) =>
                  setSearchQuery((prev) => ({
                    ...prev,
                    departureDate: e.target.value,
                  }))
                }
                className="w-full bg-transparent text-sm font-bold text-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
              {searchQuery.tripType === 'ROUND_TRIP'
                ? 'Date de Retour'
                : 'Retour optionnel'}
            </label>
            <div
              className={`flex items-center gap-2 p-3 rounded-xl border transition-colors shadow-sm ${
                searchQuery.tripType === 'ROUND_TRIP'
                  ? 'border-slate-200 bg-white hover:border-blue-500'
                  : 'border-slate-100 bg-slate-50 opacity-60'
              }`}
            >
              <Calendar className="w-4 h-4 text-blue-600 shrink-0" />
              <input
                type="date"
                disabled={searchQuery.tripType !== 'ROUND_TRIP'}
                value={searchQuery.returnDate || ''}
                onChange={(e) =>
                  setSearchQuery((prev) => ({
                    ...prev,
                    returnDate: e.target.value,
                    tripType: 'ROUND_TRIP',
                  }))
                }
                className="w-full bg-transparent text-sm font-bold text-slate-900 focus:outline-none disabled:cursor-not-allowed"
              />
            </div>
          </div>
        </div>

        {/* Passengers & Class selector button */}
        <div className="md:col-span-2 relative">
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            Passagers & Classe
          </label>
          <button
            onClick={() => setShowPassengerModal(!showPassengerModal)}
            className="w-full p-3 rounded-xl border border-slate-200 bg-white hover:border-emerald-500 transition-colors shadow-sm text-left flex items-center justify-between"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Users className="w-4 h-4 text-emerald-600 shrink-0" />
              <div className="truncate">
                <div className="font-bold text-slate-900 text-sm">
                  {totalPassengers} Passager{totalPassengers > 1 ? 's' : ''}
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  {getCabinName(searchQuery.cabinClass)}
                </div>
              </div>
            </div>
          </button>

          {/* Passenger & Cabin Dropdown Modal */}
          {showPassengerModal && (
            <div className="absolute top-full right-0 mt-2 z-50 bg-white rounded-2xl shadow-2xl border border-slate-200 p-5 w-72">
              <div className="text-sm font-bold text-slate-800 mb-3 pb-2 border-b border-slate-100">
                Passagers
              </div>
              <div className="space-y-3 mb-4">
                {/* Adults */}
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-slate-800">
                      Adultes
                    </div>
                    <div className="text-xs text-slate-400">12 ans et plus</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        setSearchQuery((prev) => ({
                          ...prev,
                          adults: Math.max(1, prev.adults - 1),
                        }))
                      }
                      className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 font-bold text-slate-700"
                    >
                      -
                    </button>
                    <span className="w-6 text-center font-bold text-sm">
                      {searchQuery.adults}
                    </span>
                    <button
                      onClick={() =>
                        setSearchQuery((prev) => ({
                          ...prev,
                          adults: Math.min(9, prev.adults + 1),
                        }))
                      }
                      className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 font-bold text-slate-700"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Children */}
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-slate-800">
                      Enfants
                    </div>
                    <div className="text-xs text-slate-400">De 2 à 11 ans</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        setSearchQuery((prev) => ({
                          ...prev,
                          children: Math.max(0, prev.children - 1),
                        }))
                      }
                      className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 font-bold text-slate-700"
                    >
                      -
                    </button>
                    <span className="w-6 text-center font-bold text-sm">
                      {searchQuery.children}
                    </span>
                    <button
                      onClick={() =>
                        setSearchQuery((prev) => ({
                          ...prev,
                          children: Math.min(6, prev.children + 1),
                        }))
                      }
                      className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 font-bold text-slate-700"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Infants */}
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-slate-800">
                      Bébés
                    </div>
                    <div className="text-xs text-slate-400">Moins de 2 ans</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        setSearchQuery((prev) => ({
                          ...prev,
                          infants: Math.max(0, prev.infants - 1),
                        }))
                      }
                      className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 font-bold text-slate-700"
                    >
                      -
                    </button>
                    <span className="w-6 text-center font-bold text-sm">
                      {searchQuery.infants}
                    </span>
                    <button
                      onClick={() =>
                        setSearchQuery((prev) => ({
                          ...prev,
                          infants: Math.min(3, prev.infants + 1),
                        }))
                      }
                      className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 font-bold text-slate-700"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              {/* Cabin Class Selection */}
              <div className="text-sm font-bold text-slate-800 mb-2 pt-2 border-t border-slate-100">
                Classe de voyage
              </div>
              <div className="space-y-1.5">
                {(
                  [
                    'ECONOMY_BASIC',
                    'ECONOMY_FLEX',
                    'BUSINESS',
                    'FIRST',
                  ] as FareClass[]
                ).map((cabin) => (
                  <button
                    key={cabin}
                    onClick={() => {
                      setSearchQuery((prev) => ({ ...prev, cabinClass: cabin }));
                      setShowPassengerModal(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors ${
                      searchQuery.cabinClass === cabin
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span>{getCabinName(cabin)}</span>
                    {searchQuery.cabinClass === cabin && (
                      <CheckCircle className="w-4 h-4 text-emerald-600" />
                    )}
                  </button>
                ))}
              </div>

              <button
                onClick={() => setShowPassengerModal(false)}
                className="mt-4 w-full bg-slate-900 hover:bg-slate-800 text-white py-2 rounded-xl text-xs font-bold transition-colors"
              >
                Appliquer
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Bar: Direct Flights Filter & Search Button */}
      <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <label className="flex items-center gap-2 cursor-pointer text-sm font-semibold text-slate-700 select-none">
            <input
              type="checkbox"
              checked={searchQuery.directOnly}
              onChange={(e) =>
                setSearchQuery((prev) => ({
                  ...prev,
                  directOnly: e.target.checked,
                }))
              }
              className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
            />
            <span>Vols directs uniquement (Sans escale)</span>
          </label>
        </div>

        {/* Main Search Action Button */}
        <button
          onClick={onSearch}
          className="w-full sm:w-auto bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-extrabold px-8 py-3.5 rounded-2xl shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2.5 transition-all transform hover:-translate-y-0.5"
        >
          <Search className="w-5 h-5" />
          <span>Rechercher les vols</span>
        </button>
      </div>

      {/* Quick Algerian Routes Shortcuts */}
      <div className="mt-5 pt-3 border-t border-slate-100/80 flex flex-wrap items-center gap-2 text-xs">
        <span className="text-slate-400 font-semibold">Lignes populaires :</span>
        <button
          onClick={() => handleQuickRoute('ALG', 'ORY')}
          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 font-semibold text-slate-700 transition-colors"
        >
          Alger ✈ Paris (ORY)
        </button>
        <button
          onClick={() => handleQuickRoute('ALG', 'IST')}
          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 font-semibold text-slate-700 transition-colors"
        >
          Alger ✈ Istanbul (IST)
        </button>
        <button
          onClick={() => handleQuickRoute('ORN', 'ALC')}
          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 font-semibold text-slate-700 transition-colors"
        >
          Oran ✈ Alicante (ALC)
        </button>
        <button
          onClick={() => handleQuickRoute('ALG', 'DXB')}
          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 font-semibold text-slate-700 transition-colors"
        >
          Alger ✈ Dubaï (DXB)
        </button>
        <button
          onClick={() => handleQuickRoute('ALG', 'JED')}
          className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 font-bold transition-colors"
        >
          ⭐ Spécial Omra (JED/MED)
        </button>
        <button
          onClick={() => handleQuickRoute('CZL', 'LYS')}
          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 font-semibold text-slate-700 transition-colors"
        >
          Constantine ✈ Lyon (LYS)
        </button>
        <button
          onClick={() => handleQuickRoute('ALG', 'YUL')}
          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 font-semibold text-slate-700 transition-colors"
        >
          Alger ✈ Montréal (YUL)
        </button>
      </div>
    </div>
  );
}
