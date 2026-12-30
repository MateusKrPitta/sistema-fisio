'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, RotateCcw, Trash2, X } from 'lucide-react';
import { formatCurrency } from '@/components/currency-input';

export interface FinancialConfirmPayload {
  mode: 'estornar' | 'excluir';
  id: number;
  title: string;
  amount: number;
  type: 'receita' | 'despesa';
}

interface FinancialConfirmModalProps {
  action: FinancialConfirmPayload | null;
  confirming: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const FinancialConfirmModal = React.memo(function FinancialConfirmModal({
  action,
  confirming,
  onClose,
  onConfirm,
}: FinancialConfirmModalProps) {
  return (
    <AnimatePresence>
      {action && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-clip">
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xl max-w-md w-full overflow-clip flex flex-col"
          >
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    action.mode === 'estornar'
                      ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/80'
                      : 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/80'
                  }`}
                >
                  {action.mode === 'estornar' ? (
                    <RotateCcw className="w-4 h-4" />
                  ) : (
                    <Trash2 className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {action.mode === 'estornar'
                      ? 'Estornar baixa financeira?'
                      : 'Excluir lançamento financeiro?'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {action.mode === 'estornar'
                      ? 'O status voltará para Pendente'
                      : 'Esta ação não pode ser desfeita'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={confirming}
                onClick={onClose}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-45"
                aria-label="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-[13px] text-slate-600 dark:text-slate-300">
              <div className="bg-slate-50/80 dark:bg-slate-950/90 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {action.title}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {action.type === 'receita' ? 'Entrada (Receita)' : 'Saída (Despesa)'}
                  </p>
                </div>
                <span
                  className={`text-sm font-bold font-mono tabular-nums shrink-0 ${
                    action.type === 'receita'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {action.type === 'receita' ? '+' : '-'} {formatCurrency(action.amount)}
                </span>
              </div>

              {action.mode === 'estornar' ? (
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Ao confirmar, a data de pagamento será removida, o lançamento voltará para{' '}
                  <strong className="text-amber-700 dark:text-amber-300">Pendente</strong> e os totais do
                  caixa serão recalculados. O registro do atendimento na agenda permanece preservado.
                </p>
              ) : (
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  O lançamento será removido permanentemente do fluxo de caixa. Se o objetivo for apenas
                  reabrir o pagamento, prefira usar{' '}
                  <strong className="text-slate-900 dark:text-slate-100">Estornar</strong>.
                </p>
              )}
            </div>

            <div className="px-5 py-3.5 bg-slate-50/70 dark:bg-slate-950/50 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                disabled={confirming}
                onClick={onClose}
                className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-[13px] font-medium transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={confirming}
                onClick={onConfirm}
                className={`h-9 px-4 rounded-lg text-white text-[13px] font-medium inline-flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                  action.mode === 'estornar'
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {confirming ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : action.mode === 'estornar' ? (
                  <RotateCcw className="w-3.5 h-3.5" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>{action.mode === 'estornar' ? 'Confirmar estorno' : 'Excluir lançamento'}</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
});
