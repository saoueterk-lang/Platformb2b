'use client';

import React, { useState } from 'react';
import { useApp } from '../../lib/context/AppContext';
import { Header } from '../navbar/Header';
import { Footer } from '../footer/Footer';
import { Notifications } from '../common/Notifications';
import { FlightSearchBox } from '../search/FlightSearchBox';
import { FlightFilters } from '../flights/FlightFilters';
import { FlightCard } from '../flights/FlightCard';
import { BookingModal } from '../booking/BookingModal';
import { ETicketModal } from '../booking/ETicketModal';
import { RechargeModal } from '../b2b/RechargeModal';
import { AdminModal } from '../admin/AdminModal';
import { ReservationsView } from '../reservations/ReservationsView';
import { B2BDashboard } from '../b2b/B2BDashboard';
import { B2CPromosSection } from '../b2c/B2CPromosSection';
import { OmraView } from '../omra/OmraView';
import { Flight, FareClass, Booking } from '../../types/flight';
import {
  Plane,
  Building2,
  Sparkles,
} from 'lucide-react';

export function PortalMain() {
  const {
    portalMode,
    allFlights,
    searchQuery,
    setSearchQuery,
    activeAgency,
  } = useApp();

  const [activeTab, setActiveTab] = useState<
    'search' | 'reservations' | 'omra' | 'b2b-dashboard'
  >('search');

  // Modal states
  const [selectedFlightForBooking, setSelectedFlightForBooking] =
    useState<Flight | null>(null);
  const [selectedCabinForBooking, setSelectedCabinForBooking] =
    useState<FareClass>('ECONOMY_BASIC');
  const [isHoldBooking, setIsHoldBooking] = useState(false);

  const [selectedBookingForETicket, setSelectedBookingForETicket] =
    useState<Booking | null>(null);
  const [showRechargeModal, setShowRechargeModal] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);

  // Filters state
  const [selectedStops, setSelectedStops] = useState<number | null>(null);
  const [selectedAirlines, setSelectedAirlines] = useState<string[]>([]);
  const [maxPriceDZD, setMaxPriceDZD] = useState<number>(150000);
  const [sortBy, setSortBy] = useState<'price' | 'duration' | 'departure'>('price');
  const [refundableOnly, setRefundableOnly] = useState(false);

  const handleToggleAirline = (code: string) => {
    setSelectedAirlines((prev) =>
      prev.includes(code) ? prev.filter((a) => a !== code) : [...prev, code]
    );
  };

  const handleResetFilters = () => {
    setSelectedStops(null);
    setSelectedAirlines([]);
    setMaxPriceDZD(150000);
    setSortBy('price');
    setRefundableOnly(false);
  };

  // Filter flights list according to searchQuery and side filters
  const filteredFlights = allFlights
    .filter((f) => {
      const originMatch =
        !searchQuery.originCode ||
        f.originCode.toUpperCase() === searchQuery.originCode.toUpperCase();
      const destMatch =
        !searchQuery.destinationCode ||
        f.destinationCode.toUpperCase() === searchQuery.destinationCode.toUpperCase();
      const stopsMatch =
        selectedStops === null ? true : f.stops === selectedStops;
      const directOnlyMatch = !searchQuery.directOnly || f.stops === 0;
      const airlineMatch =
        selectedAirlines.length === 0 || selectedAirlines.includes(f.airlineCode);
      const refundMatch = !refundableOnly || f.isRefundable;
      const priceMatch = f.publicPriceDZD <= maxPriceDZD;

      return (
        originMatch &&
        destMatch &&
        stopsMatch &&
        directOnlyMatch &&
        airlineMatch &&
        refundMatch &&
        priceMatch
      );
    })
    .sort((a, b) => {
      if (sortBy === 'price') return a.publicPriceDZD - b.publicPriceDZD;
      if (sortBy === 'duration') return a.durationMinutes - b.durationMinutes;
      if (sortBy === 'departure') return a.departureTime.localeCompare(b.departureTime);
      return 0;
    });

  const handleSelectBooking = (
    flight: Flight,
    selectedClass: FareClass,
    isHold = false
  ) => {
    setSelectedFlightForBooking(flight);
    setSelectedCabinForBooking(selectedClass);
    setIsHoldBooking(isHold);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-100/60 font-sans text-slate-800">
      {/* Notifications Overlay */}
      <Notifications />

      {/* Main Navigation Header */}
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenAdmin={() => setShowAdminModal(true)}
        onOpenRechargeModal={() => setShowRechargeModal(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1">
        {activeTab === 'search' && (
          <div className="space-y-12">
            {/* Hero Search Banner */}
            <div className="bg-gradient-to-b from-slate-900 via-slate-900 to-slate-800 text-white pt-10 pb-20 px-4 relative overflow-hidden shadow-lg">
              <div className="max-w-7xl mx-auto space-y-6 relative z-10">
                {/* Hero Title and Description depending on mode */}
                {portalMode === 'B2B' ? (
                  <div className="max-w-3xl">
                    <div className="inline-flex items-center gap-2 bg-blue-500/20 text-blue-300 font-bold text-xs px-3 py-1.5 rounded-full border border-blue-400/30 mb-3">
                      <Building2 className="w-4 h-4" />
                      <span>
                        ESPACE AGENCES DE VOYAGES B2B — {activeAgency.name.toUpperCase()}
                      </span>
                    </div>
                    <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
                      Portail GDS et Billetterie Aérienne en Tarifs Nets & Marges Agence
                    </h1>
                    <p className="text-slate-300 text-sm sm:text-base mt-2 leading-relaxed">
                      Émettez vos billets instantanément, placez des options avec Time Limit 48h,
                      gérez le solde de votre compte crédit et éditez vos e-tickets en marque blanche.
                    </p>
                  </div>
                ) : (
                  <div className="max-w-3xl">
                    <div className="inline-flex items-center gap-2 bg-emerald-500/20 text-emerald-300 font-bold text-xs px-3 py-1.5 rounded-full border border-emerald-400/30 mb-3">
                      <Sparkles className="w-4 h-4" />
                      <span>PORTAIL OFFICIEL DE BILLETTERIE AÉRIENNE — ALGÉRIE & MONDE</span>
                    </div>
                    <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
                      Comparez les prix réels des vols depuis l&apos;Algérie vers le monde entier
                    </h1>
                    <p className="text-slate-300 text-sm sm:text-base mt-2 leading-relaxed">
                      Liaisons directes depuis Alger, Oran, Constantine, Annaba et Béjaïa vers Paris,
                      Istanbul, Dubaï, Djeddah, Montréal... au tarif réel en Dinar Algérien (DZD) ou Euro (€).
                    </p>
                  </div>
                )}

                {/* The Interactive Search Box */}
                <div className="pt-2">
                  <FlightSearchBox
                    onSearch={() => {
                      // Scroll gently to results
                      const el = document.getElementById('flight-results-anchor');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }}
                  />
                </div>
              </div>

              {/* Decorative plane illustration */}
              <Plane className="w-96 h-96 text-white/5 absolute -right-20 -top-20 transform -rotate-45 pointer-events-none" />
            </div>

            {/* Flights Search Results Section */}
            <div
              id="flight-results-anchor"
              className="max-w-7xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start -mt-8 relative z-20"
            >
              {/* Sidebar Filters */}
              <div className="lg:col-span-4 xl:col-span-3">
                <FlightFilters
                  selectedStops={selectedStops}
                  onSelectStops={setSelectedStops}
                  selectedAirlines={selectedAirlines}
                  onToggleAirline={handleToggleAirline}
                  maxPriceDZD={maxPriceDZD}
                  onMaxPriceChange={setMaxPriceDZD}
                  sortBy={sortBy}
                  onSortByChange={setSortBy}
                  refundableOnly={refundableOnly}
                  onRefundableOnlyChange={setRefundableOnly}
                  onReset={handleResetFilters}
                  totalResults={filteredFlights.length}
                />
              </div>

              {/* Main Flight Cards Column */}
              <div className="lg:col-span-8 xl:col-span-9 space-y-6">
                {/* Results Header Summary */}
                <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                      {searchQuery.originCode} ✈ {searchQuery.destinationCode}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {searchQuery.departureDate} — {filteredFlights.length} vol(s) trouvé(s) —{' '}
                      {searchQuery.directOnly ? 'Direct uniquement' : 'Tous les vols'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <span className="text-slate-400">Affichage :</span>
                    <span className="bg-emerald-50 text-emerald-800 px-3 py-1.5 rounded-xl border border-emerald-200">
                      Prix confirmés en temps réel
                    </span>
                  </div>
                </div>

                {/* Flights List */}
                <div className="space-y-4">
                  {filteredFlights.map((flight) => (
                    <FlightCard
                      key={flight.id}
                      flight={flight}
                      onSelectBooking={handleSelectBooking}
                    />
                  ))}

                  {filteredFlights.length === 0 && (
                    <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-sm space-y-4">
                      <Plane className="w-12 h-12 text-slate-300 mx-auto transform -rotate-45" />
                      <div>
                        <div className="font-extrabold text-slate-800 text-lg">
                          Aucun vol ne correspond à vos filtres actuels
                        </div>
                        <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                          Essayez d&apos;élargir les critères de recherche, de décocher &quot;Vols directs
                          uniquement&quot; ou de modifier la date d&apos;aller.
                        </p>
                      </div>
                      <button
                        onClick={handleResetFilters}
                        className="bg-slate-900 hover:bg-emerald-600 text-white font-extrabold text-xs px-6 py-3 rounded-xl transition-colors inline-flex items-center gap-2"
                      >
                        Réinitialiser tous les filtres
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* B2C Promos & Why DzAirTicket Section */}
            <div className="max-w-7xl mx-auto px-4">
              <B2CPromosSection
                onQuickSearch={(orig, dest) => {
                  setSearchQuery((prev) => ({
                    ...prev,
                    originCode: orig,
                    destinationCode: dest,
                  }));
                  const el = document.getElementById('flight-results-anchor');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
              />
            </div>
          </div>
        )}

        {/* TAB 2: RESERVATIONS / PNR SEARCH */}
        {activeTab === 'reservations' && (
          <div className="max-w-7xl mx-auto px-4 py-8">
            <ReservationsView
              onOpenETicket={setSelectedBookingForETicket}
              onGoToSearch={() => setActiveTab('search')}
            />
          </div>
        )}

        {/* TAB 3: OMRA & HAJJ SPECIAL FLIGHTS */}
        {activeTab === 'omra' && (
          <div className="max-w-7xl mx-auto px-4 py-8">
            <OmraView onSelectBooking={handleSelectBooking} />
          </div>
        )}

        {/* TAB 4: B2B TRAVEL AGENCY DASHBOARD */}
        {activeTab === 'b2b-dashboard' && (
          <div className="max-w-7xl mx-auto px-4 py-8">
            <B2BDashboard
              onOpenETicket={setSelectedBookingForETicket}
              onOpenRechargeModal={() => setShowRechargeModal(true)}
              onGoToSearch={() => setActiveTab('search')}
            />
          </div>
        )}
      </main>

      {/* MODALS */}
      {selectedFlightForBooking && (
        <BookingModal
          flight={selectedFlightForBooking}
          selectedClass={selectedCabinForBooking}
          isHoldBooking={isHoldBooking}
          onClose={() => setSelectedFlightForBooking(null)}
          onOpenETicket={(newBooking) => setSelectedBookingForETicket(newBooking)}
        />
      )}

      {selectedBookingForETicket && (
        <ETicketModal
          booking={selectedBookingForETicket}
          onClose={() => setSelectedBookingForETicket(null)}
        />
      )}

      {showRechargeModal && (
        <RechargeModal onClose={() => setShowRechargeModal(false)} />
      )}

      {showAdminModal && (
        <AdminModal onClose={() => setShowAdminModal(false)} />
      )}

      {/* Professional Footer */}
      <Footer />
    </div>
  );
}
