'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import {
  Currency,
  PortalMode,
  Booking,
  SearchQuery,
  Flight,
  Agency,
} from '../../types/flight';
import { INITIAL_BOOKINGS } from '../../data/initialBookings';
import { AGENCIES } from '../../data/agencies';
import { FLIGHTS } from '../../data/flights';

interface NotificationItem {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  message: string;
}

interface AppContextType {
  portalMode: PortalMode;
  setPortalMode: (mode: PortalMode) => void;
  currency: Currency;
  setCurrency: (currency: Currency) => void;
  activeAgencyId: string;
  setActiveAgencyId: (id: string) => void;
  activeAgency: Agency;
  searchQuery: SearchQuery;
  setSearchQuery: React.Dispatch<React.SetStateAction<SearchQuery>>;
  bookings: Booking[];
  addBooking: (booking: Booking) => void;
  updateBookingStatus: (pnr: string, status: 'TICKETED' | 'HOLD' | 'CANCELLED' | 'REISSUED') => void;
  customFlights: Flight[];
  allFlights: Flight[];
  addCustomFlight: (flight: Flight) => void;
  agencies: Agency[];
  updateAgencyMarkup: (
    agencyId: string,
    airlineCode: string,
    type: 'FIXED' | 'PERCENT',
    value: number
  ) => void;
  rechargeAgencyCredit: (agencyId: string, amountDZD: number) => void;
  notifications: NotificationItem[];
  addNotification: (message: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
  removeNotification: (id: string) => void;
  resetDemoData: () => void;
}

const defaultSearchQuery: SearchQuery = {
  originCode: 'ALG',
  destinationCode: 'ORY',
  departureDate: '2026-08-20',
  returnDate: '2026-08-27',
  tripType: 'ROUND_TRIP',
  adults: 1,
  children: 0,
  infants: 0,
  cabinClass: 'ECONOMY_BASIC',
  directOnly: false,
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [portalMode, setPortalMode] = useState<PortalMode>('B2C');
  const [currency, setCurrency] = useState<Currency>('DZD');
  const [activeAgencyId, setActiveAgencyId] = useState<string>('agency-1');
  const [searchQuery, setSearchQuery] = useState<SearchQuery>(defaultSearchQuery);
  const [bookings, setBookings] = useState<Booking[]>(INITIAL_BOOKINGS);
  const [customFlights, setCustomFlights] = useState<Flight[]>([]);
  const [agencies, setAgencies] = useState<Agency[]>(AGENCIES);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const savedBookings = localStorage.getItem('dzair_bookings_v1');
      if (savedBookings) {
        setBookings(JSON.parse(savedBookings));
      }
      const savedFlights = localStorage.getItem('dzair_custom_flights_v1');
      if (savedFlights) {
        setCustomFlights(JSON.parse(savedFlights));
      }
      const savedAgencies = localStorage.getItem('dzair_agencies_v1');
      if (savedAgencies) {
        setAgencies(JSON.parse(savedAgencies));
      }
      const savedMode = localStorage.getItem('dzair_portal_mode');
      if (savedMode === 'B2C' || savedMode === 'B2B' || savedMode === 'ADMIN') {
        setPortalMode(savedMode);
      }
      const savedCurrency = localStorage.getItem('dzair_currency');
      if (savedCurrency === 'DZD' || savedCurrency === 'EUR' || savedCurrency === 'USD') {
        setCurrency(savedCurrency);
      }
    } catch (e) {
      console.error('Erreur lors du chargement de localStorage:', e);
    }
  }, []);

  // Save changes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('dzair_bookings_v1', JSON.stringify(bookings));
    } catch (e) {
      console.error(e);
    }
  }, [bookings]);

  useEffect(() => {
    try {
      localStorage.setItem('dzair_custom_flights_v1', JSON.stringify(customFlights));
    } catch (e) {
      console.error(e);
    }
  }, [customFlights]);

  useEffect(() => {
    try {
      localStorage.setItem('dzair_agencies_v1', JSON.stringify(agencies));
    } catch (e) {
      console.error(e);
    }
  }, [agencies]);

  const addNotification = (
    message: string,
    type: 'success' | 'info' | 'warning' | 'error' = 'success'
  ) => {
    const id = Math.random().toString(36).substring(2, 9);
    setNotifications((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      removeNotification(id);
    }, 4500);
  };

  const removeNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const handleSetPortalMode = (mode: PortalMode) => {
    setPortalMode(mode);
    localStorage.setItem('dzair_portal_mode', mode);
    if (mode === 'B2B') {
      addNotification('Basculé en mode Espace Agences B2B (Portail Pro)', 'info');
    } else if (mode === 'B2C') {
      addNotification('Basculé en mode Espace Particuliers (Grand Public)', 'info');
    } else {
      addNotification('Mode Super-Administrateur activé', 'info');
    }
  };

  const handleSetCurrency = (c: Currency) => {
    setCurrency(c);
    localStorage.setItem('dzair_currency', c);
  };

  const activeAgency =
    agencies.find((a) => a.id === activeAgencyId || a.code === activeAgencyId) ||
    agencies[0] ||
    AGENCIES[0];

  const allFlights = [...FLIGHTS, ...customFlights];

  const addBooking = (newBooking: Booking) => {
    // If B2B mode and status is TICKETED, deduct credit from the agency wallet
    if (
      newBooking.portalType === 'B2B' &&
      newBooking.status === 'TICKETED' &&
      newBooking.agencyId
    ) {
      const deduction = newBooking.netTotalDZD;
      setAgencies((prev) =>
        prev.map((a) => {
          if (a.id === newBooking.agencyId || a.code === newBooking.agencyId) {
            return {
              ...a,
              creditBalanceDZD: Math.max(0, a.creditBalanceDZD - deduction),
            };
          }
          return a;
        })
      );
    }

    setBookings((prev) => [newBooking, ...prev]);
    if (newBooking.status === 'TICKETED') {
      addNotification(
        `Billet émis avec succès ! PNR : ${newBooking.pnr} (${newBooking.eTicketNumber || ''})`,
        'success'
      );
    } else {
      addNotification(
        `Réservation mise en option avec Time Limit ! PNR : ${newBooking.pnr}`,
        'info'
      );
    }
  };

  const updateBookingStatus = (
    pnr: string,
    status: 'TICKETED' | 'HOLD' | 'CANCELLED' | 'REISSUED'
  ) => {
    setBookings((prev) =>
      prev.map((b) => {
        if (b.pnr === pnr) {
          // If holding booking is being ticketed in B2B mode, deduct agency credit
          if (b.status === 'HOLD' && status === 'TICKETED' && b.portalType === 'B2B') {
            const deduction = b.netTotalDZD;
            setAgencies((agList) =>
              agList.map((a) => {
                if (a.id === b.agencyId || a.code === b.agencyId) {
                  return {
                    ...a,
                    creditBalanceDZD: Math.max(0, a.creditBalanceDZD - deduction),
                  };
                }
                return a;
              })
            );
          }
          return {
            ...b,
            status,
            eTicketNumber:
              status === 'TICKETED' && !b.eTicketNumber
                ? `079-${Math.floor(1000000000 + Math.random() * 9000000000)}`
                : b.eTicketNumber,
          };
        }
        return b;
      })
    );
    addNotification(`Statut de la réservation PNR ${pnr} mis à jour : ${status}`, 'success');
  };

  const addCustomFlight = (flight: Flight) => {
    setCustomFlights((prev) => [flight, ...prev]);
    addNotification(`Nouveau vol ajouté au catalogue : ${flight.flightNumber}`, 'success');
  };

  const updateAgencyMarkup = (
    agencyId: string,
    airlineCode: string,
    type: 'FIXED' | 'PERCENT',
    value: number
  ) => {
    setAgencies((prev) =>
      prev.map((a) => {
        if (a.id === agencyId || a.code === agencyId) {
          const newMarkups = { ...a.airlineMarkups };
          newMarkups[airlineCode] = { type, value };
          return {
            ...a,
            airlineMarkups: newMarkups,
          };
        }
        return a;
      })
    );
    addNotification(`Marge B2B pour la compagnie ${airlineCode} mise à jour (${value} DA/%)`, 'success');
  };

  const rechargeAgencyCredit = (agencyId: string, amountDZD: number) => {
    setAgencies((prev) =>
      prev.map((a) => {
        if (a.id === agencyId || a.code === agencyId) {
          return {
            ...a,
            creditBalanceDZD: a.creditBalanceDZD + amountDZD,
          };
        }
        return a;
      })
    );
    addNotification(`Solde de l'agence rechargé de +${amountDZD.toLocaleString('fr-DZ')} DA avec succès !`, 'success');
  };

  const resetDemoData = () => {
    setBookings(INITIAL_BOOKINGS);
    setCustomFlights([]);
    setAgencies(AGENCIES);
    localStorage.removeItem('dzair_bookings_v1');
    localStorage.removeItem('dzair_custom_flights_v1');
    localStorage.removeItem('dzair_agencies_v1');
    addNotification('Données de démonstration réinitialisées avec succès', 'info');
  };

  return (
    <AppContext.Provider
      value={{
        portalMode,
        setPortalMode: handleSetPortalMode,
        currency,
        setCurrency: handleSetCurrency,
        activeAgencyId,
        setActiveAgencyId,
        activeAgency,
        searchQuery,
        setSearchQuery,
        bookings,
        addBooking,
        updateBookingStatus,
        customFlights,
        allFlights,
        addCustomFlight,
        agencies,
        updateAgencyMarkup,
        rechargeAgencyCredit,
        notifications,
        addNotification,
        removeNotification,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
