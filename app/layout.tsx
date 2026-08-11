import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DzAirTicket — Portail Billetterie Aérienne B2B Agences & B2C Particuliers (Algérie - Monde)",
  description:
    "Portail GDS et billetterie aérienne officielle depuis les aéroports algériens vers le monde entier. Tarifs nets et marges pour agences B2B, meilleurs prix en DZD/EUR pour les particuliers B2C. Comme Flyntrips, iPro Booking...",
  keywords: [
    "billetterie aérienne",
    "Algérie",
    "vols Alger Paris",
    "vols Oran Alicante",
    "vols Istanbul",
    "Omra",
    "portail B2B agences de voyages",
    "GDS Algérie",
    "Air Algérie",
    "Turkish Airlines",
    "Emirates",
    "Flyntrips",
    "iPro booking",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className="scroll-smooth">
      <body className="antialiased bg-slate-50 text-slate-900 selection:bg-emerald-500 selection:text-white">
        {children}
      </body>
    </html>
  );
}
