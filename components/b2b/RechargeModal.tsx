'use client';

import React, { useState } from 'react';
import { useApp } from '../../lib/context/AppContext';
import { formatPrice } from '../../lib/currency';
import {
  X,
  Wallet,
  CheckCircle2,
} from 'lucide-react';

interface RechargeModalProps {
  onClose: () => void;
}

export function RechargeModal({ onClose }: RechargeModalProps) {
  const { activeAgency, rechargeAgencyCredit, currency } = useApp();
  const [amountDZD, setAmountDZD] = useState<number>(1000000); // 1 000 000 DA default
  const [method, setMethod] = useState<'virement' | 'ccp' | 'cheque'>('virement');
  const [reference, setReference] = useState('VIR-20260811-998');

  const handleRecharge = (e: React.FormEvent) => {
    e.preventDefault();
    if (amountDZD <= 0) return;
    rechargeAgencyCredit(activeAgency.id, Number(amountDZD));
    onClose();
  };

  const presetAmounts = [
    { label: '+500 000 DA', value: 500000 },
    { label: '+1 000 000 DA', value: 1000000 },
    { label: '+2 500 000 DA', value: 2500000 },
    { label: '+5 000 000 DA', value: 5000000 },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden my-6 animate-in zoom-in-95 duration-200">
        <div className="bg-blue-900 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-base">
                Recharger le solde agence B2B
              </div>
              <div className="text-xs text-blue-200">
                Agence : {activeAgency.name} ({activeAgency.code})
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-blue-800 hover:bg-blue-700 flex items-center justify-center text-slate-300 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleRecharge} className="p-6 space-y-6">
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-slate-400 uppercase">
                Solde actuel disponible
              </div>
              <div className="font-black text-2xl text-slate-900 mt-0.5">
                {formatPrice(activeAgency.creditBalanceDZD, currency)}
              </div>
            </div>
            <span className="text-xs bg-emerald-100 text-emerald-800 font-bold px-2.5 py-1 rounded-full">
              Plafond autorisé OK
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Montant à créditer (en Dinar DZD)
            </label>
            <div className="relative">
              <input
                type="number"
                value={amountDZD}
                onChange={(e) => setAmountDZD(Number(e.target.value))}
                className="w-full px-4 py-3 rounded-2xl border border-slate-300 font-black text-xl text-slate-900 focus:outline-none focus:border-blue-600"
                required
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 font-bold text-slate-400">
                DZD (DA)
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
              {presetAmounts.map((p) => (
                <button
                  type="button"
                  key={p.value}
                  onClick={() => setAmountDZD(p.value)}
                  className={`py-1.5 px-2 rounded-xl text-xs font-bold transition-colors ${
                    amountDZD === p.value
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Mode de versement (Simulation B2B)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'virement', label: 'Virement bancaire (BEA/BNA)' },
                { id: 'ccp', label: 'Versement CCP (Algérie Poste)' },
                { id: 'cheque', label: 'Chèque de banque / Espèces' },
              ].map((m) => (
                <button
                  type="button"
                  key={m.id}
                  onClick={() => setMethod(m.id as 'virement' | 'ccp' | 'cheque')}
                  className={`p-2.5 rounded-xl text-xs font-bold border transition-all ${
                    method === m.id
                      ? 'bg-blue-50 border-blue-600 text-blue-900 shadow-sm'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              Référence de versement / Reçu #
            </label>
            <input
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-sm font-bold text-slate-700"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-black py-3.5 rounded-2xl shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 transition-all"
          >
            <CheckCircle2 className="w-5 h-5" />
            <span>
              Créditer mon compte de +{amountDZD.toLocaleString('fr-DZ')} DA
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
