'use client';

import React from 'react';
import { useApp } from '../../lib/context/AppContext';
import { CheckCircle2, AlertCircle, Info, XCircle, X } from 'lucide-react';

export function Notifications() {
  const { notifications, removeNotification } = useApp();

  if (notifications.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {notifications.map((notif) => {
        let bgClass = 'bg-slate-900 border-slate-700 text-white';
        let icon = <Info className="w-5 h-5 text-sky-400 shrink-0" />;

        if (notif.type === 'success') {
          bgClass = 'bg-emerald-900/95 border-emerald-600 text-white shadow-lg shadow-emerald-950/40';
          icon = <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />;
        } else if (notif.type === 'warning') {
          bgClass = 'bg-amber-900/95 border-amber-600 text-white';
          icon = <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />;
        } else if (notif.type === 'error') {
          bgClass = 'bg-rose-900/95 border-rose-600 text-white';
          icon = <XCircle className="w-5 h-5 text-rose-400 shrink-0" />;
        }

        return (
          <div
            key={notif.id}
            className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl border backdrop-blur-md transition-all duration-300 animate-in fade-in slide-in-from-right-4 ${bgClass}`}
          >
            {icon}
            <div className="flex-1 text-sm font-medium leading-tight">{notif.message}</div>
            <button
              onClick={() => removeNotification(notif.id)}
              className="text-slate-400 hover:text-white transition-colors"
              aria-label="Fermer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
