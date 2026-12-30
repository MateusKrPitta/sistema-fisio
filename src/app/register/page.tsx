'use client';

import React, { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Building2,
  CalendarCheck2,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  User as UserIcon,
  Users,
  Wallet,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/auth-context';
import { useToast } from '@/components/toast-context';
import { BackButton } from '@/components/back-button';
import { APP_VERSION } from '@/lib/version';

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface OnboardingStepMeta {
  step: number;
  eyebrow: string;
  title: string;
  subtitle: string;
  image: string;
  imageAlt: string;
  panelTitle: string;
  panelQuote: string;
}

const STEPS: OnboardingStepMeta[] = [
  {
    step: 1,
    eyebrow: 'Passo 1 de 4 · Sobre você',
    title: 'Prazer! Como podemos te chamar?',
    subtitle: 'Vamos começar com seus dados profissionais para personalizar sua conta e seus laudos.',
    image: '/images/onboarding/hero-clinic.jpg',
    imageAlt: 'Fisioterapeuta orientando paciente em clínica iluminada',
    panelTitle: 'Sua clínica pronta em 2 minutos.',
    panelQuote:
      'Sem burocracia e sem precisar cadastrar cartão. Você entra agora com 7 dias grátis no Plano Prata.',
  },
  {
    step: 2,
    eyebrow: 'Passo 2 de 4 · Sua clínica',
    title: 'Onde você atende seus pacientes?',
    subtitle: 'Essas informações deixam seus laudos em PDF e as confirmações pelo WhatsApp com a cara da sua clínica.',
    image: '/images/onboarding/clinical-evaluation.jpg',
    imageAlt: 'Mesa de avaliação fisioterapêutica com tablet e goniômetro',
    panelTitle: 'Cada detalhe com a sua identidade.',
    panelQuote:
      'O nome, o CREFITO e o endereço da clínica já saem organizados no cabeçalho dos documentos e nas mensagens.',
  },
  {
    step: 3,
    eyebrow: 'Passo 3 de 4 · Sua rotina',
    title: 'Conta um pouquinho sobre o seu dia a dia',
    subtitle: 'Toque nas opções que mais combinam com você. Isso nos ajuda a entender sua clínica desde o primeiro acesso.',
    image: '/images/onboarding/clinic-team-banner.jpg',
    imageAlt: 'Equipe de fisioterapeutas e recepcionista sorrindo em clínica',
    panelTitle: 'Feito para a rotina real de quem atende.',
    panelQuote:
      'Seja no atendimento individual ou com equipe completa, o FisMovie acompanha o ritmo da sua agenda.',
  },
  {
    step: 4,
    eyebrow: 'Passo 4 de 4 · Acesso seguro',
    title: 'Por último, crie seu acesso',
    subtitle: 'Escolha o e-mail e a senha que você vai usar para entrar no computador e no celular.',
    image: '/images/onboarding/banner-mobile-care.jpg',
    imageAlt: 'Fisioterapeuta sorrindo com celular na mão na clínica',
    panelTitle: 'Ambiente isolado e protegido pela LGPD.',
    panelQuote:
      'Seus prontuários, assinaturas digitais e fluxo financeiro ficam seguros e exclusivos da sua clínica.',
  },
];

const REFERRAL_OPTIONS = [
  'Instagram',
  'Google',
  'Indicação de colega',
  'WhatsApp',
  'YouTube',
  'Outro',
];

const TEAM_SIZE_OPTIONS = [
  { label: 'Atendo sozinho(a)', detail: 'Consultório ou domiciliar' },
  { label: '2 a 4 profissionais', detail: 'Clínica em crescimento' },
  { label: '5 ou mais pessoas', detail: 'Equipe multidisciplinar' },
];

const GOAL_OPTIONS = [
  { label: 'Agenda e WhatsApp', icon: CalendarCheck2 },
  { label: 'Escalas e laudos com IA', icon: Sparkles },
  { label: 'Financeiro e repasses', icon: Wallet },
  { label: 'Tudo em um só lugar', icon: Users },
];

function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits ? `(${digits}` : '';
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

function formatCnpj(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 14);
  if (d.length <= 2) return d;
  if (d.length <= 5) return `${d.slice(0, 2)}.${d.slice(2)}`;
  if (d.length <= 8) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5)}`;
  if (d.length <= 12) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8)}`;
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
}

