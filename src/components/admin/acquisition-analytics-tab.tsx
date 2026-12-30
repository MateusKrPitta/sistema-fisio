'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart3,
  Clock,
  Loader2,
  MessageCircle,
  RefreshCw,
  Search,
  Sparkles,
  StickyNote,
  TrendingUp,
  Users,
  X,
  Check,
  Target,
  Globe,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/components/toast-context';
import { CustomSelect, type SelectOption } from '@/components/custom-select';
import { PaginationBar } from '@/components/pagination-bar';

interface BreakdownItem {
  label: string;
  count: number;
  percentage: number;
}

interface CommercialLeadRow {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  clinicName: string | null;
  subject: string;
  message: string | null;
  sourcePage: string;
  utmSource: string | null;
  status: 'new' | 'contacted' | 'converted' | 'discarded';
  notes: string | null;
  createdAt: string;
}

interface AcquisitionPayload {
  summary: {
    totalClinics: number;
    activeTrialClinics: number;
    expiredTrialClinics: number;
    payingActiveClinics: number;
    trialConversionRate: number;
    topChannel: BreakdownItem | null;
    leads: {
      total: number;
      new: number;
      contacted: number;
      converted: number;
      discarded: number;
    };
  };
  breakdowns: {
    referralSources: BreakdownItem[];
    teamSizes: BreakdownItem[];
    primaryGoals: BreakdownItem[];
    leadSubjects: BreakdownItem[];
    leadSourcePages: BreakdownItem[];
  };
  leads: CommercialLeadRow[];
  meta: {
    total: number;
    perPage: number;
    currentPage: number;
    lastPage: number;
    firstPage: number;
    hasMorePages: boolean;
  };
}

const LEAD_STATUS_FILTER_OPTIONS: SelectOption[] = [
  { value: 'all', label: 'Status: Todos' },
  { value: 'new', label: 'Novos', colorDot: 'bg-blue-500' },
  { value: 'contacted', label: 'Em contato', colorDot: 'bg-amber-500' },
  { value: 'converted', label: 'Convertidos', colorDot: 'bg-emerald-500' },
  { value: 'discarded', label: 'Descartados', colorDot: 'bg-slate-400' },
];

const LEAD_STATUS_EDIT_OPTIONS: SelectOption[] = [
  { value: 'new', label: 'Novo', colorDot: 'bg-blue-500' },
  { value: 'contacted', label: 'Em contato', colorDot: 'bg-amber-500' },
  { value: 'converted', label: 'Convertido', colorDot: 'bg-emerald-500' },
  { value: 'discarded', label: 'Descartado', colorDot: 'bg-slate-400' },
];

const STATUS_BADGE_MAP: Record<CommercialLeadRow['status'], { label: string; cls: string }> = {
  new: {
    label: 'Novo',
    cls: 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800',
  },
  contacted: {
    label: 'Em contato',
    cls: 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  },
  converted: {
    label: 'Convertido',
    cls: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  },
  discarded: {
    label: 'Descartado',
    cls: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700',
  },
};

function buildLeadWhatsappUrl(lead: CommercialLeadRow): string | null {
  const digits = (lead.phone || '').replace(/\D/g, '');
  if (digits.length < 10) return null;
  const full = digits.startsWith('55') ? digits : `55${digits}`;
  const firstName = lead.name.trim().split(' ')[0] || lead.name;
  const clinicPart = lead.clinicName ? ` da ${lead.clinicName}` : '';
  const msg = `Olá, ${firstName}${clinicPart}! Recebi seu contato pelo site do FisMovie sobre "${lead.subject}". Como posso te ajudar hoje?`;
  return `https://wa.me/${full}?text=${encodeURIComponent(msg)}`;
}

