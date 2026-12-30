'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, X, ArrowRight, Check } from 'lucide-react';

export interface ReleaseHighlightItem {
  title: string;
  description: string;
  tag?: 'novo' | 'melhoria' | 'correcao';
  link?: string | null;
}

export interface SystemReleasePayload {
  version: string;
  publishedAt: string;
  expiresAt?: string;
  title: string;
  summary: string;
  showModal?: boolean;
  highlights: ReleaseHighlightItem[];
}

interface WhatsNewModalProps {
  release: SystemReleasePayload | null;
  onDismiss: () => void;
  onNavigate?: (link: string) => void;
  submitting?: boolean;
}

export function WhatsNewModal({
  release,
  onDismiss,
  onNavigate,
  submitting = false,
}: WhatsNewModalProps) {
  const getTagBadge = (tag?: string) => {
    switch (tag) {
      case 'novo':
        return (
          <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80">
            Novo
          </span>
        );
      case 'correcao':
        return (
          <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80">
            Correção
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-cyan-300 border border-blue-200 dark:border-blue-800/80">
            Melhoria
          </span>
        );
    }
  };

  return (
    <AnimatePresence>
      {release && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-clip">
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xl max-w-lg w-full max-h-[85dvh] overflow-clip flex flex-col"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3 shrink-0">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-cyan-400 border border-blue-200 dark:border-blue-800/80 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
                      {release.title}
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                      v{release.version}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {release.summary}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={onDismiss}
                aria-label="Fechar novidades"
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0 disabled:opacity-45"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-3">
              {release.highlights.map((item, idx) => (
                <div
                  key={`${release.version}-${idx}`}
                  className="bg-slate-50/80 dark:bg-slate-950/90 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                      {item.title}
                    </h4>
                    {getTagBadge(item.tag)}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.description}
                  </p>
                  {item.link && onNavigate && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => onNavigate(item.link!)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-cyan-400 hover:text-blue-700 dark:hover:text-cyan-300 transition-colors cursor-pointer"
                      >
                        <span>Conhecer recurso</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="px-5 py-3.5 bg-slate-50/70 dark:bg-slate-950/50 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Este aviso não será exibido novamente.
              </span>
              <button
                type="button"
                disabled={submitting}
                onClick={onDismiss}
                className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-medium inline-flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shrink-0"
              >
                <Check className="w-4 h-4" />
                <span>Entendi, continuar</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