function RegisterWizard() {
  const { login } = useAuth();
  const { toast } = useToast();

  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);

  // Step 1 — About you
  const [fullName, setFullName] = useState('');
  const [crefito, setCrefito] = useState('');
  const [phone, setPhone] = useState('');

  // Step 2 — Clinic details
  const [clinicName, setClinicName] = useState('');
  const [address, setAddress] = useState('');
  const [cnpj, setCnpj] = useState('');

  // Step 3 — Profile & discovery
  const [referralSource, setReferralSource] = useState('');
  const [teamSize, setTeamSize] = useState('');
  const [primaryGoal, setPrimaryGoal] = useState('');

  // Step 4 — Access credentials
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [entering, setEntering] = useState(false);

  const firstName = fullName.trim().split(' ')[0] || 'Fisioterapeuta';
  const phoneDigits = phone.replace(/\D/g, '');
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const stepValidation = useMemo(() => {
    const errors: Record<string, string> = {};
    if (fullName.trim().length < 3) errors.fullName = 'Informe seu nome completo (mín. 3 letras).';
    if (crefito.trim().length < 3) errors.crefito = 'Informe seu registro CREFITO.';
    if (phoneDigits.length < 10) errors.phone = 'Informe um WhatsApp com DDD.';
    if (clinicName.trim().length < 2) errors.clinicName = 'Informe o nome da sua clínica ou consultório.';
    if (!referralSource) errors.referralSource = 'Selecione como conheceu o FisMovie.';
    if (!teamSize) errors.teamSize = 'Selecione o tamanho do seu atendimento.';
    if (!emailValid) errors.email = 'Informe um e-mail válido.';
    if (password.length < 8) errors.password = 'Use pelo menos 8 caracteres na senha.';
    if (!passwordConfirmation || passwordConfirmation !== password) {
      errors.passwordConfirmation = 'As senhas precisam ser iguais.';
    }
    return errors;
  }, [
    fullName,
    crefito,
    phoneDigits,
    clinicName,
    referralSource,
    teamSize,
    emailValid,
    password,
    passwordConfirmation,
  ]);

  const isCurrentStepValid = useMemo(() => {
    if (step === 1) return !stepValidation.fullName && !stepValidation.crefito && !stepValidation.phone;
    if (step === 2) return !stepValidation.clinicName;
    if (step === 3) return !stepValidation.referralSource && !stepValidation.teamSize;
    return !stepValidation.email && !stepValidation.password && !stepValidation.passwordConfirmation;
  }, [step, stepValidation]);

  const markTouched = (field: string) => setTouched((prev) => ({ ...prev, [field]: true }));

  const goNext = () => {
    if (!isCurrentStepValid) {
      if (step === 1) setTouched((p) => ({ ...p, fullName: true, crefito: true, phone: true }));
      if (step === 2) setTouched((p) => ({ ...p, clinicName: true }));
      if (step === 3) setTouched((p) => ({ ...p, referralSource: true, teamSize: true }));
      return;
    }
    setError('');
    setDirection(1);
    setStep((prev) => Math.min(4, prev + 1));
  };

  const goBack = () => {
    setError('');
    setDirection(-1);
    setStep((prev) => Math.max(1, prev - 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 4) {
      goNext();
      return;
    }

    setTouched((prev) => ({
      ...prev,
      email: true,
      password: true,
      passwordConfirmation: true,
    }));
    if (!isCurrentStepValid) return;

    setError('');
    setLoading(true);

    try {
      const res = await api.post('/auth/signup', {
        fullName: fullName.trim(),
        clinicName: clinicName.trim(),
        crefito: crefito.trim(),
        phone: phone.trim(),
        cnpj: cnpj.trim() || undefined,
        address: address.trim() || undefined,
        referralSource: referralSource || undefined,
        teamSize: teamSize || undefined,
        primaryGoal: primaryGoal || undefined,
        email: email.trim().toLowerCase(),
        password,
        passwordConfirmation,
      });

      const payload = res.data || res;
      const tokenStr =
        typeof payload.token === 'string'
          ? payload.token
          : payload.token?.token || payload.token?.value || null;

      if (!tokenStr) {
        throw new Error('Não foi possível iniciar sua sessão após o cadastro.');
      }

      setEntering(true);
      login(tokenStr, payload.user);

      toast.success(
        `Tudo pronto, ${firstName}!`,
        'Seus 7 dias grátis no Plano Prata já estão liberados.'
      );

      window.location.href = '/';
    } catch (err: any) {
      const apiErrors = err?.response?.data?.errors;
      const firstFieldErr = Array.isArray(apiErrors) && apiErrors[0]?.message;
      const apiMessage =
        firstFieldErr ||
        err?.response?.data?.message ||
        err?.message ||
        'Não foi possível criar sua conta. Verifique os dados informados.';

      // Se o erro for de CREFITO duplicado, orienta o usuário facilmente
      if (typeof apiMessage === 'string' && apiMessage.toLowerCase().includes('crefito')) {
        setDirection(-1);
        setStep(1);
      }

      setError(apiMessage);
      toast.error('Ops, revise este detalhe', apiMessage);
      setLoading(false);
      setEntering(false);
    }
  };

  const activeMeta = STEPS[step - 1] ?? STEPS[0];
  const progressPct = (step / STEPS.length) * 100;

  const inputBase =
    'w-full h-10 bg-slate-50/80 dark:bg-slate-900/90 border rounded-lg pl-9 pr-3 py-1.5 text-[13px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all';

  if (entering) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
          className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-8 sm:p-10 space-y-6 text-center"
        >
          <div className="relative inline-flex items-center justify-center">
            <div className="absolute -inset-4 bg-gradient-to-r from-blue-600 to-cyan-500 rounded-full blur-xl opacity-40 animate-pulse" />
            <div className="relative w-18 h-18 rounded-2xl bg-gradient-to-tr from-blue-600 to-cyan-500 shadow-xl flex items-center justify-center">
              <Activity className="w-9 h-9 text-white animate-pulse" />
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Bem-vindo(a), {firstName}!
            </h2>
            <p className="text-sm text-blue-600 dark:text-cyan-400 font-semibold">
              Preparando a {clinicName.trim() || `Clínica ${firstName}`} com 7 dias grátis...
            </p>
          </div>

          <div className="flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin text-blue-600 dark:text-blue-400" />
            <span>Abrindo seu painel clínico...</span>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 grid grid-cols-1 lg:grid-cols-12">
      {/* LEFT EDITORIAL VISUAL PANEL (Desktop) */}
      <aside className="hidden lg:flex lg:col-span-5 relative overflow-clip bg-slate-950 text-white flex-col justify-between p-10 xl:p-12">
        {/* Crossfading Editorial Clinic Photograph */}
        <AnimatePresence mode="wait">
          <motion.img
            key={activeMeta.image}
            src={activeMeta.image}
            alt={activeMeta.imageAlt}
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 0.72, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        </AnimatePresence>

        {/* Rich Scrim for Guaranteed Contrast */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-slate-950/55"
        />

        {/* Top Brand + Free Trial Badge */}
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-lg">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-base tracking-tight leading-tight">FisMovie</p>
              <p className="text-[11px] text-slate-300">Fisioterapia & Gestão Clínica</p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-cyan-200">
            <Sparkles className="w-3.5 h-3.5" />
            7 dias grátis
          </span>
        </div>

        {/* Bottom Step Narrative + Step Dots */}
        <div className="relative z-10 space-y-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeMeta.step}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.32, ease: EASE_OUT_EXPO }}
              className="space-y-2.5"
            >
              <h2 className="text-2xl xl:text-3xl font-bold tracking-tight leading-tight">
                {activeMeta.panelTitle}
              </h2>
              <p className="text-sm text-slate-200 leading-relaxed max-w-md">
                {activeMeta.panelQuote}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* 4-Step Visual Progress Checklist */}
          <div className="grid grid-cols-4 gap-2 pt-2">
            {STEPS.map((s) => {
              const isDone = s.step < step;
              const isCurrent = s.step === step;
              return (
                <div key={s.step} className="space-y-1.5">
                  <div
                    className={`h-1.5 rounded-full transition-colors duration-300 ${
                      isDone
                        ? 'bg-emerald-400'
                        : isCurrent
                        ? 'bg-blue-400'
                        : 'bg-white/20'
                    }`}
                  />
                  <p
                    className={`text-[11px] font-medium truncate ${
                      isCurrent ? 'text-white' : isDone ? 'text-emerald-300' : 'text-slate-400'
                    }`}
                  >
                    {s.step === 1
                      ? 'Você'
                      : s.step === 2
                      ? 'Clínica'
                      : s.step === 3
                      ? 'Rotina'
                      : 'Acesso'}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-white/15 flex items-center justify-between text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Sem cartão de crédito · LGPD Ready
            </span>
            <span className="font-mono text-[11px] text-slate-400">{APP_VERSION}</span>
          </div>
        </div>
      </aside>

      {/* RIGHT BANKING-STYLE STEP-BY-STEP FLOW */}
      <section className="lg:col-span-7 flex flex-col min-h-screen bg-white dark:bg-slate-950">
        {/* Mobile Compact Editorial Header Banner */}
        <div className="lg:hidden relative h-36 overflow-clip bg-slate-950 text-white flex flex-col justify-between p-4">
          <img
            src={activeMeta.image}
            alt={activeMeta.imageAlt}
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-slate-950/40"
          />
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                <Activity className="w-4 h-4" />
              </div>
              <span className="font-bold text-sm">FisMovie</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-sm text-[11px] font-semibold text-cyan-200">
              7 dias grátis · Prata
            </span>
          </div>
          <p className="relative z-10 text-xs text-slate-200 font-medium leading-snug">
            {activeMeta.panelTitle}
          </p>
        </div>

        {/* Continuous Banking-Style Progress Bar */}
        <div className="h-1 bg-slate-100 dark:bg-slate-800 w-full overflow-hidden">
          <motion.div
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
            className="h-full bg-gradient-to-r from-blue-600 to-cyan-500"
          />
        </div>

        {/* Top Bar inside Form Column */}
        <div className="px-5 sm:px-10 pt-5 pb-2 flex items-center justify-between gap-3">
          <div className="min-h-[36px] flex items-center">
            {step > 1 ? (
              <BackButton onClick={goBack} label="Etapa anterior" />
            ) : (
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {activeMeta.eyebrow}
              </span>
            )}
          </div>

          <Link
            href="/login"
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
          >
            Já tenho conta →
          </Link>
        </div>

        {/* Main Centered Step Form */}
        <div className="flex-1 flex items-center justify-center px-5 sm:px-10 py-6">
          <form onSubmit={handleSubmit} className="w-full max-w-lg space-y-6" noValidate>
            {/* Step Heading */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-blue-600 dark:text-cyan-400">
                {activeMeta.eyebrow}
              </p>
              <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-tight">
                {activeMeta.title}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {activeMeta.subtitle}
              </p>
            </div>

            {error && (
              <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-xl p-3.5 flex items-start gap-2.5 text-rose-700 dark:text-rose-300 text-xs sm:text-[13px]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            {/* Animated Step Content */}
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={step}
                custom={direction}
                initial={{ opacity: 0, x: direction * 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -24 }}
                transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                className="space-y-4"
              >
                {/* STEP 1: ABOUT YOU */}
                {step === 1 && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Seu nome completo <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                        <input
                          type="text"
                          autoFocus
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          onBlur={() => markTouched('fullName')}
                          placeholder="Ex.: Dra. Mariana Souza"
                          className={`${inputBase} ${
                            touched.fullName && stepValidation.fullName
                              ? 'border-rose-500/80'
                              : 'border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
                          }`}
                        />
                      </div>
                      {touched.fullName && stepValidation.fullName && (
                        <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1">
                          {stepValidation.fullName}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          Seu CREFITO <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <Stethoscope className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                          <input
                            type="text"
                            value={crefito}
                            onChange={(e) => setCrefito(e.target.value)}
                            onBlur={() => markTouched('crefito')}
                            placeholder="Ex.: 123456-F"
                            className={`${inputBase} font-mono ${
                              touched.crefito && stepValidation.crefito
                                ? 'border-rose-500/80'
                                : 'border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
                            }`}
                          />
                        </div>
                        {touched.crefito && stepValidation.crefito && (
                          <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1">
                            {stepValidation.crefito}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          Seu WhatsApp <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                          <input
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(formatPhone(e.target.value))}
                            onBlur={() => markTouched('phone')}
                            placeholder="(67) 99999-9999"
                            className={`${inputBase} font-mono ${
                              touched.phone && stepValidation.phone
                                ? 'border-rose-500/80'
                                : 'border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
                            }`}
                          />
                        </div>
                        {touched.phone && stepValidation.phone && (
                          <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1">
                            {stepValidation.phone}
                          </p>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {/* STEP 2: YOUR CLINIC */}
                {step === 2 && (
                  <>
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                          Nome da clínica ou consultório <span className="text-rose-500">*</span>
                        </label>
                        {!clinicName && fullName.trim() && (
                          <button
                            type="button"
                            onClick={() => setClinicName(`Clínica ${fullName.trim()}`)}
                            className="text-[11px] font-semibold text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer"
                          >
                            Usar &ldquo;Clínica {firstName}&rdquo;
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                        <input
                          type="text"
                          autoFocus
                          value={clinicName}
                          onChange={(e) => setClinicName(e.target.value)}
                          onBlur={() => markTouched('clinicName')}
                          placeholder="Ex.: Clínica Movimento & Saúde"
                          className={`${inputBase} ${
                            touched.clinicName && stepValidation.clinicName
                              ? 'border-rose-500/80'
                              : 'border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
                          }`}
                        />
                      </div>
                      {touched.clinicName && stepValidation.clinicName && (
                        <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1">
                          {stepValidation.clinicName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Endereço de atendimento
                      </label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                        <input
                          type="text"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="Ex.: Rua Afonso Pena, 1200 — Centro, Campo Grande/MS"
                          className={`${inputBase} border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600`}
                        />
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                        Se você atende a domicílio, pode colocar apenas sua cidade e bairro.
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        CNPJ (opcional)
                      </label>
                      <div className="relative">
                        <FileText className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                        <input
                          type="text"
                          value={cnpj}
                          onChange={(e) => setCnpj(formatCnpj(e.target.value))}
                          placeholder="00.000.000/0000-00"
                          className={`${inputBase} font-mono border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600`}
                        />
                      </div>
                    </div>
                  </>
                )}

                {/* STEP 3: DISCOVERY & ROUTINE (1-TAP BANKING CARDS) */}
                {step === 3 && (
                  <div className="space-y-5">
                    {/* How did you hear about us */}
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                        Como você conheceu o FisMovie? <span className="text-rose-500">*</span>
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {REFERRAL_OPTIONS.map((option) => {
                          const selected = referralSource === option;
                          return (
                            <button
                              key={option}
                              type="button"
                              onClick={() => setReferralSource(option)}
                              className={`h-10 px-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 transition-all cursor-pointer ${
                                selected
                                  ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 text-blue-700 dark:text-blue-200 shadow-2xs'
                                  : 'bg-slate-50/70 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                              }`}
                            >
                              <span className="truncate">{option}</span>
                              {selected && <Check className="w-3.5 h-3.5 shrink-0 text-blue-600 dark:text-cyan-400" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Team size */}
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                        Como você atende hoje? <span className="text-rose-500">*</span>
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {TEAM_SIZE_OPTIONS.map((opt) => {
                          const selected = teamSize === opt.label;
                          return (
                            <button
                              key={opt.label}
                              type="button"
                              onClick={() => setTeamSize(opt.label)}
                              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                                selected
                                  ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 text-blue-900 dark:text-blue-100 shadow-2xs'
                                  : 'bg-slate-50/70 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700'
                              }`}
                            >
                              <p className="text-xs font-bold leading-snug">{opt.label}</p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                {opt.detail}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Primary Goal (optional 1-tap) */}
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                        O que você mais quer facilitar primeiro?
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {GOAL_OPTIONS.map((goal) => {
                          const Icon = goal.icon;
                          const selected = primaryGoal === goal.label;
                          return (
                            <button
                              key={goal.label}
                              type="button"
                              onClick={() => setPrimaryGoal(goal.label)}
                              className={`p-2.5 rounded-xl border flex items-center gap-2.5 text-left transition-all cursor-pointer ${
                                selected
                                  ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 text-blue-800 dark:text-blue-200'
                                  : 'bg-slate-50/70 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                              }`}
                            >
                              <Icon
                                className={`w-4 h-4 shrink-0 ${
                                  selected ? 'text-blue-600 dark:text-cyan-400' : 'text-slate-400'
                                }`}
                              />
                              <span className="text-xs font-semibold">{goal.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 4: CREDENTIALS & FRIENDLY SUMMARY */}
                {step === 4 && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        E-mail para entrar no sistema <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                        <input
                          type="email"
                          autoFocus
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          onBlur={() => markTouched('email')}
                          placeholder="voce@suaclinica.com.br"
                          className={`${inputBase} ${
                            touched.email && stepValidation.email
                              ? 'border-rose-500/80'
                              : 'border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
                          }`}
                        />
                      </div>
                      {touched.email && stepValidation.email && (
                        <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1">
                          {stepValidation.email}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          Criar senha <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                          <input
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            onBlur={() => markTouched('password')}
                            placeholder="Mínimo 8 caracteres"
                            className={`${inputBase} pr-9 ${
                              touched.password && stepValidation.password
                                ? 'border-rose-500/80'
                                : 'border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            tabIndex={-1}
                            aria-label={showPassword ? 'Ocultar senha' : 'Ver senha'}
                            className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        {touched.password && stepValidation.password && (
                          <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1">
                            {stepValidation.password}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          Confirmar senha <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                          <input
                            type={showPassword ? 'text' : 'password'}
                            value={passwordConfirmation}
                            onChange={(e) => setPasswordConfirmation(e.target.value)}
                            onBlur={() => markTouched('passwordConfirmation')}
                            placeholder="Repita a senha"
                            className={`${inputBase} ${
                              touched.passwordConfirmation && stepValidation.passwordConfirmation
                                ? 'border-rose-500/80'
                                : 'border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
                            }`}
                          />
                        </div>
                        {touched.passwordConfirmation && stepValidation.passwordConfirmation && (
                          <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1">
                            {stepValidation.passwordConfirmation}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Warm Personalized Confirmation Summary */}
                    <div className="rounded-xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800/70 p-3.5 flex items-start gap-3">
                      <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-cyan-400 shrink-0 mt-0.5" />
                      <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                        Tudo certo, <strong>{firstName}</strong>! A conta da{' '}
                        <strong>{clinicName.trim() || `Clínica ${firstName}`}</strong> já nasce com{' '}
                        <strong>7 dias grátis no Plano Prata</strong>, sem cartão e sem fidelidade.
                      </p>
                    </div>
                  </>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Primary Step Action Button */}
            <div className="pt-2 space-y-3">
              <button
                type="submit"
                disabled={loading || !isCurrentStepValid}
                title={
                  !isCurrentStepValid
                    ? 'Preencha os campos obrigatórios desta etapa para continuar'
                    : step < 4
                    ? 'Avançar para a próxima etapa'
                    : 'Criar conta e começar 7 dias grátis'
                }
                className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-sm flex items-center justify-center gap-2 text-sm transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : step < 4 ? (
                  <>
                    <span>Continuar</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                ) : (
                  <>
                    <span>Começar meus 7 dias grátis</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <p className="text-center text-[11px] text-slate-500 dark:text-slate-400">
                {step < 4
                  ? 'Leva menos de 2 minutos · Você pode ajustar esses dados depois nas configurações'
                  : 'Ao criar sua conta, seu acesso é liberado imediatamente no Plano Prata'}
              </p>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      }
    >
      <RegisterWizard />
    </Suspense>
  );
}