function BreakdownCard({
  title,
  subtitle,
  icon: Icon,
  items,
  barColor,
  emptyLabel,
}: {
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  items: BreakdownItem[];
  barColor: string;
  emptyLabel: string;
}) {
  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
        </div>
        <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
          <Icon className="w-4 h-4" />
        </div>
      </div>

      {items.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">{emptyLabel}</p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.label} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-200 truncate">
                  {item.label}
                </span>
                <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                  <strong>{item.count}</strong> · {item.percentage}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(4, item.percentage)}%` }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className={`h-full rounded-full ${barColor}`}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AcquisitionAnalyticsTab() {
  const { toast } = useToast();

  const [data, setData] = useState<AcquisitionPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Quick note / status edit modal
  const [editingLead, setEditingLead] = useState<CommercialLeadRow | null>(null);
  const [editStatus, setEditStatus] = useState<CommercialLeadRow['status']>('new');
  const [editNotes, setEditNotes] = useState('');
  const [savingLead, setSavingLead] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => window.clearTimeout(t);
  }, [search]);

  const fetchAcquisition = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: String(page),
        limit: String(perPage),
        status: statusFilter,
      });
      if (debouncedSearch.trim()) {
        params.set('search', debouncedSearch.trim());
      }
      const res = await api.get(`/admin/acquisition?${params.toString()}`);
      setData(res.data || res);
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao carregar levantamento de leads e aquisição.');
    } finally {
      setLoading(false);
    }
  }, [page, perPage, statusFilter, debouncedSearch, toast]);

  useEffect(() => {
    fetchAcquisition();
  }, [fetchAcquisition]);

  const openLeadModal = (lead: CommercialLeadRow) => {
    setEditingLead(lead);
    setEditStatus(lead.status);
    setEditNotes(lead.notes || '');
  };

  const handleSaveLead = async () => {
    if (!editingLead) return;
    try {
      setSavingLead(true);
      await api.patch(`/admin/leads/${editingLead.id}`, {
        status: editStatus,
        notes: editNotes.trim() || null,
      });
      toast.success('Lead atualizado com sucesso!');
      setEditingLead(null);
      fetchAcquisition();
    } catch (err: any) {
      toast.error(err?.message || 'Não foi possível atualizar o lead.');
    } finally {
      setSavingLead(false);
    }
  };

  const summary = data?.summary;
  const breakdowns = data?.breakdowns;
  const leads = data?.leads || [];
  const meta = data?.meta || {
    total: 0,
    perPage,
    currentPage: page,
    lastPage: 1,
    firstPage: 1,
    hasMorePages: false,
  };

  return (
    <div className="space-y-6">
      {/* 4 Funnel KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Contatos do site
            </span>
            <MessageCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {summary?.leads.total ?? 0}
            </span>
            {(summary?.leads.new ?? 0) > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-[11px] font-semibold">
                {summary?.leads.new} novo(s)
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Capturados pelo botão WhatsApp / formulários
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Clínicas em teste grátis
            </span>
            <Clock className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {summary?.activeTrialClinics ?? 0}
            </span>
            {(summary?.expiredTrialClinics ?? 0) > 0 && (
              <span className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold">
                +{summary?.expiredTrialClinics} vencido(s)
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Período ativo de 7 dias no Plano Prata
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Conversão Trial → Ativa
            </span>
            <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
              {summary?.trialConversionRate ?? 0}%
            </span>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              ({summary?.payingActiveClinics ?? 0} ativa(s))
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Percentual de clínicas pagantes ativas
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Canal campeão
            </span>
            <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 truncate">
            {summary?.topChannel ? summary.topChannel.label : 'Aguardando cadastros'}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {summary?.topChannel
              ? `${summary.topChannel.count} clínica(s) · ${summary.topChannel.percentage}% das origens`
              : 'Aparece assim que clínicas responderem o Passo 3'}
          </p>
        </div>
      </div>

      {/* 3 Analytical Breakdown Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <BreakdownCard
          title="Como conheceram o FisMovie"
          subtitle="Respostas do Passo 3 do cadastro"
          icon={Globe}
          items={breakdowns?.referralSources || []}
          barColor="bg-blue-600 dark:bg-blue-500"
          emptyLabel="Ainda sem dados de canal de aquisição."
        />
        <BreakdownCard
          title="Porte das clínicas"
          subtitle="Tamanho da equipe informado no cadastro"
          icon={Users}
          items={breakdowns?.teamSizes || []}
          barColor="bg-cyan-600 dark:bg-cyan-400"
          emptyLabel="Ainda sem dados de porte de equipe."
        />
        <BreakdownCard
          title="O que mais querem resolver"
          subtitle="Principal objetivo escolhido no onboarding"
          icon={Target}
          items={breakdowns?.primaryGoals || []}
          barColor="bg-emerald-600 dark:bg-emerald-400"
          emptyLabel="Ainda sem objetivos registrados."
        />
      </div>

      {/* Site Contacts / Mini-CRM */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs overflow-clip">
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
              <span>Contatos e Leads do Site</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Pessoas que preencheram o contato/WhatsApp no site comercial.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:flex-none sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar nome, WhatsApp..."
                className="w-full h-9 bg-slate-50/80 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 rounded-lg pl-8 pr-3 text-[13px] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:outline-none transition-all"
              />
            </div>

            <div className="w-40">
              <CustomSelect
                size="md"
                value={statusFilter}
                onChange={(val) => {
                  setStatusFilter(val);
                  setPage(1);
                }}
                options={LEAD_STATUS_FILTER_OPTIONS}
              />
            </div>

            <button
              type="button"
              onClick={fetchAcquisition}
              disabled={loading}
              title="Atualizar levantamento"
              aria-label="Atualizar levantamento"
              className="h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {loading && !data ? (
          <div className="p-10 text-center">
            <Loader2 className="w-7 h-7 animate-spin text-blue-600 mx-auto mb-2" />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Carregando levantamento comercial...
            </p>
          </div>
        ) : leads.length === 0 ? (
          <div className="p-10 text-center space-y-1.5">
            <MessageCircle className="w-9 h-9 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Nenhum contato do site encontrado
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Assim que alguém preencher o botão de WhatsApp no site comercial, o lead aparecerá aqui automaticamente com alerta de notificação.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                    <th className="py-3 px-5">Contato / Clínica</th>
                    <th className="py-3 px-4">WhatsApp</th>
                    <th className="py-3 px-4">Assunto & Origem</th>
                    <th className="py-3 px-4">Data</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {leads.map((lead) => {
                    const badge = STATUS_BADGE_MAP[lead.status] || STATUS_BADGE_MAP.new;
                    const waUrl = buildLeadWhatsappUrl(lead);
                    return (
                      <tr
                        key={lead.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="py-3.5 px-5">
                          <p className="font-semibold text-slate-900 dark:text-slate-100">
                            {lead.name}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {lead.clinicName || 'Clínica não informada'}
                          </p>
                          {lead.notes && (
                            <p className="text-[11px] text-blue-600 dark:text-cyan-400 mt-0.5 truncate max-w-[240px]">
                              Obs.: {lead.notes}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-200">
                          {lead.phone}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-slate-800 dark:text-slate-200">
                            {lead.subject}
                          </p>
                          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            {lead.sourcePage}
                            {lead.utmSource ? ` · utm:${lead.utmSource}` : ''}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {new Date(lead.createdAt).toLocaleDateString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {waUrl && (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Responder no WhatsApp"
                                className="h-8 px-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>Responder</span>
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => openLeadModal(lead)}
                              title="Atualizar status e anotações"
                              aria-label="Atualizar status e anotações"
                              className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <StickyNote className="w-3.5 h-3.5" />
                              <span>Gerenciar</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {leads.map((lead) => {
                const badge = STATUS_BADGE_MAP[lead.status] || STATUS_BADGE_MAP.new;
                const waUrl = buildLeadWhatsappUrl(lead);
                return (
                  <div key={lead.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {lead.name}
                        </p>
                        <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                          {lead.phone}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <p className="text-xs text-slate-700 dark:text-slate-300">
                      <strong>{lead.subject}</strong>
                      {lead.clinicName ? ` · ${lead.clinicName}` : ''}
                    </p>

                    <div className="flex items-center gap-2 pt-1">
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 h-9 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Responder</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => openLeadModal(lead)}
                        className="flex-1 h-9 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <StickyNote className="w-3.5 h-3.5" />
                        <span>Status / Notas</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-slate-200 dark:border-slate-800 px-4 py-3">
              <PaginationBar
                total={meta.total}
                perPage={meta.perPage}
                currentPage={meta.currentPage}
                lastPage={meta.lastPage}
                singularLabel="lead"
                pluralLabel="leads"
                onPageChange={setPage}
                onPerPageChange={(next) => {
                  setPerPage(next);
                  setPage(1);
                }}
              />
            </div>
          </>
        )}
      </div>

      {/* Lead Status & Notes Modal */}
      <AnimatePresence>
        {editingLead && (
          <div
            onClick={() => setEditingLead(null)}
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-clip"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-clip flex flex-col"
            >
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {editingLead.name}
                  </h3>
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    {editingLead.phone} · {editingLead.subject}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingLead(null)}
                  aria-label="Fechar modal"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Etapa do atendimento
                  </label>
                  <CustomSelect
                    size="md"
                    value={editStatus}
                    onChange={(val) => setEditStatus(val as CommercialLeadRow['status'])}
                    options={LEAD_STATUS_EDIT_OPTIONS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Anotações comerciais
                  </label>
                  <textarea
                    rows={3}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Ex.: Conversamos no WhatsApp, agendou demonstração quinta às 14h..."
                    className="w-full bg-slate-50/80 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-2 text-[13px] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:outline-none resize-none"
                  />
                </div>
              </div>

              <div className="px-5 py-3.5 bg-slate-50/70 dark:bg-slate-950/50 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingLead(null)}
                  className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-[13px] font-medium cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveLead}
                  disabled={savingLead}
                  className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {savingLead ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Salvar</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
