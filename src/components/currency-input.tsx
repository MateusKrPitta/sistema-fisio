'use client';

import React from 'react';

interface CurrencyInputProps {
  value: number | string | undefined | null;
  onChange: (value: number) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

export function formatCurrency(value: number | string | undefined | null): string {
  if (value === undefined || value === null || isNaN(Number(value))) return 'R$ 0,00';
  const val = Number(value);
  return val.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function CurrencyInput({
  value,
  onChange,
  placeholder = 'R$ 0,00',
  className = '',
  disabled = false,
}: CurrencyInputProps) {
  // Convert number to integer cents for mask manipulation
  const cents = Math.round((Number(value) || 0) * 100);

  const formatDisplay = (numCents: number) => {
    const floatVal = numCents / 100;
    return floatVal.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawDigits = e.target.value.replace(/\D/g, '');
    const numericCents = Number(rawDigits) || 0;
    const numericFloat = numericCents / 100;
    onChange(numericFloat);
  };

  return (
    <div className="relative">
      <input
        type="text"
        disabled={disabled}
        value={formatDisplay(cents)}
        onChange={handleChange}
        placeholder={placeholder}
        className={`w-full h-9 bg-slate-50/80 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 rounded-lg px-3 py-1.5 text-[13px] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 font-medium tabular-nums focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all ${className} ${
          disabled ? 'opacity-50 cursor-not-allowed bg-slate-100 dark:bg-slate-800' : ''
        }`}
      />
    </div>
  );
}
