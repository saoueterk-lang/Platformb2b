'use client';

import React from 'react';
import { Filter, RefreshCcw } from 'lucide-react';
import { AIRLINES } from '../../data/airlines';

interface FlightFiltersProps {
  selectedStops: number | null;
  onSelectStops: (stops: number | null) => void;
  selectedAirlines: string[];
  onToggleAirline: (code: string) => void;
  maxPriceDZD: number;
  onMaxPriceChange: (val: number) => void;
  sortBy: 'price' | 'duration' | 'departure';
  onSortByChange: (val: 'price' | 'duration' | 'departure') => void;
  refundableOnly: boolean;
  onRefundableOnlyChange: (val: boolean) => void;
  onReset: () => void;
  totalResults: number;
}

export function FlightFilters({
  selectedStops,
  onSelectStops,
  selectedAirlines,
  onToggleAirline,
  maxPriceDZD,
  onMaxPriceChange,
  sortBy,
  onSortByChange,
  refundableOnly,
  onRefundableOnlyChange,
  onReset,
  totalResults,
}: FlightFiltersProps) {
  // Common airlines in the dataset
  const commonAirlines = ['AH', 'TK', 'AF', 'TO', 'EK', 'QR', 'SV', 'VY', 'SF', 'TU', 'MS'];

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-5 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2 font-extrabold text-slate-800 text-base">
          <Filter className="w-4 h-4 text-emerald-600" />
          <span>Filtres de vols</span>
        </div>
        <button
          onClick={onReset}
          className="text-xs text-slate-500 hover:text-emerald-600 font-semibold flex items-center gap-1 transition-colors"
        >
          <RefreshCcw className="w-3 h-3" />
          Réinitialiser
        </button>
      </div>

      {/* Price Slider */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
            Prix maximum (DZD)
          </label>
          <span className="font-extrabold text-xs text-emerald-700">
            {maxPriceDZD.toLocaleString('fr-DZ')} DA
          </span>
        </div>
        <input
          type="range"
          min={20000}
          max={150000}
          step={5000}
          value={maxPriceDZD}
          onChange={(e) => onMaxPriceChange(Number(e.target.value))}
          className="w-full accent-emerald-600 cursor-pointer"
        />
        <div className="flex justify-between text-[10px] text-slate-400 mt-1">
          <span>20 000 DA</span>
          <span>150 000 DA</span>
        </div>
      </div>

      {/* Sort By */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
          Trier par
        </label>
        <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => onSortByChange('price')}
            className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all ${
              sortBy === 'price'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Moins cher
          </button>
          <button
            onClick={() => onSortByChange('duration')}
            className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all ${
              sortBy === 'duration'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Plus rapide
          </button>
          <button
            onClick={() => onSortByChange('departure')}
            className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all ${
              sortBy === 'departure'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Horaire
          </button>
        </div>
      </div>

      {/* Stops */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
          Escales
        </label>
        <div className="space-y-1.5">
          <button
            onClick={() => onSelectStops(null)}
            className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center justify-between ${
              selectedStops === null
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                : 'hover:bg-slate-50 text-slate-700'
            }`}
          >
            <span>Tous les vols</span>
            <span className="text-slate-400">({totalResults})</span>
          </button>

          <button
            onClick={() => onSelectStops(0)}
            className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center justify-between ${
              selectedStops === 0
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                : 'hover:bg-slate-50 text-slate-700'
            }`}
          >
            <span>Direct uniquement</span>
            <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-1.5 py-0.5 rounded">
              Recommandé
            </span>
          </button>

          <button
            onClick={() => onSelectStops(1)}
            className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center justify-between ${
              selectedStops === 1
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                : 'hover:bg-slate-50 text-slate-700'
            }`}
          >
            <span>1 Escale maximum</span>
          </button>
        </div>
      </div>

      {/* Airlines Filter */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
          Compagnies Aériennes
        </label>
        <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
          {commonAirlines.map((code) => {
            const airline = AIRLINES.find((a) => a.code === code);
            const isSelected = selectedAirlines.includes(code);
            return (
              <label
                key={code}
                onClick={() => onToggleAirline(code)}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-slate-100 font-bold text-slate-900'
                    : 'hover:bg-slate-50 text-slate-700'
                }`}
              >
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => {}}
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className="font-semibold">{airline?.name || code}</span>
                </div>
                <span className="font-mono text-[11px] text-slate-400">{code}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Refundable Only */}
      <div className="pt-3 border-t border-slate-100">
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-xs font-semibold text-slate-700">
            Vols remboursables uniquement
          </span>
          <input
            type="checkbox"
            checked={refundableOnly}
            onChange={(e) => onRefundableOnlyChange(e.target.checked)}
            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4"
          />
        </label>
      </div>
    </div>
  );
}
