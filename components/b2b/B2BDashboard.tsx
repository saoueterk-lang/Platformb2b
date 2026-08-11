'use client';

import React, { useState } from 'react';
import { useApp } from '../../lib/context/AppContext';
import { Booking } from '../../types/flight';
import { formatPrice } from '../../lib/currency';
import { AIRLINES } from '../../data/airlines';
import { AirlineLogo } from '../common/AirlineLogo';
import {
  Wallet,
  TrendingUp,
  Ticket,
  Clock,
  ShieldCheck,
  PlusCircle,
  FileText,
  CheckCircle2,
  XCircle,
  Sliders,
  Users,
  Search,
} from 'lucide-react';

interface B2BDashboardProps {
  onOpenETicket: (booking: Booking) => void;
  onOpenRechargeModal: () => void;
  onGoToSearch: () => void;
}

export function B2BDashboard({
  onOpenETicket,
  onOpenRechargeModal,
  onGoToSearch,
}: B2BDashboardProps) {
  const {
    activeAgency,
    currency,
    bookings,
    updateBookingStatus,
    updateAgencyMarkup,
    addNotification,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'queue' | 'markups' | 'team'>('queue');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [searchPnr, setSearchPnr] = useState('');

  // Filter B2B bookings
  const b2bBookings = bookings.filter((b) => b.portalType === 'B2B');
  const filteredBookings = b2bBookings.filter((b) => {
    const statusMatch =
      filterStatus === 'ALL' || b.status === filterStatus;
    const searchMatch =
      !searchPnr ||
      b.pnr.toLowerCase().includes(searchPnr.toLowerCase()) ||
      b.passengers.some(
        (p) =>
          p.firstName.toLowerCase().includes(searchPnr.toLowerCase()) ||
          p.lastName.toLowerCase().includes(searchPnr.toLowerCase())
      );
    return statusMatch && searchMatch;
  });

  // Stats
  const ticketedCount = b2bBookings.filter((b) => b.status === 'TICKETED').length;
  const holdCount = b2bBookings.filter((b) => b.status === 'HOLD').length;

  const totalNetConsumedDZD = b2bBookings
    .filter((b) => b.status === 'TICKETED')
    .reduce((acc, b) => acc + b.netTotalDZD, 0);

  const totalMarkupGeneratedDZD = b2bBookings
    .filter((b) => b.status === 'TICKETED')
    .reduce((acc, b) => acc + b.markupTotalDZD, 0);

  // Local markup editing state
  const [editingAirline, setEditingAirline] = useState<string>('AH');
  const [markupType, setMarkupType] = useState<'FIXED' | 'PERCENT'>('FIXED');
  const [markupValue, setMarkupValue] = useState<number>(2500);

  const handleSaveMarkup = () => {
    updateAgencyMarkup(activeAgency.id, editingAirline, markupType, markupValue);
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Welcome & Wallet Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Wallet balance */}
        <div className="bg-gradient-to-br from-blue-900 to-slate-900 rounded-3xl p-5 text-white shadow-lg border border-blue-800/80 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-extrabold tracking-wider text-blue-300">
              Solde Crédit Agence
            </span>
            <Wallet className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="my-3">
            <div className="font-black text-3xl tracking-tight text-white">
              {formatPrice(activeAgency.creditBalanceDZD, currency)}
            </div>
            <div className="text-xs text-slate-400 mt-1">
              Plafond autorisé :{' '}
              <span className="text-slate-200">
                {formatPrice(activeAgency.creditLimitDZD, currency)}
              </span>
            </div>
          </div>
          <button
            onClick={onOpenRechargeModal}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors shadow-sm"
          >
            <PlusCircle className="w-4 h-4" /> Recharger le compte par virement / CCP
          </button>
        </div>

        {/* Total Markup Generated */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-extrabold tracking-wider text-slate-400">
              Marge Brute Réalisée
            </span>
            <TrendingUp className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="my-3">
            <div className="font-black text-3xl text-emerald-600">
              {formatPrice(totalMarkupGeneratedDZD, currency)}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Profit net sur vos émissions de billets
            </div>
          </div>
          <button
            onClick={() => setActiveTab('markups')}
            className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
          >
            Ajuster mes marges par compagnie &rarr;
          </button>
        </div>

        {/* Ticketed Count */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-extrabold tracking-wider text-slate-400">
              Billets Émis (IATA)
            </span>
            <Ticket className="w-5 h-5 text-blue-600" />
          </div>
          <div className="my-3">
            <div className="font-black text-3xl text-slate-900">
              {ticketedCount} <span className="text-base font-normal text-slate-500">billets</span>
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Total net émis : {formatPrice(totalNetConsumedDZD, currency)}
            </div>
          </div>
          <div className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
            <ShieldCheck className="w-4 h-4" /> Billets avec PNR IATA
          </div>
        </div>

        {/* Hold Count */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-extrabold tracking-wider text-slate-400">
              En Option (Time Limit)
            </span>
            <Clock className="w-5 h-5 text-amber-500" />
          </div>
          <div className="my-3">
            <div className="font-black text-3xl text-slate-900">
              {holdCount} <span className="text-base font-normal text-slate-500">options</span>
            </div>
            <div className="text-xs text-amber-600 font-semibold mt-1">
              En attente d&apos;émission avant expiration
            </div>
          </div>
          <button
            onClick={() => setFilterStatus('HOLD')}
            className="text-xs font-bold text-slate-700 hover:text-slate-900"
          >
            Voir les options à émettre &rarr;
          </button>
        </div>
      </div>

      {/* Main Tabs Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('queue')}
            className={`px-5 py-2.5 rounded-2xl font-extrabold text-sm transition-all flex items-center gap-2 ${
              activeTab === 'queue'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Ticket className="w-4 h-4" />
            <span>File d&apos;émission & PNRs ({b2bBookings.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('markups')}
            className={`px-5 py-2.5 rounded-2xl font-extrabold text-sm transition-all flex items-center gap-2 ${
              activeTab === 'markups'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Configuration de la Marge B2B</span>
          </button>

          <button
            onClick={() => setActiveTab('team')}
            className={`px-5 py-2.5 rounded-2xl font-extrabold text-sm transition-all flex items-center gap-2 ${
              activeTab === 'team'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Équipe & Agents (Sous-comptes)</span>
          </button>
        </div>

        <button
          onClick={onGoToSearch}
          className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold px-5 py-2.5 rounded-2xl text-xs flex items-center gap-2 shadow-sm transition-colors"
        >
          <Search className="w-4 h-4" /> Nouvelle réservation GDS
        </button>
      </div>

      {/* TAB 1: BOOKING QUEUE (PNRs) */}
      {activeTab === 'queue' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="bg-white rounded-2xl p-4 border border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'ALL', label: 'Toutes les réservations' },
                { id: 'TICKETED', label: 'Émis (Ticketed)' },
                { id: 'HOLD', label: 'En Option (Time Limit)' },
                { id: 'CANCELLED', label: 'Annulés' },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => setFilterStatus(item.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    filterStatus === item.id
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="relative min-w-[260px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchPnr}
                onChange={(e) => setSearchPnr(e.target.value)}
                placeholder="Rechercher PNR ou nom client..."
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Bookings Table */}
          <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-extrabold text-slate-500 uppercase tracking-wider">
                    <th className="p-4">PNR</th>
                    <th className="p-4">Vol & Route</th>
                    <th className="p-4">Client / Passagers</th>
                    <th className="p-4">Tarif Net</th>
                    <th className="p-4">Marge</th>
                    <th className="p-4">Prix Client (Sell)</th>
                    <th className="p-4">Statut</th>
                    <th className="p-4 text-right">Actions GDS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBookings.map((b) => (
                    <tr key={b.pnr} className="hover:bg-slate-50 transition-colors">
                      <td className="p-4">
                        <span className="font-mono font-black text-slate-900 text-base">
                          {b.pnr}
                        </span>
                        {b.eTicketNumber && (
                          <div className="text-[10px] text-slate-400 font-mono">
                            {b.eTicketNumber}
                          </div>
                        )}
                      </td>

                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <AirlineLogo
                            code={b.flight.airlineCode}
                            className="w-7 h-7 text-[10px]"
                          />
                          <div>
                            <div className="font-bold text-slate-800 text-xs">
                              {b.flight.flightNumber} ({b.flight.originCode} ✈{' '}
                              {b.flight.destinationCode})
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {b.departureDate} — {b.flight.departureTime}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="p-4">
                        <div className="font-bold text-slate-900 text-xs">
                          {b.passengers[0]?.firstName} {b.passengers[0]?.lastName}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {b.passengers.length} passager
                          {b.passengers.length > 1 ? 's' : ''}
                        </div>
                      </td>

                      <td className="p-4 font-bold text-slate-700 text-xs">
                        {formatPrice(b.netTotalDZD, currency)}
                      </td>

                      <td className="p-4">
                        <span className="bg-emerald-50 text-emerald-800 font-extrabold text-xs px-2 py-0.5 rounded">
                          +{formatPrice(b.markupTotalDZD, currency)}
                        </span>
                      </td>

                      <td className="p-4 font-black text-slate-900 text-sm">
                        {formatPrice(b.sellTotalDZD, currency)}
                      </td>

                      <td className="p-4">
                        {b.status === 'TICKETED' ? (
                          <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 text-xs font-extrabold px-2.5 py-1 rounded-full border border-emerald-300">
                            <ShieldCheck className="w-3.5 h-3.5" /> Émis
                          </span>
                        ) : b.status === 'HOLD' ? (
                          <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-800 text-xs font-extrabold px-2.5 py-1 rounded-full border border-amber-300">
                            <Clock className="w-3.5 h-3.5" /> En option
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-rose-100 text-rose-800 text-xs font-extrabold px-2.5 py-1 rounded-full border border-rose-300">
                            Annulé
                          </span>
                        )}
                      </td>

                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* If hold, offer button to ticket now */}
                          {b.status === 'HOLD' && (
                            <button
                              onClick={() => updateBookingStatus(b.pnr, 'TICKETED')}
                              className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-2.5 py-1.5 rounded-lg transition-colors"
                              title="Émettre le billet IATA et débiter le solde agence"
                            >
                              Émettre maintenant
                            </button>
                          )}

                          <button
                            onClick={() => onOpenETicket(b)}
                            className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1"
                            title="Télécharger E-Ticket Marque Blanche"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Billet PDF</span>
                          </button>

                          {b.status !== 'CANCELLED' && (
                            <button
                              onClick={() => {
                                if (
                                  confirm(
                                    `Voulez-vous vraiment annuler la réservation PNR : ${b.pnr} ?`
                                  )
                                ) {
                                  updateBookingStatus(b.pnr, 'CANCELLED');
                                }
                              }}
                              className="text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg transition-colors"
                              title="Annuler le PNR / Demande de remboursement"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredBookings.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-500 text-sm">
                        Aucune réservation dans la file B2B pour le moment. Lancez une recherche pour créer un PNR.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MARKUP CONFIGURATION */}
      {activeTab === 'markups' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Default Markup & Form */}
          <div className="md:col-span-5 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-6">
            <div>
              <h3 className="font-extrabold text-slate-800 text-lg flex items-center gap-2">
                <Sliders className="w-5 h-5 text-blue-600" />
                <span>Régler ma Marge B2B</span>
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                La marge est ajoutée automatiquement au Tarif Net de la compagnie lors de la recherche et
                sur les billets en Marque Blanche.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Compagnie Aérienne à configurer
                </label>
                <select
                  value={editingAirline}
                  onChange={(e) => {
                    setEditingAirline(e.target.value);
                    const current = activeAgency.airlineMarkups[e.target.value];
                    if (current) {
                      setMarkupType(current.type);
                      setMarkupValue(current.value);
                    } else {
                      setMarkupType(activeAgency.defaultMarkupType);
                      setMarkupValue(activeAgency.defaultMarkupValue);
                    }
                  }}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white font-bold text-sm text-slate-800 focus:outline-none focus:border-blue-500"
                >
                  {AIRLINES.map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.name} ({a.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Type de marge
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setMarkupType('FIXED')}
                    className={`py-2 px-3 rounded-xl text-xs font-extrabold transition-all border ${
                      markupType === 'FIXED'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Montant fixe en Dinar (DZD)
                  </button>
                  <button
                    onClick={() => setMarkupType('PERCENT')}
                    className={`py-2 px-3 rounded-xl text-xs font-extrabold transition-all border ${
                      markupType === 'PERCENT'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Pourcentage (%)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Valeur de la marge
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={markupValue}
                    onChange={(e) => setMarkupValue(Number(e.target.value))}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white font-black text-lg text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 font-bold text-slate-400">
                    {markupType === 'FIXED' ? 'DA' : '%'}
                  </span>
                </div>
              </div>

              <button
                onClick={handleSaveMarkup}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-extrabold py-3 rounded-xl shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-5 h-5" />
                <span>Enregistrer la marge</span>
              </button>
            </div>
          </div>

          {/* Current Active Markups List */}
          <div className="md:col-span-7 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div>
              <h3 className="font-extrabold text-slate-800 text-base">
                Récapitulatif des Marges Agence — {activeAgency.name}
              </h3>
              <p className="text-xs text-slate-500">
                Marge par défaut sur toutes les compagnies :{' '}
                <strong className="text-emerald-700">
                  +{activeAgency.defaultMarkupValue}{' '}
                  {activeAgency.defaultMarkupType === 'FIXED' ? 'DA' : '%'}
                </strong>
              </p>
            </div>

            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 font-bold text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4">Compagnie</th>
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4">Marge Configurée</th>
                    <th className="py-2.5 px-4">Exemple (Vol à 40 000 DA Net)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {AIRLINES.map((a) => {
                    const custom = activeAgency.airlineMarkups[a.code];
                    const val = custom ? custom.value : activeAgency.defaultMarkupValue;
                    const type = custom ? custom.type : activeAgency.defaultMarkupType;
                    const exampleSell =
                      type === 'FIXED' ? 40000 + val : 40000 + Math.round((40000 * val) / 100);

                    return (
                      <tr key={a.code} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-bold text-slate-800 flex items-center gap-2">
                          <AirlineLogo code={a.code} className="w-6 h-6 text-[10px]" />
                          <span>{a.name}</span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="bg-slate-100 text-slate-700 font-semibold px-2 py-0.5 rounded">
                            {type === 'FIXED' ? 'Fixe (DA)' : 'Pourcentage'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-black text-blue-700 text-sm">
                          +{val} {type === 'FIXED' ? 'DA' : '%'}
                        </td>
                        <td className="py-3 px-4 font-extrabold text-emerald-700">
                          {exampleSell.toLocaleString('fr-DZ')} DA
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: TEAM / SUB-AGENTS */}
      {activeTab === 'team' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-extrabold text-slate-800 text-lg">
                Gestion des Sous-Agents et Guichetiers — {activeAgency.name}
              </h3>
              <p className="text-xs text-slate-500">
                Gérez les permissions de votre équipe pour l&apos;émission des billets GDS
              </p>
            </div>
            <button
              onClick={() =>
                addNotification('Invitation envoyée à un nouveau sous-agent !', 'success')
              }
              className="bg-blue-600 hover:bg-blue-500 text-white font-extrabold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5"
            >
              Ajouter un sous-agent
            </button>
          </div>

          <div className="border border-slate-200 rounded-2xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 font-bold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Nom de l&apos;agent</th>
                  <th className="py-3 px-4">Rôle / Poste</th>
                  <th className="py-3 px-4">Émissions ce mois</th>
                  <th className="py-3 px-4">Plafond d&apos;émission</th>
                  <th className="py-3 px-4">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[
                  {
                    name: 'Karim Benali (Directeur Principal)',
                    role: 'Administrateur Agence',
                    sales: '18 billets (840 000 DA)',
                    limit: 'Illimité',
                    status: 'Actif',
                  },
                  {
                    name: 'Samia Khelifi (Guichetière Oran)',
                    role: 'Agent de billetterie GDS',
                    sales: '12 billets (520 000 DA)',
                    limit: '500 000 DA / jour',
                    status: 'Actif',
                  },
                  {
                    name: 'Mohamed Reda (Commercial B2B)',
                    role: 'Responsable Groupes & Omra',
                    sales: '9 billets (790 000 DA)',
                    limit: '1 000 000 DA / jour',
                    status: 'Actif',
                  },
                ].map((agent, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4 font-bold text-slate-900">{agent.name}</td>
                    <td className="py-3.5 px-4 text-slate-600">{agent.role}</td>
                    <td className="py-3.5 px-4 font-bold text-emerald-700">{agent.sales}</td>
                    <td className="py-3.5 px-4 font-mono">{agent.limit}</td>
                    <td className="py-3.5 px-4">
                      <span className="bg-emerald-100 text-emerald-800 text-[11px] font-extrabold px-2 py-0.5 rounded-full">
                        {agent.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
