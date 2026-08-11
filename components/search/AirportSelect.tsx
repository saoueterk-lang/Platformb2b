'use client';

import React, { useState, useRef, useEffect } from 'react';
import { getAirportByCode, searchAirports } from '../../data/airports';
import { PlaneTakeoff, PlaneLanding, Search, MapPin } from 'lucide-react';

interface AirportSelectProps {
  label: string;
  value: string; // Airport code
  onChange: (code: string) => void;
  type: 'origin' | 'destination';
}

export function AirportSelect({ label, value, onChange, type }: AirportSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const currentAirport = getAirportByCode(value);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const results = searchAirports(search);

  // Group airports into Algerian vs International for easy picking
  const algerianAirports = results.filter((a) => a.isAlgerian);
  const internationalAirports = results.filter((a) => !a.isAlgerian);

  return (
    <div className="relative flex-1 min-w-[240px]" ref={containerRef}>
      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
        {label}
      </label>
      <div
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) setSearch('');
        }}
        className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-white hover:border-emerald-500 cursor-pointer transition-colors shadow-sm"
      >
        <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700">
          {type === 'origin' ? (
            <PlaneTakeoff className="w-5 h-5 text-emerald-600" />
          ) : (
            <PlaneLanding className="w-5 h-5 text-blue-600" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-slate-900 text-lg leading-tight">
              {currentAirport?.city || value}
            </span>
            <span className="text-xs font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
              {value}
            </span>
            {currentAirport?.isAlgerian && (
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded-full">
                Algérie
              </span>
            )}
          </div>
          <div className="text-xs text-slate-500 truncate">
            {currentAirport?.name || 'Sélectionner un aéroport'}
          </div>
        </div>
      </div>

      {/* Autocomplete Dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 z-50 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-96 flex flex-col">
          {/* Search Input inside Dropdown */}
          <div className="p-3 border-b border-slate-100 bg-slate-50">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Ville, pays ou code (ex: Alger, Paris, ORY, IST...)"
                className="w-full pl-9 pr-3 py-2 bg-white rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                autoFocus
              />
            </div>
          </div>

          <div className="overflow-y-auto divide-y divide-slate-100 p-1">
            {algerianAirports.length > 0 && (
              <div>
                <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50/70">
                  Aéroports en Algérie ({algerianAirports.length})
                </div>
                {algerianAirports.map((airport) => (
                  <button
                    key={airport.code}
                    onClick={() => {
                      onChange(airport.code);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2.5 flex items-center justify-between hover:bg-slate-50 transition-colors rounded-lg ${
                      airport.code === value ? 'bg-emerald-50 text-emerald-900 font-medium' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <MapPin className="w-4 h-4 text-emerald-600" />
                      <div>
                        <div className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                          {airport.city} ({airport.code})
                          {airport.popular && (
                            <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded font-semibold">
                              Populaire
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">{airport.name}</div>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-bold text-slate-400">
                      {airport.code}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {internationalAirports.length > 0 && (
              <div>
                <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50/70">
                  Destinations Internationales ({internationalAirports.length})
                </div>
                {internationalAirports.map((airport) => (
                  <button
                    key={airport.code}
                    onClick={() => {
                      onChange(airport.code);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2.5 flex items-center justify-between hover:bg-slate-50 transition-colors rounded-lg ${
                      airport.code === value ? 'bg-blue-50 text-blue-900 font-medium' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <MapPin className="w-4 h-4 text-blue-500" />
                      <div>
                        <div className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                          {airport.city}, {airport.country} ({airport.code})
                          {airport.popular && (
                            <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded font-semibold">
                              Populaire
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">{airport.name}</div>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-bold text-slate-400">
                      {airport.code}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {results.length === 0 && (
              <div className="p-6 text-center text-slate-500 text-sm">
                Aucun aéroport trouvé pour &quot;{search}&quot;
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
