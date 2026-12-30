'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Header } from '@/components/header';
import { BackButton } from '@/components/back-button';
import { PaginationBar } from '@/components/pagination-bar';
import {
  NotificationItem,
  formatRelativeTime,
  getNotificationVisual,
} from '@/components/notification-bell';
import { PushToggleButton } from '@/components/push-toggle-button';
import { api } from '@/lib/api';
import { useAuth } from '@/context/auth-context';
import { useToast } from '@/components/toast-context';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Bell,
  CheckCheck,
  Loader2,
  Trash2,
  ExternalLink,
  Check,
} from 'lucide-react';

type CategoryFilter = 'all' | 'clinical' | 'schedule' | 'financial' | 'birthday' | 'system';

export default function NotificationsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();

  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);

  const [onlyUnread, setOnlyUnread] = useState(false);
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [meta, setMeta] = useState({
    total: 0,
    perPage: 10,
    currentPage: 1,
    lastPage: 1,
  });

  // Categories adapted strictly to the user's RBAC role
  const categoryTabs = useMemo(() => {
    const role = user?.role;
    const allTabs: Array<{ id: CategoryFilter; label: string; show: boolean }> = [
      { id: 'all', label: 'Todas', show: true },
      {
        id: 'clinical',
        label: 'Clínico',
        show: role === 'clinic_admin' || role === 'physiotherapist',
      },
      {
        id: 'schedule',
        label: 'Agenda',
        show: role === 'clinic_admin' || role === 'physiotherapist' || role === 'secretary',
      },
      {
        id: 'financial',
        label: 'Financeiro',
        show: role === 'clinic_admin' || role === 'superadmin',
      },
      {
        id: 'birthday',
        label: 'Aniversariantes',
        show: role !== 'superadmin',
      },
      {
        id: 'system',
        label: 'Novidades',
        show: true,
      },
    ];
    return allTabs.filter((t) => t.show);
  }, [user?.role]);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(perPage),
        onlyUnread: onlyUnread ? 'true' : 'false',
        category,
      });
      const res: any = await api.get(`/notifications?${params.toString()}`);
      setItems(Array.isArray(res?.data) ? res.data : []);
      setUnreadCount(Number(res?.unreadCount || 0));

      if (res?.meta) {
        const rawTotal = Number(res.meta.total ?? 0);
        const rawPerPage = Number(res.meta.perPage ?? perPage);
        const rawLastPage = Math.max(1, Number(res.meta.lastPage ?? 1));
        const rawCurrentPage = Math.min(rawLastPage, Math.max(1, Number(res.meta.currentPage ?? page)));
        setMeta({
          total: rawTotal,
          perPage: rawPerPage,
          currentPage: rawCurrentPage,
          lastPage: rawLastPage,
        });
        if (rawCurrentPage !== page) {
          setPage(rawCurrentPage);
        }
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Erro ao carregar notificações.');
    } finally {
      setLoading(false);
    }
  }, [page, perPage, onlyUnread, category, toast]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkAsRead = async (item: NotificationItem, navigate = false) => {
    if (!item.readAt) {
      try {
        await api.patch(`/notifications/${item.id}/read`);
        const nowIso = new Date().toISOString();
        setUnreadCount((prev) => Math.max(0, prev - 1));
        if (onlyUnread) {
          setItems((prev) => prev.filter((n) => n.id !== item.id));
        } else {
          setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, readAt: nowIso } : n)));
        }
        window.dispatchEvent(new CustomEvent('notifications-updated'));
      } catch {
        toast.error('Não foi possível marcar a notificação como lida.');
      }
    }

    if (navigate && item.link) {
      if (item.link.startsWith('release:')) {
        const version = item.link.replace('release:', '').trim();
        if (version) {
          window.dispatchEvent(new CustomEvent('open-whats-new', { detail: { version } }));
        }
        return;
      }
      router.push(item.link);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0 || markingAll) return;
    setMarkingAll(true);
    try {
      await api.patch('/notifications/read-all');
      toast.success('Todas as notificações foram marcadas como lidas.');
      window.dispatchEvent(new CustomEvent('notifications-updated'));
      fetchNotifications();
    } catch {
      toast.error('Não foi possível atualizar as notificações.');
    } finally {
      setMarkingAll(false);
    }
  };

  const handleDelete = async (item: NotificationItem) => {
    try {
      await api.delete(`/notifications/${item.id}`);
      toast.success('Notificação removida.');
      window.dispatchEvent(new CustomEvent('notifications-updated'));
      fetchNotifications();
    } catch {
      toast.error('Erro ao excluir notificação.');
    }
  };

  const getCategoryLabel = (cat: NotificationItem['category']) => {
    switch (cat) {
      case 'clinical':
        return 'Clínico';
      case 'schedule':
        return 'Agenda';
      case 'financial':
        return 'Financeiro';
      case 'birthday':
        return 'Aniversariantes';
      default:
        return 'Sistema';
    }
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-slate-50 dark:bg-slate-950 overflow-y-auto">
      <Header
        title="Central de Notificações"
        subtitle="Acompanhe alertas clínicos, de agenda, assinaturas e pendências do seu perfil"
      />

      <main className="flex-1 p-4 sm:p-6 md:p-8 pb-20 space-y-5 w-full">
        {/* Top Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BackButton href="/" label="Voltar ao painel" />
            {unreadCount > 0 && (
              <span className="px-2.5 py-1 rounded-full text-xs font-mono font-semibold tabular-nums bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-cyan-300 border border-blue-200 dark:border-blue-800">
                {unreadCount} não {unreadCount === 1 ? 'lida' : 'lidas'}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={unreadCount === 0 || markingAll}
            onClick={handleMarkAllRead}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-[13px] font-medium transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed self-start sm:self-auto"
          >
            {markingAll ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCheck className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
            )}
            <span>Marcar todas como lidas</span>
          </button>
        </div>

        {/* Web Push Banner (Mobile / Desktop) */}
        <PushToggleButton variant="banner" />

        {/* Filter Bar */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {categoryTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setCategory(tab.id);
                  setPage(1);
                }}
                className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  category === tab.id
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200/80 dark:border-slate-700 self-start md:self-auto">
            <button
              type="button"
              onClick={() => {
                setOnlyUnread(false);
                setPage(1);
              }}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                !onlyUnread
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Todas
            </button>
            <button
              type="button"
              onClick={() => {
                setOnlyUnread(true);
                setPage(1);
              }}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                onlyUnread
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Não lidas
            </button>
          </div>
        </div>

        {/* Notifications List Card */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
              <Loader2 className="w-7 h-7 animate-spin text-blue-600 dark:text-cyan-400" />
              <span className="text-xs font-medium">Carregando notificações...</span>
            </div>
          ) : items.length === 0 ? (
            <div className="py-20 px-6 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                <Bell className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {onlyUnread ? 'Nenhuma notificação não lida' : 'Nenhuma notificação encontrada'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                {onlyUnread
                  ? 'Todas as notificações deste filtro já foram lidas.'
                  : 'Quando ocorrerem novos eventos relevantes ao seu perfil, eles serão listados aqui.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((item, idx) => {
                const { Icon, badgeClasses } = getNotificationVisual(item.category, item.severity);
                const isUnread = !item.readAt;

                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18, delay: Math.min(idx * 0.025, 0.2) }}
                    className={`px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                      isUnread
                        ? 'bg-blue-50/40 dark:bg-blue-950/20 hover:bg-blue-50/70 dark:hover:bg-slate-800/60'
                        : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div
                      onClick={() => handleMarkAsRead(item, true)}
                      className="flex items-start gap-3.5 min-w-0 flex-1 cursor-pointer"
                    >
                      <div
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${badgeClasses}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4
                            className={`text-[13px] sm:text-sm ${
                              isUnread
                                ? 'font-semibold text-slate-900 dark:text-slate-100'
                                : 'font-medium text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {item.title}
                          </h4>
                          {isUnread && (
                            <span className="w-2 h-2 rounded-full bg-blue-600 dark:bg-cyan-400 shrink-0" />
                          )}
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                            {getCategoryLabel(item.category)}
                          </span>
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {item.message}
                        </p>

                        <span className="block text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          {formatRelativeTime(item.createdAt)} •{' '}
                          {new Date(item.createdAt).toLocaleString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-1.5 shrink-0 pl-13 sm:pl-0">
                      {item.link && (
                        <button
                          type="button"
                          onClick={() => handleMarkAsRead(item, true)}
                          className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium transition-colors cursor-pointer"
                        >
                          <span>Abrir</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      )}

                      {isUnread && (
                        <button
                          type="button"
                          onClick={() => handleMarkAsRead(item, false)}
                          title="Marcar como lida"
                          aria-label="Marcar como lida"
                          className="p-2 rounded-lg text-slate-500 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        title="Excluir notificação"
                        aria-label="Excluir notificação"
                        className="p-2 rounded-lg text-slate-400 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* Pagination Footer */}
          {!loading && (
            <PaginationBar
              total={meta.total}
              perPage={meta.perPage}
              currentPage={meta.currentPage}
              lastPage={meta.lastPage}
              singularLabel="notificação"
              pluralLabel="notificações"
              onPageChange={setPage}
              onPerPageChange={(nextLimit) => {
                setPerPage(nextLimit);
                setPage(1);
              }}
            />
          )}
        </div>
      </main>
    </div>
  );
}
