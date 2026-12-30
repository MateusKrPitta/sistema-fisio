'use client';

import React from 'react';
import Link from 'next/link';
import { Clock, Sparkles, Lock, ArrowRight, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/auth-context';

export interface TrialState {
  isTrial: boolean;
  isExpired: boolean;
  daysLeft: number;
  endsAtLabel: string | null;
}

export function getTrialState(user: ReturnType<typeof useAuth>['user']): TrialState {
  const company = user?.company;
  if (!user || user.role === 'superadmin' || !company || company.subscriptionStatus !== 'trial') {
    return { isTrial: false, isExpired: false, daysLeft: 0, endsAtLabel: null };
  }

  if (!company.trialEndsAt) {
    return { isTrial: true, isExpired: false, daysLeft: 7, endsAtLabel: null };
  }

  const endMs = new Date(company.trialEndsAt).getTime();
  if (Number.isNaN(endMs)) {
    return { isTrial: true, isExpired: false, daysLeft: 7, endsAtLabel: null };
  }

  const diffMs = endMs - Date.now();
  const isExpired = diffMs <= 0;
  const daysLeft = isExpired ? 0 : Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  const endsAtLabel = new Date(endMs).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
  });

  return { isTrial: true, isExpired, daysLeft, endsAtLabel };
}

export function TrialBanner() {
  const { user } = useAuth();
  const trial = getTrialState(user);

  if (!trial.isTrial || trial.isExpired) return null;

  const isUrgent = trial.daysLeft <= 2;
  const canManageSubscription = user?.role === 'clinic_admin';

  return (
    <div
      className={`shrink-0 px-3 sm:px-6 py-2 border-b flex flex-wrap items-center justify-between gap-2 text-xs transition-colors ${
        isUrgent
          ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200'
          : 'bg-blue-50/90 dark:bg-blue-950/50 border-blue-200/80 dark:border-blue-800/70 text-blue-900 dark:text-blue-200'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        {isUrgent ? (
          <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
        ) : (
          <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
        )}
        <p className="truncate font-medium">
          {trial.daysLeft === 1
            ? 'Último dia do seu teste grátis (Plano Prata).'
            : `Teste grátis do Plano Prata · Faltam ${trial.daysLeft} dias`}
          {trial.endsAtLabel ? ` (até ${trial.endsAtLabel})` : ''}
        </p>
      </div>

      {canManageSubscription && (
        <Link
          href="/subscription"
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors shrink-0 ${
            isUrgent
              ? 'bg-amber-600 hover:bg-amber-700 text-white'
              : 'bg-blue-600 hover:bg-blue-700 text-white'
          }`}
        >
          <span>Ativar plano</span>
          <ArrowRight className="w-3 h-3" />
        </Link>
      )}
    </div>
  );
}

export function TrialExpiredGate() {
  const { user, logout } = useAuth();
  const canManageSubscription = user?.role === 'clinic_admin';

  return (
    <div className="flex-1 flex items-center justify-center p-4 sm:p-8 bg-slate-50 dark:bg-slate-950 overflow-y-auto">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-6 sm:p-8 text-center space-y-5">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 text-amber-600 dark:text-amber-400">
          <Lock className="w-6 h-6" />
        </div>

        <div className="space-y-2">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
            Seu período de teste grátis de 7 dias encerrou
          </h2>
          <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
            Fique tranquilo: todos os seus pacientes, avaliações, evoluções e registros financeiros continuam salvos com segurança. Ative um plano para retomar os atendimentos imediatamente.
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 p-3.5 flex items-center justify-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>Planos a partir de R$ 99/mês · Ativação via PIX sem taxa de adesão</span>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 pt-1">
          {canManageSubscription ? (
            <Link
              href="/subscription"
              className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-medium inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>Ativar plano em Minha Assinatura</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Peça ao administrador da clínica para ativar a assinatura em <strong>Minha Assinatura</strong>.
            </p>
          )}

          <button
            type="button"
            onClick={logout}
            className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-[13px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair da conta</span>
          </button>
        </div>
      </div>
    </div>
  );
}
