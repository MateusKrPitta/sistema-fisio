'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/header';
import { api } from '@/lib/api';
import {
  User,
  Phone,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Sparkles,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/components/toast-context';
import { useAuth } from '@/context/auth-context';
import { CustomSelect } from '@/components/custom-select';
import { CurrencyInput } from '@/components/currency-input';
import { BackButton } from '@/components/back-button';

const WEEKDAYS = [
  { id: 1, label: 'Segunda', short: 'Seg' },
  { id: 2, label: 'Terça', short: 'Ter' },
  { id: 3, label: 'Quarta', short: 'Qua' },
  { id: 4, label: 'Quinta', short: 'Qui' },
  { id: 5, label: 'Sexta', short: 'Sex' },
  { id: 6, label: 'Sábado', short: 'Sáb' },
  { id: 0, label: 'Domingo', short: 'Dom' },
];

const INPUT_CLASS =
  'w-full h-9 bg-slate-50/80 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 rounded-lg px-3 py-1.5 text-[13px] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all';

const LABEL_CLASS =
  'block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5';

function calculatePlanDetails(
  startDateStr: string,
  endDateStr: string,
  selectedDays: Record<number, { enabled: boolean; startTime: string; endTime: string }>
) {
  const activeDayIds = Object.entries(selectedDays)
    .filter(([_, config]) => config.enabled)
    .map(([dayId]) => Number(dayId));

  const weeklyCount = activeDayIds.length;
  const monthlyCount = weeklyCount * 4; // Analogia: Ex: 3x por semana = ~12 por mês

  if (!startDateStr || !endDateStr || weeklyCount === 0) {
    return { totalSessions: 0, weeklyCount, monthlyCount, durationWeeks: 0 };
  }

  let start = new Date(startDateStr + 'T00:00:00');
  let end = new Date(endDateStr + 'T00:00:00');

  if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) {
    return { totalSessions: 0, weeklyCount, monthlyCount, durationWeeks: 0 };
  }

  let sessionsCount = 0;
  let current = new Date(start);

  while (current <= end) {
    const dayOfWeek = current.getDay();
    if (activeDayIds.includes(dayOfWeek)) {
      sessionsCount++;
    }
    current.setDate(current.getDate() + 1);
  }

  const diffTime = Math.abs(end.getTime() - start.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  const durationWeeks = Math.max(1, Math.ceil(diffDays / 7));

  return { totalSessions: sessionsCount, weeklyCount, monthlyCount, durationWeeks };
}

export default function NewPatientPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useAuth();

  const [fullName, setFullName] = useState('');
  const [cpf, setCpf] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [gender, setGender] = useState('Feminino');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [sessionRate, setSessionRate] = useState<number>(150);
  const [maritalStatus, setMaritalStatus] = useState('Solteiro(a)');
  const [emergencyContact, setEmergencyContact] = useState('');

  // Responsible Physiotherapist State
  const [therapists, setTherapists] = useState<any[]>([]);
  const [selectedTherapistId, setSelectedTherapistId] = useState<number | string>('');
  const [loadingTherapists, setLoadingTherapists] = useState(false);

  // Recurring Treatment Plan & Schedule State
  const [enableSchedulePlan, setEnableSchedulePlan] = useState(false);
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState('');
  const [selectedDays, setSelectedDays] = useState<{ [key: number]: { enabled: boolean; startTime: string; endTime: string } }>({
    1: { enabled: true, startTime: '14:00', endTime: '15:00' }, // Segunda
    3: { enabled: true, startTime: '14:00', endTime: '15:00' }, // Quarta
    5: { enabled: false, startTime: '14:00', endTime: '15:00' }, // Sexta
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Fetch clinic team members to populate physiotherapists select
  useEffect(() => {
    setLoadingTherapists(true);
    api.get('/team')
      .then((res) => {
        const teamData = Array.isArray(res) ? res : res?.data || [];
        const activeTherapists = teamData.filter((t: any) =>
          (t.role === 'physiotherapist' || t.role === 'clinic_admin') && t.active !== false
        );
        setTherapists(activeTherapists);

        if (user?.id && activeTherapists.some((t: any) => String(t.id) === String(user.id))) {
          setSelectedTherapistId(user.id);
        } else if (activeTherapists.length > 0) {
          setSelectedTherapistId(activeTherapists[0].id);
        }
      })
      .catch(() => {
        setTherapists([]);
      })
      .finally(() => setLoadingTherapists(false));
  }, [user]);

  // Auto set default endDate to 1 month after startDate if empty
  useEffect(() => {
    if (startDate && !endDate) {
      const start = new Date(startDate + 'T00:00:00');
      start.setMonth(start.getMonth() + 1);
      const y = start.getFullYear();
      const m = String(start.getMonth() + 1).padStart(2, '0');
      const d = String(start.getDate()).padStart(2, '0');
      setEndDate(`${y}-${m}-${d}`);
    }
  }, [startDate]);

  const formatCpf = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 11);
    return digits
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  };

  const formatPhone = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 11);
    if (digits.length <= 10) {
      return digits
        .replace(/(\d{2})(\d)/, '($1) $2')
        .replace(/(\d{4})(\d{1,4})$/, '$1-$2');
    }
    return digits
      .replace(/(\d{2})(\d)/, '($1) $2')
      .replace(/(\d{5})(\d{1,4})$/, '$1-$2');
  };

  const handleCpfChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCpf(formatCpf(e.target.value));
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhone(formatPhone(e.target.value));
  };

  const toggleDaySelection = (dayId: number) => {
    setSelectedDays((prev) => ({
      ...prev,
      [dayId]: {
        enabled: !prev[dayId]?.enabled,
        startTime: prev[dayId]?.startTime || '14:00',
        endTime: prev[dayId]?.endTime || '15:00',
      },
    }));
  };

  const handleWeeklyCountChange = (newWeeklyCount: number) => {
    const defaultOrder = [1, 2, 3, 4, 5, 6, 0];
    const newSelectedDays: { [key: number]: { enabled: boolean; startTime: string; endTime: string } } = { ...selectedDays };

    let enabledSoFar = 0;
    for (const dayId of defaultOrder) {
      if (enabledSoFar < newWeeklyCount) {
        newSelectedDays[dayId] = {
          enabled: true,
          startTime: selectedDays[dayId]?.startTime || '14:00',
          endTime: selectedDays[dayId]?.endTime || '15:00',
        };
        enabledSoFar++;
      } else {
        newSelectedDays[dayId] = {
          enabled: false,
          startTime: selectedDays[dayId]?.startTime || '14:00',
          endTime: selectedDays[dayId]?.endTime || '15:00',
        };
      }
    }

    setSelectedDays(newSelectedDays);
  };

  const updateDayTime = (dayId: number, field: 'startTime' | 'endTime', value: string) => {
    setSelectedDays((prev) => ({
      ...prev,
      [dayId]: {
        ...prev[dayId],
        [field]: value,
      },
    }));
  };

  const isCpfComplete = cpf.replace(/\D/g, '').length === 11;
  const isPhoneComplete = phone.replace(/\D/g, '').length >= 10;
  const isPlanValid =
    !enableSchedulePlan ||
    Boolean(startDate && endDate && calculatePlanDetails(startDate, endDate, selectedDays).totalSessions > 0);
  const isFormValid =
    fullName.trim().length > 0 &&
    (therapists.length === 0 || Boolean(selectedTherapistId)) &&
    isCpfComplete &&
    Boolean(birthDate) &&
    Boolean(gender) &&
    isPhoneComplete &&
    !isNaN(Number(sessionRate)) &&
    Number(sessionRate) >= 0 &&
    isPlanValid;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!isFormValid) {
      setError(
        !fullName.trim()
          ? 'Informe o nome completo do paciente.'
          : !isCpfComplete
          ? 'Informe um CPF válido com 11 dígitos.'
          : !birthDate
          ? 'Informe a data de nascimento.'
          : !isPhoneComplete
          ? 'Informe um telefone / WhatsApp válido com DDD.'
          : 'Verifique os campos obrigatórios antes de salvar.'
      );
      return;
    }

    setLoading(true);

    try {
      // Build schedule plan payload if enabled
      let schedulePlanPayload = undefined;
      let generatedSessionsCount = 0;
      if (enableSchedulePlan) {
        const planDetails = calculatePlanDetails(startDate, endDate, selectedDays);
        generatedSessionsCount = planDetails.totalSessions;

        const activeSlots = Object.entries(selectedDays)
          .filter(([_, data]) => data?.enabled)
          .map(([dayStr, data]) => {
            const dayNum = Number(dayStr);
            const luxonDay = dayNum === 0 ? 7 : dayNum;
            return {
              dayOfWeek: luxonDay,
              weekday: luxonDay,
              enabled: true,
              startTime: data.startTime,
              endTime: data.endTime,
            };
          });

        if (activeSlots.length === 0) {
          setError('Selecione pelo menos 1 dia da semana para o Plano de Atendimento.');
          setLoading(false);
          return;
        }

        if (generatedSessionsCount <= 0) {
          setError('A Data Final deve ser posterior à Data de Início.');
          setLoading(false);
          return;
        }

        schedulePlanPayload = {
          totalSessions: generatedSessionsCount,
          startDate,
          endDate,
          slots: activeSlots,
        };
      }

      await api.post('/patients', {
        name: fullName,
        fullName,
        cpf,
        birthdate: birthDate,
        birthDate,
        gender,
        phone,
        email: email || null,
        sessionRate: Number(sessionRate) || 0,
        session_rate: Number(sessionRate) || 0,
        maritalStatus,
        marital_status: maritalStatus,
        emergencyContact: emergencyContact || null,
        emergency_contact: emergencyContact || null,
        userId: selectedTherapistId ? Number(selectedTherapistId) : user?.id,
        user_id: selectedTherapistId ? Number(selectedTherapistId) : user?.id,
        schedulePlan: schedulePlanPayload,
      });

      const successMsg = enableSchedulePlan
        ? `O paciente ${fullName} foi cadastrado e ${generatedSessionsCount} agendamentos foram lançados na sua Agenda!`
        : `O paciente ${fullName} foi cadastrado com sucesso.`;

      toast({
        title: 'Paciente Cadastrado com Sucesso!',
        description: successMsg,
        type: 'success',
      });

      router.push('/pacientes');
    } catch (err: any) {
      let errMsg = 'Erro ao cadastrar paciente.';
      if (err.response?.data?.error) {
        errMsg = err.response.data.error;
      } else if (Array.isArray(err.response?.data?.errors)) {
        errMsg = err.response.data.errors.map((e: any) => e.message).join(' | ');
      } else if (err.message) {
        errMsg = err.message;
      }

      setError(errMsg);
      toast({
        title: 'Conflito de Horário / Erro',
        description: errMsg,
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Header
        title="Novo Paciente"
        subtitle="Cadastre os dados cadastrais e, se desejar, programe as sessões na agenda"
      />

      <main className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto">
        <div className="w-full space-y-4 pb-16">
          <div className="flex items-center justify-between gap-3">
            <BackButton href="/pacientes" label="Voltar para pacientes" />
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              Campos com <span className="text-red-500">*</span> são obrigatórios
            </span>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 text-red-600 dark:text-red-400 text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Layout em 2 Colunas: Esquerda (Identificação + Contato) | Direita (Plano de Atendimento) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Coluna Esquerda: Identificação e Contato */}
              <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden divide-y divide-slate-100 dark:divide-slate-800/80">
                {/* Identificação */}
                <section className="p-4 sm:p-5 space-y-3.5">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md bg-blue-50 dark:bg-blue-500/10 border border-blue-200/70 dark:border-blue-500/20 flex items-center justify-center text-blue-600 dark:text-cyan-400">
                      <User className="w-3.5 h-3.5" />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                      Identificação
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-7">
                      <label className={LABEL_CLASS}>
                        Nome completo <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Ex: Maria das Dores Silva"
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div className="sm:col-span-5">
                      <label className={LABEL_CLASS}>
                        Fisioterapeuta responsável <span className="text-red-500">*</span>
                      </label>
                      {therapists.length === 0 ? (
                        <div className="h-9 px-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400 flex items-center">
                          {loadingTherapists ? 'Carregando...' : 'Nenhum disponível'}
                        </div>
                      ) : (
                        <CustomSelect
                          value={selectedTherapistId}
                          onChange={(val) => setSelectedTherapistId(Number(val))}
                          options={therapists.map((t) => ({
                            value: t.id,
                            label: t.fullName || t.name || t.email,
                            sublabel: `${t.crefito ? `CREFITO ${t.crefito} · ` : ''}${t.role === 'clinic_admin' ? 'Admin' : 'Fisioterapeuta'}`,
                          }))}
                        />
                      )}
                    </div>

                    <div className="sm:col-span-6">
                      <label className={LABEL_CLASS}>
                        CPF <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={cpf}
                        onChange={handleCpfChange}
                        maxLength={14}
                        placeholder="000.000.000-00"
                        className={`${INPUT_CLASS} font-mono`}
                      />
                    </div>

                    <div className="sm:col-span-6">
                      <label className={LABEL_CLASS}>
                        Data de nascimento <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="date"
                        required
                        value={birthDate}
                        onChange={(e) => setBirthDate(e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div className="sm:col-span-6">
                      <label className={LABEL_CLASS}>
                        Gênero <span className="text-red-500">*</span>
                      </label>
                      <CustomSelect
                        value={gender}
                        onChange={(val) => setGender(String(val))}
                        options={[
                          { value: 'Feminino', label: 'Feminino' },
                          { value: 'Masculino', label: 'Masculino' },
                          { value: 'Outro', label: 'Outro' },
                        ]}
                      />
                    </div>

                    <div className="sm:col-span-6">
                      <label className={LABEL_CLASS}>Estado civil</label>
                      <CustomSelect
                        value={maritalStatus}
                        onChange={(val) => setMaritalStatus(String(val))}
                        options={[
                          { value: 'Solteiro(a)', label: 'Solteiro(a)' },
                          { value: 'Casado(a)', label: 'Casado(a)' },
                          { value: 'Divorciado(a)', label: 'Divorciado(a)' },
                          { value: 'Viúvo(a)', label: 'Viúvo(a)' },
                          { value: 'União Estável', label: 'União Estável' },
                        ]}
                      />
                    </div>
                  </div>
                </section>

                {/* Contato e Valor */}
                <section className="p-4 sm:p-5 space-y-3.5">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                      <Phone className="w-3.5 h-3.5" />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                      Contato e valor da sessão
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-6">
                      <label className={LABEL_CLASS}>
                        WhatsApp / Telefone <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={phone}
                        onChange={handlePhoneChange}
                        maxLength={15}
                        placeholder="(11) 99999-9999"
                        className={`${INPUT_CLASS} font-mono`}
                      />
                    </div>

                    <div className="sm:col-span-6">
                      <label className={LABEL_CLASS}>Telefone de emergência</label>
                      <input
                        type="text"
                        value={emergencyContact}
                        onChange={(e) => setEmergencyContact(formatPhone(e.target.value))}
                        maxLength={15}
                        placeholder="(11) 98888-8888"
                        className={`${INPUT_CLASS} font-mono`}
                      />
                    </div>

                    <div className="sm:col-span-8">
                      <label className={LABEL_CLASS}>E-mail</label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="paciente@email.com"
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <label className={LABEL_CLASS}>
                        Valor / sessão <span className="text-red-500">*</span>
                      </label>
                      <CurrencyInput
                        value={sessionRate}
                        onChange={(val) => setSessionRate(val)}
                        placeholder="R$ 150,00"
                      />
                    </div>
                  </div>
                </section>
              </div>

              {/* Coluna Direita: Plano de Atendimento Recorrente */}
              <div
                className={`lg:col-span-5 lg:sticky lg:top-4 rounded-2xl border shadow-xs overflow-hidden transition-colors ${
                  enableSchedulePlan
                    ? 'bg-white dark:bg-slate-900 border-blue-500/40 dark:border-blue-500/35'
                    : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800'
                }`}
              >
                <div className="p-4 sm:p-5 space-y-4">
                  {/* Cabeçalho do Plano */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                          enableSchedulePlan
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'bg-blue-50 dark:bg-blue-500/10 border-blue-200/70 dark:border-blue-500/20 text-blue-600 dark:text-cyan-400'
                        }`}
                      >
                        <Calendar className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-tight">
                          Plano de atendimento
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          Lançamento recorrente na agenda
                        </p>
                      </div>
                    </div>

                    <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-0.5">
                      <input
                        type="checkbox"
                        checked={enableSchedulePlan}
                        onChange={(e) => setEnableSchedulePlan(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-10 h-5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-5 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600 dark:peer-checked:bg-blue-600" />
                    </label>
                  </div>

                  {!enableSchedulePlan ? (
                    <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4 space-y-2.5">
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        Opcional: ative para definir dias e horários fixos e gerar automaticamente todas as sessões do paciente na agenda.
                      </p>
                      <button
                        type="button"
                        onClick={() => setEnableSchedulePlan(true)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-cyan-400 hover:text-blue-700 dark:hover:text-cyan-300 transition-colors cursor-pointer"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Configurar plano agora</span>
                      </button>
                    </div>
                  ) : (() => {
                    const plan = calculatePlanDetails(startDate, endDate, selectedDays);
                    const formattedStartDate = startDate ? startDate.split('-').reverse().join('/') : '--/--/----';
                    const formattedEndDate = endDate ? endDate.split('-').reverse().join('/') : '--/--/----';
                    const activeWeekdays = WEEKDAYS.filter((day) => selectedDays[day.id]?.enabled);

                    return (
                      <div className="space-y-3.5 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                        {/* Frequência */}
                        <div>
                          <label className={LABEL_CLASS}>
                            Frequência semanal <span className="text-red-500">*</span>
                          </label>
                          <CustomSelect
                            value={plan.weeklyCount || 1}
                            onChange={(val) => handleWeeklyCountChange(Number(val))}
                            options={[1, 2, 3, 4, 5, 6, 7].map((val) => ({
                              value: val,
                              label: `${val}x por semana (~${val * 4}/mês)`,
                            }))}
                          />
                        </div>

                        {/* Início e Término */}
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className={LABEL_CLASS}>
                              Data de início <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="date"
                              required={enableSchedulePlan}
                              value={startDate}
                              onChange={(e) => setStartDate(e.target.value)}
                              className={INPUT_CLASS}
                            />
                          </div>

                          <div>
                            <label className={LABEL_CLASS}>
                              Data final <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="date"
                              required={enableSchedulePlan}
                              value={endDate}
                              onChange={(e) => setEndDate(e.target.value)}
                              className={INPUT_CLASS}
                            />
                          </div>
                        </div>

                        {/* Dias da semana */}
                        <div className="space-y-2">
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                            Dias e horários <span className="text-red-500">*</span>
                          </label>

                          <div className="grid grid-cols-7 gap-1">
                            {WEEKDAYS.map((day) => {
                              const isSelected = Boolean(selectedDays[day.id]?.enabled);
                              return (
                                <button
                                  key={day.id}
                                  type="button"
                                  onClick={() => toggleDaySelection(day.id)}
                                  className={`h-8 rounded-lg text-[11px] font-medium border transition-all cursor-pointer ${
                                    isSelected
                                      ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                                      : 'bg-slate-50/80 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                                  }`}
                                >
                                  {day.short}
                                </button>
                              );
                            })}
                          </div>

                          {activeWeekdays.length > 0 && (
                            <div className="space-y-1.5 pt-1">
                              {activeWeekdays.map((day) => {
                                const dayConfig = selectedDays[day.id] || {
                                  enabled: true,
                                  startTime: '14:00',
                                  endTime: '15:00',
                                };
                                return (
                                  <div
                                    key={day.id}
                                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50/80 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800"
                                  >
                                    <span className="text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5 shrink-0">
                                      <Clock className="w-3 h-3 text-blue-500" />
                                      {day.label}
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        type="time"
                                        value={dayConfig.startTime}
                                        onChange={(e) => updateDayTime(day.id, 'startTime', e.target.value)}
                                        aria-label={`Início ${day.label}`}
                                        className="h-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md px-1.5 text-xs font-mono text-slate-800 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
                                      />
                                      <span className="text-[11px] text-slate-400">–</span>
                                      <input
                                        type="time"
                                        value={dayConfig.endTime}
                                        onChange={(e) => updateDayTime(day.id, 'endTime', e.target.value)}
                                        aria-label={`Término ${day.label}`}
                                        className="h-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md px-1.5 text-xs font-mono text-slate-800 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Resumo compacto */}
                        <div className="rounded-xl bg-blue-600/10 dark:bg-blue-500/10 border border-blue-500/20 px-3 py-2.5 space-y-1 text-xs text-blue-900 dark:text-blue-200">
                          <div className="flex items-center gap-1.5 font-medium">
                            <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400 shrink-0" />
                            <span>
                              <strong>{plan.totalSessions} sessões</strong> ({plan.weeklyCount}x/sem · ~{plan.durationWeeks} sem)
                            </span>
                          </div>
                          <p className="text-[11px] text-blue-800/80 dark:text-blue-300/80 pl-5">
                            {formattedStartDate} a {formattedEndDate} · 1ª Avaliação / 1ª do mês Reavaliação
                          </p>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>

            {/* Rodapé de Ações + LGPD */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs px-4 py-3 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Dados protegidos pela LGPD e Resolução COFFITO nº 414/2012.</span>
              </div>

              <div className="flex items-center justify-end gap-2 shrink-0">
                <Link
                  href="/pacientes"
                  className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-medium text-[13px] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors inline-flex items-center justify-center"
                >
                  Cancelar
                </Link>

                <button
                  type="submit"
                  disabled={loading || !isFormValid}
                  title={!isFormValid ? 'Preencha todos os campos obrigatórios (incluindo CPF com 11 dígitos e telefone com DDD)' : 'Salvar paciente'}
                  className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-medium text-[13px] shadow-2xs inline-flex items-center justify-center gap-1.5 transition-all disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Salvar paciente</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </main>
    </>
  );
}
