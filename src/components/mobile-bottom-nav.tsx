'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Calendar,
  Users,
  Activity,
  DollarSign,
  Gift,
  Building2,
  LifeBuoy,
  Menu,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { useLayout } from './layout-shell';

interface BottomNavTab {
  label: string;
  href?: string;
  icon: React.ComponentType<{ className?: string }>;
  action?: 'menu';
}

export function MobileBottomNav() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { isMobileMenuOpen, toggleMobileMenu } = useLayout();

  if (!user) return null;

  const role = user.role || 'physiotherapist';

  const getTabs = (): BottomNavTab[] => {
    if (role === 'superadmin') {
      return [
        { label: 'Empresas', href: '/admin', icon: Building2 },
        { label: 'Suporte', href: '/suporte', icon: LifeBuoy },
        { label: 'Menu', icon: Menu, action: 'menu' },
      ];
    }

    if (role === 'clinic_admin') {
      return [
        { label: 'Início', href: '/', icon: LayoutDashboard },
        { label: 'Agenda', href: '/atendimentos', icon: Calendar },
        { label: 'Pacientes', href: '/pacientes', icon: Users },
        { label: 'Financeiro', href: '/financeiro', icon: DollarSign },
        { label: 'Mais', icon: Menu, action: 'menu' },
      ];
    }

    if (role === 'secretary') {
      return [
        { label: 'Início', href: '/', icon: LayoutDashboard },
        { label: 'Agenda', href: '/atendimentos', icon: Calendar },
        { label: 'Pacientes', href: '/pacientes', icon: Users },
        { label: 'Anivers.', href: '/aniversariantes', icon: Gift },
        { label: 'Mais', icon: Menu, action: 'menu' },
      ];
    }

    return [
      { label: 'Início', href: '/', icon: LayoutDashboard },
      { label: 'Agenda', href: '/atendimentos', icon: Calendar },
      { label: 'Pacientes', href: '/pacientes', icon: Users },
      { label: 'Evoluções', href: '/evolucoes', icon: Activity },
      { label: 'Mais', icon: Menu, action: 'menu' },
    ];
  };

  const isTabActive = (href?: string) => {
    if (!href) return false;
    const isEvolutionRoute =
      pathname.startsWith('/evolutions') ||
      pathname.startsWith('/evolucoes') ||
      pathname.includes('/evolution') ||
      pathname.includes('/evolucao');

    if (href === '/') return pathname === '/';
    if (href === '/evolucoes') return isEvolutionRoute;
    if (href === '/pacientes') {
      return (
        pathname === '/pacientes' ||
        pathname === '/patients' ||
        ((pathname.startsWith('/pacientes/') || pathname.startsWith('/patients/')) &&
          !isEvolutionRoute)
      );
    }
    if (href === '/atendimentos') {
      return pathname.startsWith('/atendimentos') || pathname.startsWith('/appointments');
    }
    if (href === '/financeiro') {
      return pathname.startsWith('/financeiro') || pathname.startsWith('/financial');
    }
    if (href === '/aniversariantes') {
      return pathname.startsWith('/aniversariantes') || pathname.startsWith('/birthdays');
    }
    if (href === '/suporte') {
      return pathname.startsWith('/suporte') || pathname.startsWith('/support');
    }
    return pathname === href || pathname.startsWith(href);
  };

  const tabs = getTabs();

  return (
    <nav
      aria-label="Navegação principal mobile"
      className="lg:hidden shrink-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/90 dark:border-slate-800 pb-safe select-none print:hidden"
    >
      <div
        className={`grid ${
          tabs.length === 3 ? 'grid-cols-3' : 'grid-cols-5'
        } items-stretch px-1.5 pt-1 pb-1.5`}
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = tab.action === 'menu' ? isMobileMenuOpen : isTabActive(tab.href);

          const inner = (
            <div className="flex flex-col items-center justify-center gap-0.5 min-h-[48px] w-full rounded-xl transition-transform active:scale-95">
              <div
                className={`flex items-center justify-center w-10 h-7 rounded-full transition-colors ${
                  active
                    ? 'bg-blue-600/12 dark:bg-blue-500/20 text-blue-600 dark:text-cyan-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-[19px] h-[19px]" />
              </div>
              <span
                className={`text-[10px] leading-tight truncate max-w-full px-0.5 ${
                  active
                    ? 'font-bold text-blue-600 dark:text-cyan-400'
                    : 'font-medium text-slate-500 dark:text-slate-400'
                }`}
              >
                {tab.label}
              </span>
            </div>
          );

          if (tab.action === 'menu') {
            return (
              <button
                key={tab.label}
                type="button"
                onClick={toggleMobileMenu}
                aria-label="Abrir menu completo"
                aria-expanded={isMobileMenuOpen}
                className="flex items-center justify-center cursor-pointer focus:outline-none"
              >
                {inner}
              </button>
            );
          }

          return (
            <Link
              key={tab.href}
              href={tab.href!}
              prefetch={false}
              aria-current={active ? 'page' : undefined}
              className="flex items-center justify-center cursor-pointer focus:outline-none"
            >
              {inner}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
