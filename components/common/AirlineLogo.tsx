'use client';

import React from 'react';
import { getAirlineByCode } from '../../data/airlines';

interface AirlineLogoProps {
  code: string;
  className?: string;
  showName?: boolean;
}

export function AirlineLogo({ code, className = 'w-10 h-10', showName = false }: AirlineLogoProps) {
  const airline = getAirlineByCode(code);
  const color = airline?.logoColor || '#0284c7';
  const bg = airline?.bgHex || '#e0f2fe';

  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`rounded-xl flex items-center justify-center font-bold text-xs shadow-sm border border-slate-200/60 ${className}`}
        style={{
          backgroundColor: bg,
          color: color,
        }}
        title={airline?.name || code}
      >
        {code === 'AH' ? (
          <span className="font-extrabold tracking-tighter text-sm">AH</span>
        ) : code === 'TK' ? (
          <span className="font-extrabold tracking-tighter text-sm">TK</span>
        ) : code === 'EK' ? (
          <span className="font-extrabold tracking-tighter text-sm">EK</span>
        ) : code === 'QR' ? (
          <span className="font-extrabold tracking-tighter text-sm">QR</span>
        ) : code === 'SV' ? (
          <span className="font-extrabold tracking-tighter text-sm">SV</span>
        ) : code === 'AF' ? (
          <span className="font-extrabold tracking-tighter text-sm">AF</span>
        ) : code === 'SF' ? (
          <span className="font-extrabold tracking-tighter text-sm">SF</span>
        ) : (
          <span className="font-extrabold">{code}</span>
        )}
      </div>
      {showName && (
        <span className="font-semibold text-slate-800 text-sm">
          {airline?.name || code}
        </span>
      )}
    </div>
  );
}
