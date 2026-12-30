'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Rocket,
  Check,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Users,
  Calendar,
  Layers,
  Activity,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { api } from '@/lib/api';

export interface OnboardingState {
  hasPatient: boolean;
  hasAppointment: boolean;
  hasEvaluation: boolean;
  hasEvolution: boolean;
  hasTeamOrClinic: boolean;
  completedCount: number;
  totalSteps: number;
  allCompleted: boolean;
  dismissed: boolean;
  completedAt?: string | null;
  justCompleted?: boolean;
  shouldShow: boolean;
}

interface OnboardingTask {
  id: string;
  stepNumber: number;
  title: string;
  description: string;
  href: string;
  actionText: string;
  icon: LucideIcon;
  isCompleted: boolean;
}

interface OnboardingProgressCardProps {
  onboarding?: OnboardingState | null;
  onDismissed?: () => void;
}

export function OnboardingProgressCard({
  onboarding,
  onDismissed,
}: OnboardingProgressCardProps) {
  const { user } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    if (onboarding?.dismissed || onboarding?.allCompleted || onboarding?.shouldShow === false) {
      setIsDismissed(true);
    }
  }, [onboarding]);

  const tasks: OnboardingTask[] = useMemo(() => {
    const hasPatients = Boolean(onboarding?.hasPatient);
    const hasAppointments = Boolean(onboarding?.hasAppointment);
    const hasEvaluations = Boolean(onboarding?.hasEvaluation);
    const hasEvolutions = Boolean(onboarding?.hasEvolution);
    const hasClinicConfig = Boolean(
      onboarding?.hasTeamOrClinic ?? (user?.company?.name || user?.company?.logoUrl)
    );

    return [
      {
        id: 'patient',
        stepNumber: 1,
        title: 'Cadastrar paciente',
        description: 'Prontuário e queixa inicial',
        href: '/pacientes/new',
        actionText: 'Cadastrar',
        icon: Users,
        isCompleted: hasPatients,
      },
      {
        id: 'appointment',
        stepNumber: 2,
        title: 'Agendar atendimento',
        description: 'Consulta na grade da clínica',
        href: '/atendimentos',
        actionText: 'Abrir agenda',
        icon: Calendar,
        isCompleted: hasAppointments,
      },
      {
        id: 'evaluation',
        stepNumber: 3,
        title: 'Avaliação clínica',
        description: 'Mapa de dor e postura',
        href: '/avaliacoes/modulos',
        actionText: 'Iniciar avaliação',
        icon: Layers,
        isCompleted: hasEvaluations,
      },
      {
        id: 'evolution',
        stepNumber: 4,
        title: 'Registrar evolução',
        description: 'Conduta após a sessão',
        href: '/evolucoes',
        actionText: 'Lançar evolução',
        icon: Activity,
        isCompleted: hasEvolutions,
      },
      {
        id: 'team',
        stepNumber: 5,
        title: 'Configurar clínica',
        description: 'Equipe, CREFITO e marca',
        href: user?.role === 'superadmin' ? '/admin' : '/equipe',
        actionText: 'Gerenciar equipe',
        icon: ShieldCheck,
        isCompleted: hasClinicConfig,
      },
    ];
  }, [onboarding, user]);

  const completedCount = tasks.filter((t) => t.isCompleted).length;
  const progressPercent = Math.round((completedCount / tasks.length) * 100);
  const isAllCompleted = progressPercent === 100;
  const nextTask = tasks.find((t) => !t.isCompleted) ?? null;

  const handleDismiss = async () => {
    setIsDismissed(true);
    onDismissed?.();
    try {
      await api.post('/account/onboarding', { dismissed: true });
    } catch (err) {
      console.error('Erro ao salvar ocultação do onboarding:', err);
    }
  };

  if (!onboarding || !onboarding.shouldShow || isDismissed || isAllCompleted) {
    return null;
  }

  return (
    <motion.section
      aria-label="Primeiros passos da clínica"
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="@container relative rounded-2xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-slate-900/95 shadow-xs overflow-hidden text-slate-900 dark:text-slate-100"
    >
      {/* Linha superior discreta de progresso */}
      <div className="w-full h-[2px] bg-slate-100 dark:bg-slate-800/80 overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-400"
          initial={{ width: 0 }}
          animate={{ width: `${progressPercent}%` }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
      </div>

      {/* Cabeçalho compacto em linha única */}
      <div className="px-4 py-3 sm:px-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-500/10 border border-blue-200/70 dark:border-blue-500/20 flex items-center justify-center text-blue-600 dark:text-cyan-400 shrink-0">
            <Rocket className="w-4 h-4" />
          </div>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
            <h2 className="text-[13px] sm:text-sm font-semibold text-slate-900 dark:text-slate-100 tracking-tight truncate">
              Primeiros passos
            </h2>

            <span className="text-slate-300 dark:text-slate-700 hidden sm:inline" aria-hidden="true">
              •
            </span>

            {/* Indicador segmentado compacto */}
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center gap-1" aria-hidden="true">
                {tasks.map((t) => (
                  <span
                    key={t.id}
                    className={`h-1.5 w-4 rounded-full transition-colors ${
                      t.isCompleted
                        ? 'bg-emerald-500 dark:bg-emerald-400'
                        : t.id === nextTask?.id
                        ? 'bg-blue-600 dark:bg-cyan-400'
                        : 'bg-slate-200 dark:bg-slate-800'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                {completedCount}/{tasks.length}
                <span className="text-blue-600 dark:text-cyan-400 font-semibold ml-1.5">
                  {progressPercent}%
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* Controles discretos */}
        <div className="flex items-center gap-1.5 shrink-0">
          {isCollapsed && nextTask && (
            <Link
              href={nextTask.href}
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition shadow-2xs"
            >
              <span>Próximo: {nextTask.title}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}

          <button
            type="button"
            onClick={() => setIsCollapsed((prev) => !prev)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800/80 transition cursor-pointer"
          >
            <span>{isCollapsed ? 'Ver etapas' : 'Recolher'}</span>
            {isCollapsed ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:text-slate-500 dark:hover:text-slate-200 dark:hover:bg-slate-800/80 transition cursor-pointer"
            title="Ocultar primeiros passos"
            aria-label="Ocultar primeiros passos"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Faixa horizontal compacta com as 5 etapas */}
      <AnimatePresence initial={false}>
        {!isCollapsed && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-3.5 pt-0.5 sm:px-5 sm:pb-4">
              <div className="grid grid-cols-1 @md:grid-cols-2 @4xl:grid-cols-5 gap-2">
                {tasks.map((task) => {
                  const Icon = task.icon;
                  const isNext = !task.isCompleted && task.id === nextTask?.id;

                  if (task.isCompleted) {
                    return (
                      <div
                        key={task.id}
                        className="flex flex-col justify-between p-3 rounded-xl border border-emerald-200/70 dark:border-emerald-900/40 bg-emerald-50/40 dark:bg-emerald-950/15"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="w-6 h-6 rounded-lg bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                            </div>
                            <span className="text-[10px] font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-400/90">
                              Concluído
                            </span>
                          </div>

                          <h3 className="text-[13px] font-medium text-slate-500 dark:text-slate-400 line-through decoration-slate-400/60 dark:decoration-slate-600 leading-snug">
                            {task.title}
                          </h3>
                          <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-snug mt-0.5 line-clamp-1">
                            {task.description}
                          </p>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <Link
                      key={task.id}
                      href={task.href}
                      className={`group flex flex-col justify-between p-3 rounded-xl border transition-all duration-150 ${
                        isNext
                          ? 'border-blue-500/45 dark:border-blue-500/40 bg-blue-50/55 hover:bg-blue-50/90 dark:bg-blue-950/30 dark:hover:bg-blue-950/50 hover:border-blue-500/75 shadow-2xs'
                          : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/50 hover:bg-white dark:bg-slate-950/40 dark:hover:bg-slate-800/55 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div
                            className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                              isNext
                                ? 'bg-blue-600 text-white shadow-2xs'
                                : 'bg-slate-100 dark:bg-slate-800/90 text-slate-500 dark:text-slate-400 group-hover:bg-blue-50 dark:group-hover:bg-blue-950/70 group-hover:text-blue-600 dark:group-hover:text-cyan-400'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                          </div>

                          {isNext ? (
                            <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded-md bg-blue-600/10 dark:bg-cyan-400/15 text-blue-700 dark:text-cyan-300">
                              Próximo
                            </span>
                          ) : (
                            <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 tabular-nums">
                              0{task.stepNumber}
                            </span>
                          )}
                        </div>

                        <h3
                          className={`text-[13px] font-semibold leading-snug transition-colors ${
                            isNext
                              ? 'text-slate-900 dark:text-white'
                              : 'text-slate-800 dark:text-slate-200 group-hover:text-slate-950 dark:group-hover:text-white'
                          }`}
                        >
                          {task.title}
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5 line-clamp-1">
                          {task.description}
                        </p>
                      </div>

                      <div
                        className={`mt-2.5 flex items-center gap-1 text-[11px] font-semibold transition-colors ${
                          isNext
                            ? 'text-blue-600 dark:text-cyan-400'
                            : 'text-slate-500 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-cyan-400'
                        }`}
                      >
                        <span>{task.actionText}</span>
                        <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
