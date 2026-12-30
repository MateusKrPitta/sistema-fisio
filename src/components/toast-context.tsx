'use client';

import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  type?: ToastType;
  duration?: number;
}

export interface ToastFn {
  (options: { title: string; description?: string; type?: ToastType; duration?: number }): void;
  success: (title: string, description?: string) => void;
  error: (title: string, description?: string) => void;
  info: (title: string, description?: string) => void;
  warning: (title: string, description?: string) => void;
}

interface ToastContextType {
  toast: ToastFn;
  showToast: (title: string, type?: ToastType, description?: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const baseToast = useCallback(
    ({ title, description, type = 'info', duration = 4000 }: { title: string; description?: string; type?: ToastType; duration?: number }) => {
      const id = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      const newToast: ToastMessage = { id, title, description, type, duration };

      setToasts((prev) => [newToast, ...prev].slice(0, 5));

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
    },
    [removeToast]
  );

  const toast = useMemo(() => {
    const fn = (options: { title: string; description?: string; type?: ToastType; duration?: number }) => {
      baseToast(options);
    };

    fn.success = (title: string, description?: string) => {
      baseToast({ title, description, type: 'success' });
    };
    fn.error = (title: string, description?: string) => {
      baseToast({ title, description, type: 'error' });
    };
    fn.info = (title: string, description?: string) => {
      baseToast({ title, description, type: 'info' });
    };
    fn.warning = (title: string, description?: string) => {
      baseToast({ title, description, type: 'warning' });
    };

    return fn as ToastFn;
  }, [baseToast]);

  const showToast = useCallback(
    (title: string, type: ToastType = 'info', description?: string) => {
      toast({ title, description, type });
    },
    [toast]
  );

  return (
    <ToastContext.Provider value={{ toast, showToast }}>
      {children}
      {/* Global Custom Toast Notification Container */}
      <div className="fixed top-4 right-4 z-80 flex flex-col gap-2 max-w-[360px] w-[calc(100vw-2rem)] pointer-events-none">
        <AnimatePresence mode="popLayout">
          {toasts.map((t) => {
            const isSuccess = t.type === 'success';
            const isError = t.type === 'error';
            const isWarning = t.type === 'warning';
            const hasDescription = Boolean(t.description && t.description.trim().length > 0);

            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: -12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.96 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                role="status"
                className={`pointer-events-auto px-3.5 py-2.5 rounded-xl border backdrop-blur-md shadow-lg shadow-slate-950/10 dark:shadow-slate-950/50 flex gap-2.5 bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-slate-100 ${
                  hasDescription ? 'items-start' : 'items-center'
                } ${
                  isSuccess
                    ? 'border-emerald-200 dark:border-emerald-800/70'
                    : isError
                    ? 'border-rose-200 dark:border-rose-800/70'
                    : isWarning
                    ? 'border-amber-200 dark:border-amber-800/70'
                    : 'border-blue-200 dark:border-blue-800/70'
                }`}
              >
                {/* Icon */}
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                    hasDescription ? 'mt-0.5' : ''
                  } ${
                    isSuccess
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-800/80'
                      : isError
                      ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-200/80 dark:border-rose-800/80'
                      : isWarning
                      ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-200/80 dark:border-amber-800/80'
                      : 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-cyan-400 border-blue-200/80 dark:border-blue-800/80'
                  }`}
                >
                  {isSuccess && <CheckCircle2 className="w-4 h-4" />}
                  {isError && <AlertCircle className="w-4 h-4" />}
                  {isWarning && <AlertTriangle className="w-4 h-4" />}
                  {!isSuccess && !isError && !isWarning && <Info className="w-4 h-4" />}
                </div>

                {/* Text Content */}
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-semibold leading-snug text-slate-900 dark:text-slate-100">
                    {t.title}
                  </p>
                  {hasDescription && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                      {t.description}
                    </p>
                  )}
                </div>

                {/* Close Button */}
                <button
                  type="button"
                  onClick={() => removeToast(t.id)}
                  aria-label="Fechar aviso"
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
