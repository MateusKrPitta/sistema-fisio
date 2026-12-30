'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Users,
  Calendar,
  Activity,
  X,
  Layers,
  Gift,
  DollarSign,
  Building2,
  ShieldCheck,
  BarChart3,
  Smartphone,
  Download,
  LifeBuoy,
  CreditCard
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { useLayout } from './layout-shell';

interface NavItem {
  label: string;
  href: string;
  icon: any;
}

interface NavGroup {
  groupName: string;
  items: NavItem[];
}

export function Sidebar() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { isMobileMenuOpen, closeMobileMenu } = useLayout();

  const userRole = user?.role || 'physiotherapist';

  // Build navigation groups based on role
  const getNavGroups = (): NavGroup[] => {
    if (userRole === 'superadmin') {
      return [
        {
          groupName: 'Super Administração',
          items: [
            { label: 'Empresas e Clínicas', href: '/admin', icon: Building2 },
          ],
        },
      ];
    }

    if (userRole === 'clinic_admin') {
      return [
        {
          groupName: 'Principal',
          items: [
            { label: 'Dashboard', href: '/', icon: LayoutDashboard },
            { label: 'Pacientes', href: '/pacientes', icon: Users },
            { label: 'Atendimentos', href: '/atendimentos', icon: Calendar },
          ],
        },
        {
          groupName: 'Clínica e Avaliação',
          items: [
            { label: 'Avaliações', href: '/avaliacoes/modulos', icon: Layers },
            { label: 'Evoluções', href: '/evolucoes', icon: Activity },
            { label: 'Relatórios', href: '/relatorios', icon: BarChart3 },
          ],
        },
        {
          groupName: 'Gestão da Clínica',
          items: [
            { label: 'Financeiro', href: '/financeiro', icon: DollarSign },
            { label: 'Aniversariantes', href: '/aniversariantes', icon: Gift },
          ],
        },
      ];
    }

    if (userRole === 'secretary') {
      return [
        {
          groupName: 'Principal',
          items: [
            { label: 'Dashboard', href: '/', icon: LayoutDashboard },
            { label: 'Pacientes', href: '/pacientes', icon: Users },
            { label: 'Atendimentos / Agenda', href: '/atendimentos', icon: Calendar },
          ],
        },
        {
          groupName: 'Gestão',
          items: [
            { label: 'Aniversariantes', href: '/aniversariantes', icon: Gift },
          ],
        },
      ];
    }

    // Default: physiotherapist
    return [
      {
        groupName: 'Principal',
        items: [
          { label: 'Dashboard', href: '/', icon: LayoutDashboard },
          { label: 'Meus Pacientes', href: '/pacientes', icon: Users },
          { label: 'Meus Atendimentos', href: '/atendimentos', icon: Calendar },
        ],
      },
      {
        groupName: 'Clínica e Avaliação',
        items: [
          { label: 'Avaliações', href: '/avaliacoes/modulos', icon: Layers },
          { label: 'Evoluções', href: '/evolucoes', icon: Activity },
          { label: 'Relatórios', href: '/relatorios', icon: BarChart3 },
        ],
      },
      {
        groupName: 'Prática',
        items: [
          { label: 'Aniversariantes', href: '/aniversariantes', icon: Gift },
        ],
      },
    ];
  };

  const navGroups = getNavGroups();

  const isSupportActive = pathname === '/support' || pathname === '/suporte';

  const renderSidebarInner = (isMobile = false) => (
    <aside className={`${isMobile ? 'w-[280px] max-w-[85vw]' : 'w-64'} bg-slate-900 text-slate-100 flex flex-col h-full border-r border-slate-800 shrink-0 select-none z-30 overflow-clip`}>
      {/* Brand Header */}
      <div data-tour="sidebar-brand" className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between shrink-0">
        <div className="flex items-center space-x-3 min-w-0">
          <motion.div
            whileHover={{ scale: 1.05, rotate: 5 }}
            className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 shrink-0 overflow-hidden"
          >
            {user?.company?.logoUrl ? (
              <img
                src={user.company.logoUrl}
                alt="Logo da Clínica"
                className="w-full h-full object-cover rounded-xl"
              />
            ) : (
              <span className="font-bold text-xs text-white tracking-wide">
                {(user?.company?.name || 'Clinica Milene Salmazo')
                  .split(' ')
                  .filter(Boolean)
                  .map((w: string) => w[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase()}
              </span>
            )}
          </motion.div>
          <div className="min-w-0">
            <h1 className="font-bold text-sm sm:text-base leading-tight tracking-tight text-white truncate">
              {user?.company?.name || 'Clinica Milene Salmazo'}
            </h1>
            <p className="text-[10px] text-blue-400 font-bold uppercase tracking-wider truncate">
              {userRole === 'superadmin' ? 'Painel Master' : 'FisMovie'}
            </p>
          </div>
        </div>

        {/* Mobile Close Button */}
        <button
          type="button"
          onClick={closeMobileMenu}
          className="lg:hidden w-10 h-10 flex items-center justify-center text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 active:scale-95 transition-all shrink-0 cursor-pointer"
          aria-label="Fechar menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Groups with no-scrollbar */}
      <nav className="flex-1 px-3 py-3 space-y-3 overflow-y-auto no-scrollbar">
        {navGroups.map((group) => (
          <div key={group.groupName} className="space-y-1">
            <p className="px-3 text-[10px] font-extrabold uppercase tracking-wider text-slate-400/90 mb-1">
              {group.groupName}
            </p>
            {group.items.map((item) => {
              const Icon = item.icon;
              const isEvolutionRoute = pathname.startsWith('/evolutions') || pathname.startsWith('/evolucoes') || pathname.includes('/evolution') || pathname.includes('/evolucao');
              const isActive = item.href === '/'
                ? pathname === '/'
                : (item.href === '/evolucoes' || item.href === '/evolutions')
                ? isEvolutionRoute
                : (item.href === '/avaliacoes/modulos' || item.href === '/custom-forms/modules')
                ? (pathname.startsWith('/avaliacoes') || pathname.startsWith('/custom-forms'))
                : (item.href === '/pacientes' || item.href === '/patients')
                ? (pathname === '/pacientes' || pathname === '/patients' || ((pathname.startsWith('/pacientes/') || pathname.startsWith('/patients/')) && !isEvolutionRoute))
                : (item.href === '/atendimentos' || item.href === '/appointments')
                ? (pathname.startsWith('/atendimentos') || pathname.startsWith('/appointments'))
                : pathname === item.href || pathname.startsWith(item.href);

              return (
                <motion.div key={item.href} whileHover={{ x: 2 }} whileTap={{ scale: 0.98 }}>
                  <Link
                    href={item.href}
                    data-tour={`sidebar-nav-${item.href}`}
                    prefetch={false}
                    onClick={closeMobileMenu}
                    className={`flex items-center space-x-3 px-3 ${
                      isMobile ? 'min-h-[44px] py-2.5 text-[13px]' : 'py-2 text-xs'
                    } rounded-xl font-semibold transition-all duration-200 ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    <span className="truncate">{item.label}</span>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Modern Fixed Bottom Action Section */}
      <div className={`p-3 border-t border-slate-800/80 space-y-2 shrink-0 bg-slate-900/95 ${isMobile ? 'pb-[max(0.875rem,env(safe-area-inset-bottom))]' : ''}`}>
        {/* Suporte e Ajuda */}
        <Link
          href="/suporte"
          data-tour="sidebar-support"
          prefetch={false}
          onClick={closeMobileMenu}
          className={`w-full flex items-center justify-between px-3 ${isMobile ? 'min-h-[44px] py-2.5 text-[13px]' : 'py-2 text-xs'} rounded-xl border font-semibold transition-all group cursor-pointer ${
            isSupportActive
              ? 'bg-blue-600 border-blue-500 text-white shadow-md shadow-blue-600/30'
              : 'bg-slate-800/40 hover:bg-slate-800 border-slate-800 text-slate-300 hover:text-white'
          }`}
          title="Central de Suporte e Atendimento"
        >
          <div className="flex items-center gap-2.5">
            <LifeBuoy
              className={`w-4 h-4 transition-transform group-hover:rotate-45 ${
                isSupportActive ? 'text-white' : 'text-cyan-400'
              }`}
            />
            <span className="truncate">Suporte e Ajuda</span>
          </div>
          <span className="flex h-2 w-2 relative" title="Canal Ativo">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
        </Link>

        {/* Botão de Instalação PWA (somente mobile) */}
        {isMobile && (
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('open-pwa-install'));
              }
            }}
            data-tour="sidebar-pwa"
            className="lg:hidden w-full flex items-center justify-between px-3 min-h-[44px] py-2.5 rounded-xl bg-blue-950/30 hover:bg-blue-900/40 border border-blue-500/20 text-blue-400 hover:text-blue-300 text-[13px] font-semibold transition group cursor-pointer"
            title="Instalar FisMovie no celular"
          >
            <div className="flex items-center gap-2.5">
              <Smartphone className="w-4 h-4 text-blue-400 group-hover:scale-110 transition-transform" />
              <span className="truncate">Instalar Aplicativo</span>
            </div>
            <Download className="w-3.5 h-3.5 text-blue-400/70 group-hover:translate-y-0.5 transition-transform" />
          </button>
        )}
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Sidebar Sticky Container */}
      <div className="hidden lg:block w-64 shrink-0">
        {renderSidebarInner(false)}
      </div>

      {/* Mobile Drawer Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
              onClick={closeMobileMenu}
            />
            {/* Drawer container */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="relative z-10 h-full shrink-0"
            >
              {renderSidebarInner(true)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
