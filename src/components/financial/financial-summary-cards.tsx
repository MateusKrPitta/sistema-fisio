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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Saldo Líquido
            </span>
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                summary.saldoLiquido >= 0
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                  : 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'
              }`}
            >
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <p
            className={`text-2xl font-extrabold tabular-nums ${
              summary.saldoLiquido >= 0
                ? 'text-slate-900 dark:text-slate-100'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatCurrency(summary.saldoLiquido)}
          </p>
          <span className="text-xs text-slate-500 dark:text-slate-400 block">
            Receitas baixadas (-) despesas
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              Receitas Recebidas
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatCurrency(summary.totalBaixado)}
          </p>
          <span className="text-xs text-slate-500 dark:text-slate-400 block">
            {summary.sessoesBaixadasCount} atendimento(s) pagos
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 uppercase tracking-wider">
              Despesas Pagas
            </span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold tabular-nums text-rose-600 dark:text-rose-400">
            {formatCurrency(summary.totalDespesas)}
          </p>
          <span className="text-xs text-slate-500 dark:text-slate-400 block">
            Custos operacionais e salários
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
              Receitas a Receber
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold tabular-nums text-amber-600 dark:text-amber-400">
            {formatCurrency(summary.totalPendente)}
          </p>
          <span className="text-xs text-slate-500 dark:text-slate-400 block">
            Aguardando confirmação de baixa
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
            Receitas Recebidas
          </span>
          <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <TrendingUp className="w-4 h-4" />
          </div>
        </div>
        <p className="text-2xl font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400">
          {formatCurrency(summary.totalBaixado)}
        </p>
        <span className="text-xs text-slate-500 dark:text-slate-400 block">
          {summary.sessoesBaixadasCount} atendimento(s) baixados
        </span>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
            Receitas a Receber
          </span>
          <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Clock className="w-4 h-4" />
          </div>
        </div>
        <p className="text-2xl font-extrabold tabular-nums text-amber-600 dark:text-amber-400">
          {formatCurrency(summary.totalPendente)}
        </p>
        <span className="text-xs text-slate-500 dark:text-slate-400 block">
          Aguardando confirmação de baixa
        </span>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-blue-600 dark:text-cyan-400 uppercase tracking-wider">
            Total Previsto
          </span>
          <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-cyan-400 flex items-center justify-center">
            <DollarSign className="w-4 h-4" />
          </div>
        </div>
        <p className="text-2xl font-extrabold tabular-nums text-blue-600 dark:text-cyan-400">
          {formatCurrency(summary.totalBaixado + summary.totalPendente)}
        </p>
        <span className="text-xs text-slate-500 dark:text-slate-400 block">
          Recebidas + a receber no período
        </span>
      </div>
    </div>
  );
});
