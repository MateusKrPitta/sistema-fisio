'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

interface BackButtonProps {
  href?: string;
  onClick?: () => void;
  label?: string;
  children?: React.ReactNode;
  fullWidth?: boolean;
  className?: string;
  title?: string;
}

export function BackButton({
  href,
  onClick,
  label = 'Voltar',
  children,
  fullWidth = false,
  className = '',
  title,
}: BackButtonProps) {
  const baseClasses = `group inline-flex items-center gap-2 h-8 pl-1.5 pr-3 rounded-lg bg-white hover:bg-slate-50 active:bg-slate-100 dark:bg-slate-900/90 dark:hover:bg-slate-800/90 dark:active:bg-slate-800 border border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white shadow-2xs transition-all duration-150 cursor-pointer select-none ${
    fullWidth ? 'w-full justify-center pr-3.5' : 'w-fit'
  } ${className}`;

  const content = (
    <>
      <span className="w-5 h-5 rounded-md bg-slate-100 dark:bg-slate-800/90 group-hover:bg-blue-50 dark:group-hover:bg-blue-500/15 text-slate-500 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-cyan-400 flex items-center justify-center shrink-0 transition-colors duration-150">
        <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-150 group-hover:-translate-x-0.5" />
      </span>
      <span className="truncate">{children ?? label}</span>
    </>
  );

  if (href) {
    return (
      <Link href={href} className={baseClasses} title={title}>
        {content}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={baseClasses} title={title}>
      {content}
    </button>
  );
}
