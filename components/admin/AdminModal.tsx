'use client';

import React, { useState } from 'react';
import { useApp } from '../../lib/context/AppContext';
import { AGENCIES } from '../../data/agencies';
import { AIRPORTS } from '../../data/airports';
import { AIRLINES } from '../../data/airlines';
import { Flight } from '../../types/flight';
import { formatPrice } from '../../lib/currency';
import {
  X,
  Settings,
  Building2,
  PlusCircle,
  RefreshCw,
  Database,
  AlertTriangle,
  UserCheck,
} from 'lucide-react';

interface AdminModalProps {
  onClose: () => void;
}

export function AdminModal({ onClose }: AdminModalProps) {
  const {
    activeAgencyId,
    setActiveAgencyId,
    setPortalMode,
    allFlights,
    bookings,
    addCustomFlight,
    resetDemoData,
    currency,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'agency' | 'add-flight' | 'stats'>('agency');

  // Custom flight form state
  const [airlineCode, setAirlineCode] = useState('AH');
  const [flightNumber, setFlightNumber] = useState('AH 1088');
  const [aircraft, setAircraft] = useState('Boeing 737-800');
  const [originCode, setOriginCode] = useState('ALG');
  const [destinationCode, setDestinationCode] = useState('ORY');
  const [departureTime, setDepartureTime] = useState('09:00');
  const [arrivalTime, setArrivalTime] = useState('12:15');
  const [durationMinutes, setDurationMinutes] = useState(135);
  const [stops, setStops] = useState(0);
  const [netPriceDZD, setNetPriceDZD] = useState(31500);
  const [publicPriceDZD, setPublicPriceDZD] = useState(34900);
  const [baggageChecked, setBaggageChecked] = useState('1x23 kg en soute');
  const [baggageCabin, setBaggageCabin] = useState('1x10 kg cabine');

  const handleCreateCustomFlight = (e: React.FormEvent) => {
    e.preventDefault();
    const newFlight: Flight = {
      id: `custom-${Math.random().toString(36).substring(2, 8)}`,
      airlineCode,
      flightNumber,
      aircraft,
      originCode,
      destinationCode,
      departureTime,
      arrivalTime,
      durationMinutes: Number(durationMinutes),
      stops: Number(stops),
      baggageChecked,
      baggageCabin,
      isRefundable: true,
      isChangeable: true,
      netPriceDZD: Number(netPriceDZD),
      publicPriceDZD: Number(publicPriceDZD),
      seatsAvailable: 25,
      tags: ['Vol Direct', 'Nouveau Vol GDS'],
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    };
    addCustomFlight(newFlight);
    setActiveTab('stats');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full border border-slate-200 overflow-hidden my-6 animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 font-extrabold flex items-center justify-center">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-base">
                Panneau d&apos;Administration & Contrôleur de Démo
              </div>
              <div className="text-xs text-slate-400">
                DzAirTicket Platform — B2B Agences & B2C Particuliers
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="bg-slate-50 px-6 py-3 border-b border-slate-200 flex items-center gap-3">
          <button
            onClick={() => setActiveTab('agency')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === 'agency'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Changer de compte Agence (B2B)</span>
          </button>

          <button
            onClick={() => setActiveTab('add-flight')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === 'add-flight'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Ajouter un vol GDS</span>
          </button>

          <button
            onClick={() => setActiveTab('stats')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === 'stats'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>Statistiques & Reset</span>
          </button>
        </div>

        {/* Tab Contents */}
        <div className="p-6 max-h-[65vh] overflow-y-auto">
          {/* TAB 1: SWITCH AGENCY */}
          {activeTab === 'agency' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-extrabold text-slate-800 text-base">
                  Sélectionnez l&apos;Agence de Voyages connectée pour le test B2B
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  En basculant d&apos;agence, vous verrez son solde propre, ses marges configurées et son en-tête en
                  Marque Blanche.
                </p>
              </div>

              <div className="space-y-3">
                {AGENCIES.map((ag) => {
                  const isSelected =
                    ag.id === activeAgencyId || ag.code === activeAgencyId;
                  return (
                    <div
                      key={ag.id}
                      onClick={() => {
                        setActiveAgencyId(ag.id);
                        setPortalMode('B2B');
                      }}
                      className={`border-2 rounded-2xl p-4 cursor-pointer transition-all flex items-center justify-between ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/50'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-blue-600 text-white font-black text-sm flex items-center justify-center">
                          {ag.code.substring(3, 6)}
                        </div>
                        <div>
                          <div className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                            <span>{ag.name}</span>
                            <span className="text-xs font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                              {ag.code}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500">
                            Contact : {ag.contactPerson} — {ag.address}
                          </div>
                          <div className="text-xs text-emerald-700 font-bold mt-1">
                            Solde crédit disponible :{' '}
                            {formatPrice(ag.creditBalanceDZD, currency)}
                          </div>
                        </div>
                      </div>

                      {isSelected && (
                        <span className="bg-blue-600 text-white text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1">
                          <UserCheck className="w-4 h-4" /> Connectée
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  onClick={onClose}
                  className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-6 py-2.5 rounded-xl text-xs"
                >
                  Valider et fermer
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: ADD CUSTOM FLIGHT */}
          {activeTab === 'add-flight' && (
            <form onSubmit={handleCreateCustomFlight} className="space-y-4">
              <div>
                <h3 className="font-extrabold text-slate-800 text-base">
                  Ajouter un vol personnalisé au catalogue GDS
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Idéal pour simuler de nouvelles liaisons algériennes ou des vols charters Omra.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Compagnie Aérienne
                  </label>
                  <select
                    value={airlineCode}
                    onChange={(e) => setAirlineCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-sm text-slate-800 focus:outline-none"
                  >
                    {AIRLINES.map((a) => (
                      <option key={a.code} value={a.code}>
                        {a.name} ({a.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Numéro de Vol (ex: AH 1088)
                  </label>
                  <input
                    type="text"
                    value={flightNumber}
                    onChange={(e) => setFlightNumber(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-sm text-slate-800 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Appareil (ex: Boeing 737-800, A330)
                  </label>
                  <input
                    type="text"
                    value={aircraft}
                    onChange={(e) => setAircraft(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-sm text-slate-800 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Départ (Code Aéroport, ex: ALG)
                  </label>
                  <input
                    type="text"
                    value={originCode}
                    onChange={(e) => setOriginCode(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold font-mono text-sm text-slate-800 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Arrivée (Code Aéroport, ex: ORY, IST, DXB)
                  </label>
                  <input
                    type="text"
                    value={destinationCode}
                    onChange={(e) => setDestinationCode(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold font-mono text-sm text-slate-800 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Heure de Départ
                  </label>
                  <input
                    type="time"
                    value={departureTime}
                    onChange={(e) => setDepartureTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-sm text-slate-800 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Heure d&apos;Arrivée
                  </label>
                  <input
                    type="time"
                    value={arrivalTime}
                    onChange={(e) => setArrivalTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-sm text-slate-800 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Durée (en minutes)
                  </label>
                  <input
                    type="number"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-sm text-slate-800 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Escales (0 = Direct, 1 = 1 Escale)
                  </label>
                  <input
                    type="number"
                    value={stops}
                    onChange={(e) => setStops(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-sm text-slate-800 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Bagage en soute
                  </label>
                  <input
                    type="text"
                    value={baggageChecked}
                    onChange={(e) => setBaggageChecked(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-sm text-slate-800 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Bagage en cabine
                  </label>
                  <input
                    type="text"
                    value={baggageCabin}
                    onChange={(e) => setBaggageCabin(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-sm text-slate-800 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Tarif Net Agence B2B (DZD)
                  </label>
                  <input
                    type="number"
                    value={netPriceDZD}
                    onChange={(e) => setNetPriceDZD(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-sm text-blue-700 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Tarif Public B2C (DZD)
                  </label>
                  <input
                    type="number"
                    value={publicPriceDZD}
                    onChange={(e) => setPublicPriceDZD(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-sm text-emerald-700 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end">
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold px-6 py-2.5 rounded-xl text-xs flex items-center gap-1.5 shadow-sm"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Ajouter au catalogue</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: STATS & RESET */}
          {activeTab === 'stats' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-extrabold text-slate-800 text-base">
                  Statistiques en temps réel de la plateforme
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Vue d&apos;ensemble de la base de données de démonstration DzAirTicket
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                  <div className="text-xs font-bold text-slate-500 uppercase">
                    Total Vols au catalogue
                  </div>
                  <div className="font-black text-2xl text-slate-900 mt-1">
                    {allFlights.length}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      lignes internationales
                    </span>
                  </div>
                </div>

                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                  <div className="text-xs font-bold text-slate-500 uppercase">
                    Réservations PNR créées
                  </div>
                  <div className="font-black text-2xl text-emerald-700 mt-1">
                    {bookings.length}{' '}
                    <span className="text-xs font-normal text-slate-500">PNR</span>
                  </div>
                </div>

                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                  <div className="text-xs font-bold text-slate-500 uppercase">
                    Aéroports Desservis
                  </div>
                  <div className="font-black text-2xl text-blue-700 mt-1">
                    {AIRPORTS.length}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      aéroports
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 flex items-center justify-between">
                <div>
                  <div className="font-bold text-rose-900 text-sm flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                    <span>Réinitialiser les données de démonstration</span>
                  </div>
                  <div className="text-xs text-rose-700 mt-0.5">
                    Restaure les réservations initiales et réinitialise les soldes et marges
                  </div>
                </div>
                <button
                  onClick={() => {
                    if (confirm('Réinitialiser toutes les données de test ?')) {
                      resetDemoData();
                      onClose();
                    }
                  }}
                  className="bg-rose-600 hover:bg-rose-500 text-white font-extrabold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-colors"
                >
                  <RefreshCw className="w-4 h-4" /> Réinitialiser
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
