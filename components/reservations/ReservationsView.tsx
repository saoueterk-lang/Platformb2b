'use client';

import React, { useState } from 'react';
import { useApp } from '../../lib/context/AppContext';
import { Booking } from '../../types/flight';
import { formatPrice } from '../../lib/currency';
import { AirlineLogo } from '../common/AirlineLogo';
import {
  Search,
  FileText,
  ShieldCheck,
  Clock,
  XCircle,
  User,
  Plane,
} from 'lucide-react';

interface ReservationsViewProps {
  onOpenETicket: (booking: Booking) => void;
  onGoToSearch: () => void;
}

export function ReservationsView({
  onOpenETicket,
  onGoToSearch,
}: ReservationsViewProps) {
  const { bookings, updateBookingStatus, currency } = useApp();

  const [pnrInput, setPnrInput] = useState('');
  const [lastNameInput, setLastNameInput] = useState('');
  const [searched, setSearched] = useState(false);

  // If user searched for PNR, show match; otherwise show recent bookings
  const matchedBookings = searched
    ? bookings.filter((b) => {
        const pnrMatch =
          !pnrInput ||
          b.pnr.toUpperCase().includes(pnrInput.trim().toUpperCase());
        const nameMatch =
          !lastNameInput ||
          b.passengers.some((p) =>
            p.lastName
              .toLowerCase()
              .includes(lastNameInput.trim().toLowerCase())
          );
        return pnrMatch && nameMatch;
      })
    : bookings;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearched(true);
  };

  const handleResetSearch = () => {
    setPnrInput('');
    setLastNameInput('');
    setSearched(false);
  };

  return (
    <div className="space-y-8 py-4">
      {/* Search Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 to-blue-950 rounded-3xl p-8 text-white shadow-xl border border-slate-800">
        <div className="max-w-2xl">
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
            Retrouver ma réservation & Télécharger mon billet E-Ticket
          </h2>
          <p className="text-sm text-slate-300 mt-1">
            Saisissez votre référence PNR (ex: DZA89X, SAH401, OMR991) ou consultez l&apos;historique de vos émissions.
          </p>
        </div>

        <form
          onSubmit={handleSearch}
          className="mt-6 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
        >
          <div className="sm:col-span-5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
              Référence de réservation (PNR)
            </label>
            <input
              type="text"
              value={pnrInput}
              onChange={(e) => setPnrInput(e.target.value.toUpperCase())}
              placeholder="Ex : DZA89X, SAH401, OMR991"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-white font-mono font-bold text-sm focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="sm:col-span-5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
              Nom du passager (optionnel)
            </label>
            <input
              type="text"
              value={lastNameInput}
              onChange={(e) => setLastNameInput(e.target.value)}
              placeholder="Ex : Benabdallah, Brahimi"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-white font-semibold text-sm focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="sm:col-span-2 flex gap-2">
            <button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <Search className="w-4 h-4" /> Chercher
            </button>
          </div>
        </form>

        {searched && (
          <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
            <span>
              Résultats pour PNR &quot;{pnrInput || 'Tous'}&quot; : {matchedBookings.length} trouvé(s)
            </span>
            <button
              onClick={handleResetSearch}
              className="text-emerald-400 hover:underline font-bold"
            >
              Afficher toutes les réservations
            </button>
          </div>
        )}
      </div>

      {/* Bookings List Cards */}
      <div className="space-y-4">
        {matchedBookings.map((b) => (
          <div
            key={b.pnr}
            className="bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-all p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
          >
            {/* Col 1: PNR and Status */}
            <div className="md:col-span-3 space-y-2">
              <div className="flex items-center gap-2">
                <span className="font-mono font-black text-2xl text-slate-900 tracking-wider">
                  {b.pnr}
                </span>
                {b.portalType === 'B2B' && (
                  <span className="text-[10px] bg-blue-100 text-blue-800 font-bold px-2 py-0.5 rounded">
                    B2B Pro
                  </span>
                )}
              </div>
              <div>
                {b.status === 'TICKETED' ? (
                  <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-1 rounded-full border border-emerald-300">
                    <ShieldCheck className="w-3.5 h-3.5" /> Émis ({b.eTicketNumber})
                  </span>
                ) : b.status === 'HOLD' ? (
                  <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-800 text-xs font-bold px-2.5 py-1 rounded-full border border-amber-300">
                    <Clock className="w-3.5 h-3.5" /> En option (Time Limit 48h)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 bg-rose-100 text-rose-800 text-xs font-bold px-2.5 py-1 rounded-full border border-rose-300">
                    <XCircle className="w-3.5 h-3.5" /> Annulé
                  </span>
                )}
              </div>
            </div>

            {/* Col 2: Route & Flight */}
            <div className="md:col-span-4 flex items-center gap-3">
              <AirlineLogo code={b.flight.airlineCode} className="w-10 h-10 text-xs" />
              <div>
                <div className="font-extrabold text-slate-900 text-base">
                  {b.flight.originCode} ✈ {b.flight.destinationCode}
                </div>
                <div className="text-xs font-semibold text-slate-500">
                  Vol : <span className="text-slate-800">{b.flight.flightNumber}</span> — Date :{' '}
                  <span className="text-slate-800">{b.departureDate}</span>
                </div>
                <div className="text-xs text-slate-400">
                  Départ {b.flight.departureTime} — Arrivée {b.flight.arrivalTime}
                </div>
              </div>
            </div>

            {/* Col 3: Passengers & Price */}
            <div className="md:col-span-3 text-xs space-y-1">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <User className="w-4 h-4 text-emerald-600" />
                <span>
                  {b.passengers[0]?.firstName} {b.passengers[0]?.lastName}
                  {b.passengers.length > 1 ? ` (+${b.passengers.length - 1} autre)` : ''}
                </span>
              </div>
              <div className="text-slate-500">
                Passeport : <span className="font-mono">{b.passengers[0]?.passportNumber}</span>
              </div>
              <div className="font-black text-slate-900 text-sm pt-1">
                Total : {formatPrice(b.sellTotalDZD, currency)}
              </div>
            </div>

            {/* Col 4: Action Buttons */}
            <div className="md:col-span-2 text-right flex flex-col sm:flex-row md:flex-col gap-2 justify-end">
              <button
                onClick={() => onOpenETicket(b)}
                className="w-full bg-slate-900 hover:bg-emerald-600 text-white font-bold text-xs py-2.5 px-4 rounded-xl transition-colors flex items-center justify-center gap-1.5 shadow-sm"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Billet E-Ticket</span>
              </button>
              {b.status === 'HOLD' && (
                <button
                  onClick={() => updateBookingStatus(b.pnr, 'TICKETED')}
                  className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs py-2 px-3 rounded-xl transition-colors"
                >
                  Émettre le Billet
                </button>
              )}
            </div>
          </div>
        ))}

        {matchedBookings.length === 0 && (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 text-slate-500 space-y-4">
            <Plane className="w-12 h-12 text-slate-300 mx-auto transform -rotate-45" />
            <div>
              <div className="font-extrabold text-slate-800 text-base">
                Aucune réservation trouvée
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Nous n&apos;avons pas trouvé de réservation correspondant à la référence saisie.
              </p>
            </div>
            <button
              onClick={onGoToSearch}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-6 py-2.5 rounded-xl inline-flex items-center gap-2"
            >
              Rechercher un vol
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
