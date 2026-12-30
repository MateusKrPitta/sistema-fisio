'use client';

import React, { useEffect, useState } from 'react';
import { BellRing, BellOff, Loader2, Smartphone, Send, CheckCircle2 } from 'lucide-react';
import { useToast } from '@/components/toast-context';
import {
  getCurrentPushSubscription,
  isIosBrowserNotInstalled,
  isPushSupported,
  sendTestWebPush,
  subscribeToWebPush,
  unsubscribeFromWebPush,
} from '@/lib/web-push';

interface PushToggleButtonProps {
  variant?: 'compact' | 'banner';
}

export function PushToggleButton({ variant = 'compact' }: PushToggleButtonProps) {
  const { toast } = useToast();
  const [supported, setSupported] = useState(false);
  const [iosNeedsInstall, setIosNeedsInstall] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      const iosTip = isIosBrowserNotInstalled();
      const canPush = isPushSupported();
      if (!mounted) return;

      setIosNeedsInstall(iosTip);
      setSupported(canPush);

      if (canPush) {
        setPermission(Notification.permission);
        const sub = await getCurrentPushSubscription();
        if (mounted) setSubscribed(Boolean(sub));
      }
      if (mounted) setChecked(true);
    };
    init();
    return () => {
      mounted = false;
    };
  }, []);

  const handleToggle = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (subscribed) {
        await unsubscribeFromWebPush();
        setSubscribed(false);
        toast.info('Alertas push desativados neste dispositivo.');
      } else {
        const res = await subscribeToWebPush();
        if (res.ok) {
          setSubscribed(true);
          setPermission('granted');
          toast.success('Notificações na tela de bloqueio ativadas!');
          // Dispara um aviso imediato para confirmar entrega na barra/tela de bloqueio do celular
          sendTestWebPush().catch(() => {});
        } else {
          setPermission(typeof Notification !== 'undefined' ? Notification.permission : 'default');
          toast.error(res.error || 'Não foi possível ativar as notificações.');
        }
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.error || err?.message || 'Erro ao configurar notificações push.');
    } finally {
      setBusy(false);
    }
  };

  const handleTest = async () => {
    if (testing) return;
    setTesting(true);
    try {
      await sendTestWebPush();
      toast.success('Notificação de teste enviada!');
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Não foi possível enviar o teste.');
    } finally {
      setTesting(false);
    }
  };

  if (!checked) return null;

  if (iosNeedsInstall) {
    if (variant === 'compact') {
      return (
        <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 bg-blue-50/60 dark:bg-blue-950/30 flex items-center gap-2 text-[11px] text-blue-800 dark:text-cyan-300">
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span>No iPhone, adicione à Tela de Início para receber alertas no celular.</span>
        </div>
      );
    }
    return (
      <div className="bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/70 rounded-2xl p-4 flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
          <Smartphone className="w-4 h-4" />
        </div>
        <div className="text-xs text-slate-700 dark:text-slate-200 space-y-0.5">
          <p className="font-semibold text-slate-900 dark:text-slate-100">
            Receber notificações no iPhone / iPad
          </p>
          <p className="text-slate-600 dark:text-slate-300">
            Toque em <strong>Compartilhar</strong> no Safari e selecione{' '}
            <strong>Adicionar à Tela de Início</strong>. Depois, abra o FisMovie pelo ícone instalado para ativar os alertas.
          </p>
        </div>
      </div>
    );
  }

  if (!supported) return null;

  if (variant === 'compact') {
    return (
      <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {subscribed ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : (
            <Smartphone className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400 shrink-0" />
          )}
          <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate">
            {subscribed
              ? 'Alertas na tela de bloqueio ativos'
              : permission === 'denied'
              ? 'Push bloqueado no navegador'
              : 'Alertas na tela de bloqueio'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {subscribed && (
            <button
              type="button"
              disabled={testing}
              onClick={handleTest}
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-cyan-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              title="Enviar notificação de teste para a tela de bloqueio"
            >
              {testing ? '...' : 'Testar'}
            </button>
          )}
          <button
            type="button"
            disabled={busy || permission === 'denied'}
            onClick={handleToggle}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer shrink-0 disabled:opacity-45 disabled:cursor-not-allowed ${
              subscribed
                ? 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                : 'bg-blue-600 hover:bg-blue-700 text-white shadow-2xs'
            }`}
          >
            {busy ? '...' : subscribed ? 'Desativar' : 'Ativar'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-start sm:items-center gap-3 min-w-0">
        <div
          className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
            subscribed
              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/80'
              : 'bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-cyan-400 border-blue-200 dark:border-blue-800/80'
          }`}
        >
          {subscribed ? <BellRing className="w-5 h-5" /> : <Smartphone className="w-5 h-5" />}
        </div>
        <div className="min-w-0">
          <h3 className="text-[13px] sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
            {subscribed
              ? 'Notificações na tela de bloqueio ativadas'
              : 'Ativar notificações na tela de bloqueio do celular'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {subscribed
              ? 'Você receberá avisos de consultas próximas (30 min antes), resumo matinal, assinaturas e pagamentos mesmo com o celular bloqueado.'
              : permission === 'denied'
              ? 'A permissão está bloqueada nas configurações deste navegador.'
              : 'Receba avisos na tela de bloqueio 30 min antes dos atendimentos, resumo do dia, assinaturas e pagamentos.'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {subscribed && (
          <button
            type="button"
            disabled={testing}
            onClick={handleTest}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-[13px] font-medium transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            {testing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            <span>Testar</span>
          </button>
        )}

        <button
          type="button"
          disabled={busy || permission === 'denied'}
          onClick={handleToggle}
          className={`inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-[13px] font-medium transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
            subscribed
              ? 'bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/60'
              : 'bg-blue-600 hover:bg-blue-700 text-white shadow-2xs'
          }`}
        >
          {busy ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : subscribed ? (
            <BellOff className="w-4 h-4" />
          ) : (
            <BellRing className="w-4 h-4" />
          )}
          <span>{subscribed ? 'Desativar' : 'Ativar alertas'}</span>
        </button>
      </div>
    </div>
  );
}
