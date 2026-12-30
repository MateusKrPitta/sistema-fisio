'use client';

import React from 'react';
import { Clock, DollarSign, TrendingDown, TrendingUp } from 'lucide-react';
import { formatCurrency } from '@/components/currency-input';

export interface FinancialSummaryData {
  totalBaixado: number;
  totalPendente: number;
  totalDespesas: number;
  saldoLiquido: number;
  sessoesBaixadasCount: number;
}

interface FinancialSummaryCardsProps {
  isPlanAllowed: boolean;
  summary: FinancialSummaryData;
}

export const FinancialSummaryCards = React.memo(function FinancialSummaryCards({
  isPlanAllowed,
  summary,
}: FinancialSummaryCardsProps) {
  if (isPlanAllowed) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-1 sm:space-y-1.5 min-w-0">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[10px] sm:text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">
              Saldo Líquido
            </span>
            <div
              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center shrink-0 ${
                summary.saldoLiquido >= 0
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                  : 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'
              }`}
            >
              <DollarSign className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <p
            className={`text-lg sm:text-2xl font-extrabold font-mono tabular-nums truncate ${
              summary.saldoLiquido >= 0
                ? 'text-slate-900 dark:text-slate-100'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatCurrency(summary.saldoLiquido)}
          </p>
          <span className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 block truncate">
            Receitas (-) despesas
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-1 sm:space-y-1.5 min-w-0">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[10px] sm:text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider truncate">
              Recebidas
            </span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <p className="text-lg sm:text-2xl font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 truncate">
            {formatCurrency(summary.totalBaixado)}
          </p>
          <span className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 block truncate">
            {summary.sessoesBaixadasCount} atendimento(s) pagos
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-1 sm:space-y-1.5 min-w-0">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[10px] sm:text-[11px] font-semibold text-rose-600 dark:text-rose-400 uppercase tracking-wider truncate">
              Despesas
            </span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <TrendingDown className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <p className="text-lg sm:text-2xl font-extrabold font-mono tabular-nums text-rose-600 dark:text-rose-400 truncate">
            {formatCurrency(summary.totalDespesas)}
          </p>
          <span className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 block truncate">
            Custos e salários
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-1 sm:space-y-1.5 min-w-0">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[10px] sm:text-[11px] font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider truncate">
              A Receber
            </span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <p className="text-lg sm:text-2xl font-extrabold font-mono tabular-nums text-amber-600 dark:text-amber-400 truncate">
            {formatCurrency(summary.totalPendente)}
          </p>
          <span className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 block truncate">
            Aguardando baixa
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-1 sm:space-y-1.5 min-w-0">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[10px] sm:text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider truncate">
            Recebidas
          </span>
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
        </div>
        <p className="text-lg sm:text-2xl font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 truncate">
          {formatCurrency(summary.totalBaixado)}
        </p>
        <span className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 block truncate">
          {summary.sessoesBaixadasCount} atendimento(s) baixados
        </span>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-1 sm:space-y-1.5 min-w-0">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[10px] sm:text-[11px] font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider truncate">
            A Receber
          </span>
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
        </div>
        <p className="text-lg sm:text-2xl font-extrabold font-mono tabular-nums text-amber-600 dark:text-amber-400 truncate">
          {formatCurrency(summary.totalPendente)}
        </p>
        <span className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 block truncate">
          Aguardando baixa
        </span>
      </div>

      <div className="col-span-2 sm:col-span-1 bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-1 sm:space-y-1.5 min-w-0">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[10px] sm:text-[11px] font-semibold text-blue-600 dark:text-cyan-400 uppercase tracking-wider truncate">
            Total Previsto
          </span>
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
            <DollarSign className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
        </div>
        <p className="text-lg sm:text-2xl font-extrabold font-mono tabular-nums text-blue-600 dark:text-cyan-400 truncate">
          {formatCurrency(summary.totalBaixado + summary.totalPendente)}
        </p>
        <span className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 block truncate">
          Recebidas + a receber no período
        </span>
      </div>
    </div>
  );
});
