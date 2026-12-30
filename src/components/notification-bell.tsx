'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  Bell,
  CheckCheck,
  Calendar,
  DollarSign,
  Stethoscope,
  Gift,
  Info,
  Trash2,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useAuth } from '@/context/auth-context';
import { WhatsNewModal, type SystemReleasePayload } from './whats-new-modal';
import { PushToggleButton } from './push-toggle-button';

export interface NotificationItem {
  id: number;
  category: 'clinical' | 'schedule' | 'financial' | 'birthday' | 'system';
  severity: 'info' | 'success' | 'warning' | 'danger';
  title: string;
  message: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
}

export function formatRelativeTime(isoDate?: string | null): string {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Agora';
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `há ${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Ontem';
  if (diffDays < 7) return `há ${diffDays}d`;
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

export function getNotificationVisual(
  category: NotificationItem['category'],
  severity: NotificationItem['severity']
) {
  const Icon =
    category === 'clinical'
      ? Stethoscope
      : category === 'schedule'
      ? Calendar
      : category === 'financial'
      ? DollarSign
      : category === 'birthday'
      ? Gift
      : Info;

  const badgeClasses =
    severity === 'danger'
      ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/80'
      : severity === 'warning'
      ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800/80'
      : severity === 'success'
      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/80'
      : category === 'birthday'
      ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800/80'
      : 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-cyan-400 border-blue-200 dark:border-blue-800/80';

  return { Icon, badgeClasses };
}

interface NotificationBellProps {
  onBirthdayCountChange?: (count: number) => void;
}

export function NotificationBell({ onBirthdayCountChange }: NotificationBellProps) {
  const { user } = useAuth();
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'unread'>('all');
  const [activeRelease, setActiveRelease] = useState<SystemReleasePayload | null>(null);
  const [acknowledgingRelease, setAcknowledgingRelease] = useState(false);
  const autoShownVersionsRef = useRef<Set<string>>(new Set());

  const fetchUnreadCount = useCallback(async () => {
    if (!user) return;
    try {
      const res: any = await api.get('/notifications/unread-count');
      setUnreadCount(Number(res?.unreadCount || 0));
      if (onBirthdayCountChange && typeof res?.todayBirthdayCount === 'number') {
        onBirthdayCountChange(res.todayBirthdayCount);
      }
      const pending: SystemReleasePayload | null = res?.pendingRelease || null;
      if (
        pending &&
        pending.version &&
        pending.showModal &&
        !autoShownVersionsRef.current.has(pending.version)
      ) {
        autoShownVersionsRef.current.add(pending.version);
        setActiveRelease(pending);
      }
    } catch {
      // Fail silently on background badge poll
    }
  }, [user, onBirthdayCountChange]);

  const openReleaseByVersion = useCallback(async (version: string) => {
    try {
      const release: SystemReleasePayload = await api.get(
        `/notifications/releases/${encodeURIComponent(version)}`
      );
      if (release?.version) {
        setActiveRelease(release);
      }
    } catch {
      // Release expired or unavailable for role
    }
  }, []);

  const handleDismissRelease = async (navigateTo?: string) => {
    const version = activeRelease?.version;
    setActiveRelease(null);
    if (version) {
      autoShownVersionsRef.current.add(version);
      setAcknowledgingRelease(true);
      try {
        await api.post(`/notifications/releases/${encodeURIComponent(version)}/seen`, {});
        window.dispatchEvent(new CustomEvent('notifications-updated'));
      } catch {
        // ignore
      } finally {
        setAcknowledgingRelease(false);
      }
    }
    if (navigateTo) {
      router.push(navigateTo);
    }
  };

  const fetchNotifications = useCallback(
    async (mode: 'all' | 'unread' = filterMode) => {
      if (!user) return;
      setLoadingList(true);
      try {
        const params = new URLSearchParams({
          page: '1',
          limit: '12',
          onlyUnread: mode === 'unread' ? 'true' : 'false',
        });
        const res: any = await api.get(`/notifications?${params.toString()}`);
        setItems(Array.isArray(res?.data) ? res.data : []);
        if (typeof res?.unreadCount === 'number') {
          setUnreadCount(res.unreadCount);
        }
      } catch {
        setItems([]);
      } finally {
        setLoadingList(false);
      }
    },
    [user, filterMode]
  );

  // Ultra-lightweight badge poll on mount, window focus, and every 60s
  useEffect(() => {
    if (!user) return;
    fetchUnreadCount();

    const interval = setInterval(fetchUnreadCount, 60000);
    const handleFocus = () => fetchUnreadCount();
    const handleRefreshEvent = () => {
      fetchUnreadCount();
      if (isOpen) fetchNotifications(filterMode);
    };
    const handleOpenWhatsNew = (e: Event) => {
      const version = (e as CustomEvent)?.detail?.version;
      if (version) {
        openReleaseByVersion(String(version));
      }
    };

    window.addEventListener('focus', handleFocus);
    window.addEventListener('notifications-updated', handleRefreshEvent);
    window.addEventListener('open-whats-new', handleOpenWhatsNew);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('notifications-updated', handleRefreshEvent);
      window.removeEventListener('open-whats-new', handleOpenWhatsNew);
    };
  }, [user, fetchUnreadCount, fetchNotifications, isOpen, filterMode, openReleaseByVersion]);

  // Fetch notification list on-demand when dropdown opens or filter toggles
  useEffect(() => {
    if (isOpen) {
      fetchNotifications(filterMode);
    }
  }, [isOpen, filterMode, fetchNotifications]);

  // Close on outside click or Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen]);

  const handleOpenNotification = async (item: NotificationItem) => {
    if (!item.readAt) {
      const nowIso = new Date().toISOString();
      setItems((prev) =>
        filterMode === 'unread'
          ? prev.filter((n) => n.id !== item.id)
          : prev.map((n) => (n.id === item.id ? { ...n, readAt: nowIso } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      api.patch(`/notifications/${item.id}/read`).catch(() => {});
    }

    setIsOpen(false);
    if (item.link?.startsWith('release:')) {
      const version = item.link.replace('release:', '').trim();
      if (version) {
        openReleaseByVersion(version);
      }
      return;
    }
    if (item.link) {
      router.push(item.link);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0 || markingAll) return;
    setMarkingAll(true);
    try {
      await api.patch('/notifications/read-all');
      const nowIso = new Date().toISOString();
      setUnreadCount(0);
      setItems((prev) =>
        filterMode === 'unread' ? [] : prev.map((n) => ({ ...n, readAt: n.readAt || nowIso }))
      );
      window.dispatchEvent(new CustomEvent('notifications-updated'));
    } catch {
      // ignore
    } finally {
      setMarkingAll(false);
    }
  };

  const handleDelete = async (e: React.MouseEvent, item: NotificationItem) => {
    e.stopPropagation();
    setItems((prev) => prev.filter((n) => n.id !== item.id));
    if (!item.readAt) {
      setUnreadCount((prev) => Math.max(0, prev - 1));
    }
    api.delete(`/notifications/${item.id}`).catch(() => {});
  };

  if (!user) return null;

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        title={unreadCount > 0 ? `${unreadCount} notificação(ões) não lida(s)` : 'Notificações'}
        aria-label="Abrir central de notificações"
        aria-expanded={isOpen}
        className="w-10 h-10 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-cyan-400 hover:bg-blue-50 dark:hover:bg-slate-800 active:scale-95 rounded-xl transition-all relative flex items-center justify-center cursor-pointer"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-mono font-bold tabular-nums flex items-center justify-center ring-2 ring-white dark:ring-slate-900 shadow-2xs">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="fixed inset-x-3 top-[60px] sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-[390px] max-h-[78dvh] bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xl overflow-clip z-50 flex flex-col"
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Notificações
                </h3>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold tabular-nums bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-cyan-300 border border-blue-200 dark:border-blue-800">
                    {unreadCount} {unreadCount === 1 ? 'nova' : 'novas'}
                  </span>
                )}
              </div>

              {unreadCount > 0 && (
                <button
                  type="button"
                  disabled={markingAll}
                  onClick={handleMarkAllRead}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-cyan-400 hover:text-blue-700 dark:hover:text-cyan-300 px-2 py-1 rounded-lg hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {markingAll ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCheck className="w-3.5 h-3.5" />
                  )}
                  <span>Ler todas</span>
                </button>
              )}
            </div>

            {/* Filter Pills */}
            <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-950/50 flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  filterMode === 'all'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                Todas
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('unread')}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  filterMode === 'unread'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                Não lidas
              </button>
            </div>

            {/* Body */}
            <div className="max-h-[380px] overflow-y-auto overscroll-contain divide-y divide-slate-100 dark:divide-slate-800/80">
              {loadingList ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500 dark:text-slate-400">
                  <Loader2 className="w-5 h-5 animate-spin text-blue-600 dark:text-cyan-400" />
                  <span className="text-xs">Carregando notificações...</span>
                </div>
              ) : items.length === 0 ? (
                <div className="py-12 px-6 text-center space-y-1.5">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-400 flex items-center justify-center mx-auto">
                    <Bell className="w-5 h-5" />
                  </div>
                  <p className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">
                    {filterMode === 'unread' ? 'Tudo em dia!' : 'Nenhuma notificação ainda'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {filterMode === 'unread'
                      ? 'Você não possui alertas não lidos no momento.'
                      : 'Novos avisos clínicos, de agenda e financeiros aparecerão aqui.'}
                  </p>
                </div>
              ) : (
                items.map((item) => {
                  const { Icon, badgeClasses } = getNotificationVisual(item.category, item.severity);
                  const isUnread = !item.readAt;
                  return (
                    <div
                      key={item.id}
                      onClick={() => handleOpenNotification(item)}
                      className={`group px-4 py-3 flex items-start gap-3 transition-colors cursor-pointer ${
                        isUnread
                          ? 'bg-blue-50/40 dark:bg-blue-950/20 hover:bg-blue-50/80 dark:hover:bg-slate-800/70'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${badgeClasses}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-start justify-between gap-2">
                          <p
                            className={`text-xs leading-snug ${
                              isUnread
                                ? 'font-semibold text-slate-900 dark:text-slate-100'
                                : 'font-medium text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {item.title}
                          </p>
                          <div className="flex items-center gap-1 shrink-0">
                            {isUnread && (
                              <span
                                className="w-2 h-2 rounded-full bg-blue-600 dark:bg-cyan-400"
                                title="Não lida"
                              />
                            )}
                            <button
                              type="button"
                              onClick={(e) => handleDelete(e, item)}
                              title="Remover notificação"
                              aria-label="Remover notificação"
                              className="opacity-75 sm:opacity-0 sm:group-hover:opacity-100 p-1.5 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-all cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                          {item.message}
                        </p>
                        <span className="block text-[10px] font-mono text-slate-500 dark:text-slate-400 pt-0.5">
                          {formatRelativeTime(item.createdAt)}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Web Push Device Toggle */}
            <PushToggleButton variant="compact" />

            {/* Footer */}
            <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 shrink-0">
              <Link
                href="/notifications"
                onClick={() => setIsOpen(false)}
                className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold text-blue-600 dark:text-cyan-400 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors"
              >
                <span>Ver todas as notificações</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <WhatsNewModal
        release={activeRelease}
        submitting={acknowledgingRelease}
        onDismiss={() => handleDismissRelease()}
        onNavigate={(link) => handleDismissRelease(link)}
      />
    </div>
  );
}
