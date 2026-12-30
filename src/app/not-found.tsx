'use client';

import { FileQuestion } from 'lucide-react';
import { BackButton } from '@/components/back-button';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100">
      <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm max-w-md w-full text-center space-y-4">
        <div className="w-16 h-16 bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-cyan-400 rounded-2xl flex items-center justify-center mx-auto border border-blue-200/70 dark:border-blue-800/60">
          <FileQuestion className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold">Página não encontrada</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          O recurso ou endereço acessado não está disponível ou foi movido.
        </p>
        <div className="pt-1 flex justify-center">
          <BackButton href="/" label="Voltar ao início" className="h-9" />
        </div>
      </div>
    </div>
  );
}
