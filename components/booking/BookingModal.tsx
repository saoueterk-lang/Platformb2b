'use client';

import React, { useState } from 'react';
import { useApp } from '../../lib/context/AppContext';
import { Flight, FareClass, Passenger, Booking } from '../../types/flight';
import { formatPrice } from '../../lib/currency';
import { AirlineLogo } from '../common/AirlineLogo';
import {
  X,
  User,
  ShieldCheck,
  CreditCard,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Luggage,
  CalendarDays,
  FileText,
  Mail,
  Phone,
} from 'lucide-react';

interface BookingModalProps {
  flight: Flight;
  selectedClass: FareClass;
  isHoldBooking?: boolean; // Default action when coming from B2B hold button
  onClose: () => void;
  onOpenETicket: (booking: Booking) => void;
}

export function BookingModal({
  flight,
  selectedClass,
  isHoldBooking = false,
  onClose,
  onOpenETicket,
}: BookingModalProps) {
  const {
    portalMode,
    currency,
    activeAgency,
    searchQuery,
    addBooking,
  } = useApp();

  const [step, setStep] = useState<'passengers' | 'ancillaries' | 'payment' | 'confirmation'>(
    'passengers'
  );

  // Initialize passengers list based on search query count
  const initialPassengers: Passenger[] = [];
  const totalCount =
    searchQuery.adults + searchQuery.children + searchQuery.infants || 1;

  for (let i = 0; i < totalCount; i++) {
    const type =
      i < searchQuery.adults
        ? 'ADULT'
        : i < searchQuery.adults + searchQuery.children
        ? 'CHILD'
        : 'INFANT';
    initialPassengers.push({
      id: `p-${i + 1}`,
      type,
      firstName: i === 0 ? 'Mehdi' : i === 1 ? 'Nassima' : `Passager ${i + 1}`,
      lastName: i === 0 ? 'Benabdallah' : i === 1 ? 'Benabdallah' : 'Alger',
      passportNumber: `2089${Math.floor(10000 + Math.random() * 90000)}`,
      birthDate: i === 0 ? '1988-04-12' : i === 1 ? '1991-09-24' : '2018-05-10',
      nationality: 'Algérie',
      seatNumber: `${10 + i}A`,
      extraBaggage: false,
    });
  }

  const [passengers, setPassengers] = useState<Passenger[]>(initialPassengers);
  const [contactEmail, setContactEmail] = useState(
    portalMode === 'B2B' ? activeAgency.email : 'mehdi.benabdallah@gmail.com'
  );
  const [contactPhone, setContactPhone] = useState(
    portalMode === 'B2B' ? activeAgency.phone : '+213 555 42 18 90'
  );

  // Ancillaries
  const [addInsurance, setAddInsurance] = useState(false);
  const [extraBagCount, setExtraBagCount] = useState(0);

  // Payment selection for B2C
  const [paymentMethod, setPaymentMethod] = useState<string>(
    portalMode === 'B2B'
      ? isHoldBooking
        ? 'En option (Time Limit 48h)'
        : 'Compte Crédit Agence (B2B Wallet)'
      : 'Carte Edahabia (Algérie Poste)'
  );

  // Pricing calculation
  const multiplier =
    selectedClass === 'BUSINESS' ? 2.1 : selectedClass === 'ECONOMY_FLEX' ? 1.18 : 1.0;

  const basePublicDZD = Math.round(flight.publicPriceDZD * multiplier) * totalCount;
  const baseNetDZD = Math.round(flight.netPriceDZD * multiplier) * totalCount;

  // B2B Markup
  const getMarkupPerTicket = () => {
    const customMarkup = activeAgency.airlineMarkups[flight.airlineCode];
    if (customMarkup) {
      if (customMarkup.type === 'FIXED') return customMarkup.value;
      return Math.round((flight.netPriceDZD * customMarkup.value) / 100);
    }
    if (activeAgency.defaultMarkupType === 'FIXED') {
      return activeAgency.defaultMarkupValue;
    }
    return Math.round((flight.netPriceDZD * activeAgency.defaultMarkupValue) / 100);
  };

  const markupTotalDZD = getMarkupPerTicket() * totalCount;
  const b2bSellDZD = baseNetDZD + markupTotalDZD;

  const insuranceCostDZD = addInsurance ? 3500 * totalCount : 0;
  const extraBagCostDZD = extraBagCount * 4800;

  const netTotalDZD = baseNetDZD;
  const sellTotalDZD =
    portalMode === 'B2B'
      ? b2bSellDZD + insuranceCostDZD + extraBagCostDZD
      : basePublicDZD + insuranceCostDZD + extraBagCostDZD;

  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);

  const handlePassengerChange = (
    index: number,
    field: keyof Passenger,
    val: string | boolean
  ) => {
    setPassengers((prev) =>
      prev.map((p, i) => (i === index ? { ...p, [field]: val } : p))
    );
  };

  const handleCompleteBooking = () => {
    const randomPNR = `DZ${Math.random()
      .toString(36)
      .substring(2, 6)
      .toUpperCase()}`;

    const status: 'TICKETED' | 'HOLD' =
      portalMode === 'B2B' && isHoldBooking ? 'HOLD' : 'TICKETED';

    const newBooking: Booking = {
      pnr: randomPNR,
      status,
      createdAt: new Date().toISOString(),
      timeLimit:
        status === 'HOLD'
          ? new Date(Date.now() + 48 * 3600 * 1000).toISOString()
          : undefined,
      portalType: portalMode === 'B2B' ? 'B2B' : 'B2C',
      agencyId: portalMode === 'B2B' ? activeAgency.id : undefined,
      agencyName: portalMode === 'B2B' ? activeAgency.name : undefined,
      flightId: flight.id,
      flight,
      departureDate: searchQuery.departureDate,
      returnDate: searchQuery.returnDate,
      isRoundTrip: searchQuery.tripType === 'ROUND_TRIP',
      passengers,
      selectedClass,
      netTotalDZD,
      markupTotalDZD: portalMode === 'B2B' ? markupTotalDZD : 0,
      sellTotalDZD,
      currency: 'DZD',
      paymentMethod,
      eTicketNumber:
        status === 'TICKETED'
          ? `079-${Math.floor(1000000000 + Math.random() * 9000000000)}`
          : undefined,
      contactEmail,
      contactPhone,
    };

    addBooking(newBooking);
    setCreatedBooking(newBooking);
    setStep('confirmation');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full border border-slate-200 overflow-hidden my-8 animate-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AirlineLogo code={flight.airlineCode} className="w-10 h-10 text-xs" />
            <div>
              <div className="font-extrabold text-base flex items-center gap-2">
                <span>
                  {flight.originCode} ✈ {flight.destinationCode}
                </span>
                <span className="text-xs bg-slate-800 px-2 py-0.5 rounded font-mono text-emerald-400">
                  {flight.flightNumber}
                </span>
              </div>
              <div className="text-xs text-slate-400">
                {searchQuery.departureDate} — {passengers.length} passager
                {passengers.length > 1 ? 's' : ''} —{' '}
                {selectedClass === 'BUSINESS'
                  ? 'Classe Affaires'
                  : selectedClass === 'ECONOMY_FLEX'
                  ? 'Économique Flex'
                  : 'Économique Basic'}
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

        {/* Steps Progress Header */}
        <div className="bg-slate-50 px-6 py-3 border-b border-slate-200 flex items-center justify-between text-xs font-bold">
          <span
            className={`flex items-center gap-1.5 ${
              step === 'passengers' ? 'text-emerald-700' : 'text-slate-500'
            }`}
          >
            <User className="w-4 h-4" /> 1. Passagers
          </span>
          <span className="text-slate-300">/</span>
          <span
            className={`flex items-center gap-1.5 ${
              step === 'ancillaries' ? 'text-emerald-700' : 'text-slate-500'
            }`}
          >
            <Luggage className="w-4 h-4" /> 2. Sièges & Bagages
          </span>
          <span className="text-slate-300">/</span>
          <span
            className={`flex items-center gap-1.5 ${
              step === 'payment' ? 'text-emerald-700' : 'text-slate-500'
            }`}
          >
            <CreditCard className="w-4 h-4" /> 3. Paiement / Émission
          </span>
          <span className="text-slate-300">/</span>
          <span
            className={`flex items-center gap-1.5 ${
              step === 'confirmation' ? 'text-emerald-700' : 'text-slate-500'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" /> 4. PNR & Billet
          </span>
        </div>

        {/* Step Content */}
        <div className="p-6 max-h-[65vh] overflow-y-auto">
          {/* STEP 1: PASSENGERS */}
          {step === 'passengers' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-extrabold text-slate-800 text-base">
                  Renseignements des Passagers (Passeport / Nationalité)
                </h3>
                <span className="text-xs text-slate-500">
                  Veuillez saisir les noms comme indiqués sur le passeport
                </span>
              </div>

              {passengers.map((p, idx) => (
                <div
                  key={p.id}
                  className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                      <User className="w-4 h-4 text-emerald-600" />
                      Passager {idx + 1} ({p.type === 'ADULT' ? 'Adulte' : p.type === 'CHILD' ? 'Enfant' : 'Bébé'})
                    </span>
                    <span className="text-xs font-mono font-bold text-slate-400">
                      Siège {p.seatNumber || 'Non assigné'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Prénom
                      </label>
                      <input
                        type="text"
                        value={p.firstName}
                        onChange={(e) =>
                          handlePassengerChange(idx, 'firstName', e.target.value)
                        }
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-slate-800 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Nom de famille
                      </label>
                      <input
                        type="text"
                        value={p.lastName}
                        onChange={(e) =>
                          handlePassengerChange(idx, 'lastName', e.target.value)
                        }
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-slate-800 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Numéro de Passeport / CNI
                      </label>
                      <input
                        type="text"
                        value={p.passportNumber}
                        onChange={(e) =>
                          handlePassengerChange(
                            idx,
                            'passportNumber',
                            e.target.value
                          )
                        }
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm font-mono font-bold text-slate-800 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Nationalité
                      </label>
                      <select
                        value={p.nationality}
                        onChange={(e) =>
                          handlePassengerChange(idx, 'nationality', e.target.value)
                        }
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-slate-800 focus:outline-none"
                      >
                        <option value="Algérie">Algérie (Algérienne)</option>
                        <option value="France">France</option>
                        <option value="Tunisie">Tunisie</option>
                        <option value="Arabie Saoudite">Arabie Saoudite</option>
                        <option value="Canada">Canada</option>
                        <option value="Autre">Autre</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}

              {/* Contact Info */}
              <div className="pt-4 border-t border-slate-100">
                <h4 className="font-bold text-slate-800 text-sm mb-3">
                  Coordonnées d&apos;envoi des billets et notifications E-Ticket
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                      Email de contact
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-slate-800 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                      Téléphone / WhatsApp
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-slate-800 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: ANCILLARIES */}
          {step === 'ancillaries' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-extrabold text-slate-800 text-base">
                  Choix de Sièges, Bagages supplémentaires & Assurance
                </h3>
              </div>

              {/* Seats overview */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80">
                <div className="font-bold text-slate-800 text-sm mb-3 flex items-center justify-between">
                  <span>Sièges pré-attribués (En cabine économique / affaires)</span>
                  <span className="text-xs text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full font-bold">
                    Inclus sans frais
                  </span>
                </div>
                <div className="flex flex-wrap gap-3">
                  {passengers.map((p) => (
                    <div
                      key={p.id}
                      className="bg-white border border-slate-200 px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2"
                    >
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        {p.firstName} {p.lastName} :
                      </span>
                      <span className="font-mono font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                        {p.seatNumber}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Extra baggage toggle */}
              <div className="bg-white border-2 border-slate-200 rounded-2xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
                    <Luggage className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 text-sm">
                      Bagage supplémentaire (+23 kg en soute)
                    </div>
                    <div className="text-xs text-slate-500">
                      Ajoutez une valise en soute additionnelle pour vos achats
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setExtraBagCount(Math.max(0, extraBagCount - 1))}
                    className="w-8 h-8 rounded-full bg-slate-100 font-bold text-slate-700 hover:bg-slate-200"
                  >
                    -
                  </button>
                  <span className="font-bold w-6 text-center text-sm">
                    {extraBagCount}
                  </span>
                  <button
                    onClick={() => setExtraBagCount(extraBagCount + 1)}
                    className="w-8 h-8 rounded-full bg-slate-100 font-bold text-slate-700 hover:bg-slate-200"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Travel insurance toggle */}
              <div
                onClick={() => setAddInsurance(!addInsurance)}
                className={`border-2 rounded-2xl p-4 flex items-center justify-between cursor-pointer transition-colors ${
                  addInsurance
                    ? 'border-emerald-500 bg-emerald-50/40'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 text-sm">
                      Assurance Voyage & Assistance Algérie/Monde (+3 500 DA/pax)
                    </div>
                    <div className="text-xs text-slate-500">
                      Remboursement garanti en cas d&apos;empêchement imprévu ou
                      retard de vol
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={addInsurance}
                  onChange={() => {}}
                  className="w-5 h-5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
              </div>
            </div>
          )}

          {/* STEP 3: PAYMENT & B2B OPTION / TICKETING */}
          {step === 'payment' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-extrabold text-slate-800 text-base">
                  {portalMode === 'B2B'
                    ? 'Option de facturation B2B / Émission GDS'
                    : 'Mode de paiement sécurisé'}
                </h3>
              </div>

              {portalMode === 'B2B' ? (
                // B2B Mode choice: Hold vs Instant Ticket
                <div className="space-y-4">
                  <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-blue-900 text-sm">
                        Agence : {activeAgency.name}
                      </div>
                      <div className="text-xs text-blue-700">
                        Solde crédit disponible :{' '}
                        <strong>
                          {formatPrice(activeAgency.creditBalanceDZD, currency)}
                        </strong>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] uppercase font-bold text-slate-400">
                        Tarif Net à débiter
                      </div>
                      <div className="font-black text-xl text-blue-900">
                        {formatPrice(netTotalDZD, currency)}
                      </div>
                      <div className="text-[11px] text-emerald-700 font-semibold">
                        Marge agence : +{formatPrice(markupTotalDZD, currency)}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label
                      onClick={() =>
                        setPaymentMethod('Compte Crédit Agence (B2B Wallet)')
                      }
                      className={`block border-2 rounded-2xl p-4 cursor-pointer transition-all ${
                        paymentMethod === 'Compte Crédit Agence (B2B Wallet)' && !isHoldBooking
                          ? 'border-blue-600 bg-blue-50/50'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <input
                            type="radio"
                            name="b2b-option"
                            checked={
                              paymentMethod ===
                                'Compte Crédit Agence (B2B Wallet)' && !isHoldBooking
                            }
                            onChange={() => {}}
                            className="text-blue-600"
                          />
                          <div>
                            <div className="font-extrabold text-slate-900 text-sm">
                              Émission Immédiate (Billet IATA confirmé)
                            </div>
                            <div className="text-xs text-slate-500">
                              Le montant Net ({formatPrice(netTotalDZD, currency)}) est déduit du solde agence
                            </div>
                          </div>
                        </div>
                        <CheckCircle2 className="w-5 h-5 text-blue-600" />
                      </div>
                    </label>

                    <label
                      onClick={() => setPaymentMethod('En option (Time Limit 48h)')}
                      className={`block border-2 rounded-2xl p-4 cursor-pointer transition-all ${
                        paymentMethod === 'En option (Time Limit 48h)' || isHoldBooking
                          ? 'border-amber-500 bg-amber-50/50'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <input
                            type="radio"
                            name="b2b-option"
                            checked={
                              paymentMethod === 'En option (Time Limit 48h)' ||
                              isHoldBooking
                            }
                            onChange={() => {}}
                            className="text-amber-600"
                          />
                          <div>
                            <div className="font-extrabold text-slate-900 text-sm">
                              Mise en option avec Time Limit (Réservation temporaire)
                            </div>
                            <div className="text-xs text-slate-500">
                              Valable 48h sans débit de crédit. Le PNR peut être émis ou annulé plus tard.
                            </div>
                          </div>
                        </div>
                        <CalendarDays className="w-5 h-5 text-amber-600" />
                      </div>
                    </label>
                  </div>
                </div>
              ) : (
                // B2C Mode consumer payment options
                <div className="space-y-3">
                  {[
                    {
                      id: 'Carte Edahabia (Algérie Poste)',
                      label: 'Carte Edahabia (Algérie Poste — Sans frais)',
                      desc: 'Paiement immédiat par carte dorée Algérie Poste en Dinar (DZD)',
                      badge: 'Populaire Algérie',
                    },
                    {
                      id: 'Carte CIB Algérie',
                      label: 'Carte CIB (Banques Algériennes)',
                      desc: 'Paiement interbancaire par carte CIB (BEA, BNA, CPA, BDL, BADR...)',
                      badge: '100% Sécurisé',
                    },
                    {
                      id: 'Carte Visa / Mastercard',
                      label: 'Carte Visa / Mastercard (Internationale)',
                      desc: 'Paiement en devise (EUR/USD) ou carte internationale',
                      badge: 'Devise / International',
                    },
                    {
                      id: 'Paiement en Agence Partenaire',
                      label: 'Réservation avec paiement en agence partenaire',
                      desc: 'Bloquez votre vol pendant 24h et payez en espèces dans une agence partenaire',
                      badge: 'Espèces / CCP',
                    },
                  ].map((item) => (
                    <div
                      key={item.id}
                      onClick={() => setPaymentMethod(item.id)}
                      className={`border-2 rounded-2xl p-4 cursor-pointer transition-all flex items-center justify-between ${
                        paymentMethod === item.id
                          ? 'border-emerald-500 bg-emerald-50/50'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="payment-method"
                          checked={paymentMethod === item.id}
                          onChange={() => {}}
                          className="text-emerald-600"
                        />
                        <div>
                          <div className="font-extrabold text-slate-900 text-sm">
                            {item.label}
                          </div>
                          <div className="text-xs text-slate-500">{item.desc}</div>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full">
                        {item.badge}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 4: CONFIRMATION SUCCESS */}
          {step === 'confirmation' && createdBooking && (
            <div className="py-6 text-center space-y-6">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div>
                <h3 className="text-2xl font-black text-slate-900">
                  {createdBooking.status === 'TICKETED'
                    ? 'Billet émis avec succès !'
                    : 'Réservation mise en option (Hold) !'}
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  Votre référence PNR (Passenger Name Record) est générée :
                </p>
                <div className="mt-3 inline-block bg-slate-900 text-white font-mono font-black text-3xl px-6 py-2.5 rounded-2xl tracking-widest shadow-lg">
                  {createdBooking.pnr}
                </div>
                {createdBooking.eTicketNumber && (
                  <p className="text-xs text-emerald-700 font-semibold mt-2">
                    N° E-Ticket IATA : {createdBooking.eTicketNumber}
                  </p>
                )}
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 max-w-md mx-auto text-left border border-slate-200/80 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Vol :</span>
                  <span className="font-bold text-slate-800">
                    {flight.flightNumber} ({flight.originCode} ✈ {flight.destinationCode})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Passagers :</span>
                  <span className="font-bold text-slate-800">
                    {passengers.length} passager(s)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Montant :</span>
                  <span className="font-extrabold text-emerald-700 text-sm">
                    {formatPrice(
                      portalMode === 'B2B' ? createdBooking.sellTotalDZD : sellTotalDZD,
                      currency
                    )}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  onClick={() => {
                    onClose();
                    onOpenETicket(createdBooking);
                  }}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold px-6 py-3 rounded-2xl flex items-center gap-2 shadow-lg shadow-emerald-600/30 transition-all"
                >
                  <FileText className="w-4 h-4" />
                  <span>Afficher le Billet PDF / Marque Blanche</span>
                </button>
                <button
                  onClick={onClose}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold px-5 py-3 rounded-2xl transition-colors"
                >
                  Retour à la recherche
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Navigation */}
        {step !== 'confirmation' && (
          <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex items-center justify-between">
            <div className="text-xs text-slate-500">
              Total estimé :{' '}
              <span className="font-black text-slate-900 text-base ml-1">
                {formatPrice(sellTotalDZD, currency)}
              </span>
              {portalMode === 'B2B' && (
                <span className="text-[11px] text-emerald-700 block font-semibold">
                  (Tarif Net : {formatPrice(netTotalDZD, currency)} + Marge Agence : {formatPrice(
                    markupTotalDZD,
                    currency
                  )})
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {step !== 'passengers' && (
                <button
                  onClick={() => {
                    if (step === 'ancillaries') setStep('passengers');
                    if (step === 'payment') setStep('ancillaries');
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-100 font-bold text-xs text-slate-700 flex items-center gap-1.5 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Précédent
                </button>
              )}

              {step === 'passengers' && (
                <button
                  onClick={() => setStep('ancillaries')}
                  className="bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-colors"
                >
                  Suivant : Sièges & Bagages <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}

              {step === 'ancillaries' && (
                <button
                  onClick={() => setStep('payment')}
                  className="bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-colors"
                >
                  Suivant : Paiement & Émission <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}

              {step === 'payment' && (
                <button
                  onClick={handleCompleteBooking}
                  className="bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-extrabold px-6 py-2.5 rounded-xl shadow-lg shadow-emerald-600/30 flex items-center gap-1.5 transition-all"
                >
                  <span>
                    {portalMode === 'B2B' && paymentMethod.includes('option')
                      ? 'Confirmer la mise en option'
                      : 'Émettre le Billet IATA'}
                  </span>
                  <CheckCircle2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
