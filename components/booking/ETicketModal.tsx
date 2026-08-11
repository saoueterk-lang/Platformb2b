'use client';

import React, { useState } from 'react';
import { useApp } from '../../lib/context/AppContext';
import { Booking } from '../../types/flight';
import { AirlineLogo } from '../common/AirlineLogo';
import { formatPrice } from '../../lib/currency';
import {
  X,
  Printer,
  Download,
  QrCode,
  ShieldCheck,
  Building2,
  FileText,
  Plane,
  Eye,
  EyeOff,
  Phone,
} from 'lucide-react';

interface ETicketModalProps {
  booking: Booking;
  onClose: () => void;
}

export function ETicketModal({ booking, onClose }: ETicketModalProps) {
  const { portalMode, currency, activeAgency, addNotification } = useApp();

  // White label toggle for B2B mode
  const [whiteLabel, setWhiteLabel] = useState(portalMode === 'B2B');
  const [showNetPrice, setShowNetPrice] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = () => {
    addNotification('Billet PDF IATA téléchargé avec succès !', 'success');
  };

  const handleSendWhatsApp = () => {
    addNotification(
      `Lien du billet envoyé par WhatsApp au client (${booking.contactPhone})`,
      'success'
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full border border-slate-200 overflow-hidden my-6 print:my-0 print:shadow-none print:border-none animate-in zoom-in-95 duration-200">
        {/* Top Control Bar (Non printed) */}
        <div className="bg-slate-900 text-white p-4 flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-400" />
            <span className="font-bold text-sm">
              Billet Électronique & Voucher — PNR : {booking.pnr}
            </span>
            <span
              className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                booking.status === 'TICKETED'
                  ? 'bg-emerald-900 text-emerald-300 border border-emerald-600'
                  : 'bg-amber-900 text-amber-300 border border-amber-600'
              }`}
            >
              {booking.status === 'TICKETED' ? 'ÉMIS (TICKETED)' : 'EN OPTION (HOLD)'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {portalMode === 'B2B' && (
              <button
                onClick={() => setWhiteLabel(!whiteLabel)}
                className={`text-xs font-bold px-3 py-1.5 rounded-xl border transition-colors flex items-center gap-1.5 ${
                  whiteLabel
                    ? 'bg-blue-600 text-white border-blue-400'
                    : 'bg-slate-800 text-slate-300 border-slate-700'
                }`}
                title="En mode Marque Blanche, l'en-tête est celle de votre agence et les tarifs nets sont cachés"
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>{whiteLabel ? 'Marque Blanche (Agence)' : 'En-tête standard'}</span>
              </button>
            )}

            {portalMode === 'B2B' && (
              <button
                onClick={() => setShowNetPrice(!showNetPrice)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
                title={showNetPrice ? 'Cacher le prix net' : 'Afficher le prix net agence'}
              >
                {showNetPrice ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            )}

            <button
              onClick={handlePrint}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3.5 py-1.5 rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-sm"
            >
              <Printer className="w-4 h-4" /> Imprimer / PDF
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Ticket Voucher Body */}
        <div className="p-8 space-y-6 print:p-4 print:space-y-4">
          {/* Ticket Header: White label vs DzAirTicket */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-dashed border-slate-200 pb-5">
            {whiteLabel && portalMode === 'B2B' ? (
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-extrabold text-lg">
                  {booking.agencyName?.substring(0, 3) || 'AG'}
                </div>
                <div>
                  <div className="font-black text-xl text-slate-900 leading-tight">
                    {booking.agencyName || activeAgency.name}
                  </div>
                  <div className="text-xs text-slate-500">
                    Agence de voyages & billetterie IATA — Algérie
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {activeAgency.phone} — {activeAgency.email}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-blue-600 flex items-center justify-center text-white">
                  <Plane className="w-6 h-6 transform -rotate-45" />
                </div>
                <div>
                  <div className="font-black text-2xl text-slate-900 tracking-tight">
                    DzAirTicket
                  </div>
                  <div className="text-xs text-slate-500">
                    Portail Officiel Billetterie Aérienne Algérie - Monde
                  </div>
                </div>
              </div>
            )}

            {/* PNR Code Box */}
            <div className="text-right">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Référence PNR / Booking
              </div>
              <div className="font-mono font-black text-3xl text-slate-900 tracking-widest my-0.5">
                {booking.pnr}
              </div>
              <div className="text-xs text-emerald-700 font-bold">
                {booking.eTicketNumber
                  ? `E-Ticket IATA : ${booking.eTicketNumber}`
                  : 'Réservation en option (Hold)'}
              </div>
            </div>
          </div>

          {/* Flight Details Section */}
          <div className="bg-slate-50 rounded-3xl p-5 border border-slate-200/80">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4 pb-3 border-b border-slate-200/70">
              <div className="flex items-center gap-3">
                <AirlineLogo
                  code={booking.flight.airlineCode}
                  className="w-11 h-11 text-xs"
                />
                <div>
                  <div className="font-extrabold text-slate-900 text-base">
                    Vol {booking.flight.flightNumber} —{' '}
                    <span className="text-slate-500 font-semibold">
                      {booking.flight.aircraft}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500">
                    Date de départ :{' '}
                    <strong className="text-slate-800">{booking.departureDate}</strong> —{' '}
                    Classe :{' '}
                    <strong className="text-slate-800">
                      {booking.selectedClass === 'BUSINESS'
                        ? 'Affaires'
                        : 'Économique'}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="text-right">
                <div className="text-xs text-slate-400">Statut du vol</div>
                <div className="font-bold text-emerald-700 text-sm flex items-center gap-1">
                  <ShieldCheck className="w-4 h-4" /> Confirmé
                </div>
              </div>
            </div>

            {/* Flight Times Schedule */}
            <div className="grid grid-cols-3 gap-4 items-center py-2">
              <div>
                <div className="text-xs font-semibold text-slate-400">Départ</div>
                <div className="font-black text-2xl text-slate-900">
                  {booking.flight.departureTime}
                </div>
                <div className="font-extrabold text-slate-700">
                  {booking.flight.originCode}
                </div>
              </div>

              <div className="text-center">
                <div className="text-xs text-slate-500 font-semibold">
                  Durée : {Math.floor(booking.flight.durationMinutes / 60)}h{' '}
                  {booking.flight.durationMinutes % 60}m
                </div>
                <div className="w-full h-0.5 bg-slate-300 my-2 relative">
                  <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-slate-50 px-2 text-slate-400 font-bold text-[10px]">
                    {booking.flight.stops === 0 ? 'Direct' : '1 Escale'}
                  </span>
                </div>
              </div>

              <div className="text-right">
                <div className="text-xs font-semibold text-slate-400">Arrivée</div>
                <div className="font-black text-2xl text-slate-900">
                  {booking.flight.arrivalTime}
                </div>
                <div className="font-extrabold text-slate-700">
                  {booking.flight.destinationCode}
                </div>
              </div>
            </div>

            {/* Baggage rules */}
            <div className="mt-4 pt-3 border-t border-slate-200/70 flex flex-wrap items-center justify-between text-xs text-slate-600">
              <div>
                Bagage en soute :{' '}
                <strong className="text-slate-800">
                  {booking.flight.baggageChecked}
                </strong>
              </div>
              <div>
                Bagage cabine :{' '}
                <strong className="text-slate-800">
                  {booking.flight.baggageCabin}
                </strong>
              </div>
              <div>
                Enregistrement à l&apos;aéroport :{' '}
                <strong className="text-slate-800">3h avant le vol</strong>
              </div>
            </div>
          </div>

          {/* Passenger Table */}
          <div>
            <h4 className="font-extrabold text-slate-800 text-sm mb-3">
              Liste des Passagers ({booking.passengers.length})
            </h4>
            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 font-bold text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4">Passager</th>
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4">Passeport</th>
                    <th className="py-2.5 px-4">Nationalité</th>
                    <th className="py-2.5 px-4">Siège assigné</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {booking.passengers.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {p.firstName} {p.lastName.toUpperCase()}
                      </td>
                      <td className="py-3 px-4">
                        <span className="bg-slate-100 text-slate-700 font-semibold px-2 py-0.5 rounded">
                          {p.type === 'ADULT'
                            ? 'Adulte'
                            : p.type === 'CHILD'
                            ? 'Enfant'
                            : 'Bébé'}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-slate-700">
                        {p.passportNumber}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{p.nationality}</td>
                      <td className="py-3 px-4 font-mono font-black text-emerald-700">
                        {p.seatNumber || 'Au comptoir'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pricing Summary & QR Barcode Footer */}
          <div className="bg-slate-900 text-white rounded-3xl p-6 flex flex-wrap items-center justify-between gap-6 print:bg-slate-100 print:text-slate-900">
            <div>
              <div className="text-xs uppercase font-bold text-slate-400 print:text-slate-500">
                Tarif de vente confirmé ({booking.currency})
              </div>
              <div className="font-black text-3xl text-emerald-400 print:text-slate-900 my-0.5">
                {formatPrice(booking.sellTotalDZD, currency)}
              </div>
              <div className="text-xs text-slate-300 print:text-slate-600">
                Mode de paiement : {booking.paymentMethod}
              </div>

              {/* Show net price if toggled or if in B2B and not white label */}
              {(showNetPrice || (!whiteLabel && portalMode === 'B2B')) && (
                <div className="mt-2 pt-2 border-t border-slate-800 print:border-slate-300 text-xs text-slate-400">
                  Tarif Net B2B : {formatPrice(booking.netTotalDZD, currency)} | Marge : +
                  {formatPrice(booking.markupTotalDZD, currency)}
                </div>
              )}
            </div>

            {/* Barcode & QR code simulation */}
            <div className="flex items-center gap-4 bg-white/10 print:bg-white p-3 rounded-2xl border border-white/20 print:border-slate-300">
              <QrCode className="w-14 h-14 text-white print:text-slate-900" />
              <div className="text-right font-mono text-[11px] leading-tight">
                <div className="font-bold tracking-widest text-emerald-400 print:text-emerald-700">
                  {booking.pnr}
                </div>
                <div className="text-slate-300 print:text-slate-600">
                  {booking.eTicketNumber || 'PNR-VERIFIED'}
                </div>
                <div className="text-slate-400 text-[10px]">IATA CERTIFIED</div>
              </div>
            </div>
          </div>

          {/* Bottom Actions for user share */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-slate-500 print:hidden">
            <div>
              Besoin d&apos;aide ? Appelez le{' '}
              <strong className="text-slate-700">+213 (0) 21 00 99 88</strong>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={handleSendWhatsApp}
                className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100 px-3 py-1.5 rounded-lg font-bold transition-colors flex items-center gap-1.5"
              >
                <Phone className="w-3.5 h-3.5" /> Envoyer par WhatsApp
              </button>
              <button
                onClick={handleDownloadPDF}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg font-bold transition-colors flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> Télécharger PDF
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
