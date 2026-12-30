'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Header } from '@/components/header';
import { api } from '@/lib/api';
import { useToast } from '@/components/toast-context';
import {
  Users,
  PlusCircle,
  Search,
  Eye,
  Edit3,
  Trash2,
  FileSpreadsheet,
  Phone,
  Mail,
  Calendar,
  Loader2,
  X,
  AlertTriangle,
  FileText,
  User,
  CheckCircle2,
  Clock,
  DollarSign,
  Save,
  Lock
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { CurrencyInput, formatCurrency } from '@/components/currency-input';
import { CustomSelect } from '@/components/custom-select';
import { maskCpf, maskPhone } from '@/lib/masks';
import { getAppointmentStatusStyle } from '@/components/calendar/CalendarViews';

const WEEKDAYS = [
  { id: 1, label: 'Segunda' },
  { id: 2, label: 'Terça' },
  { id: 3, label: 'Quarta' },
  { id: 4, label: 'Quinta' },
  { id: 5, label: 'Sexta' },
  { id: 6, label: 'Sábado' },
  { id: 0, label: 'Domingo' },
];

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

function calculatePlanDetails(
  startDateStr: string,
  endDateStr: string,
  selectedDays: Record<number, { enabled: boolean; startTime: string; endTime: string }>
) {
  const activeDayIds = Object.entries(selectedDays)
    .filter(([_, config]) => config.enabled)
    .map(([dayId]) => Number(dayId));

  const weeklyCount = activeDayIds.length;
  const monthlyCount = weeklyCount * 4;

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

// Summary essential patient info returned by GET /patients
export interface EssentialPatient {
  id: number | string;
  name?: string;
  fullName?: string;
  cpf?: string;
  phone?: string;
  email?: string;
  userId?: number | string | null;
  user_id?: number | string | null;
  user?: { id: number | string; fullName?: string; name?: string; email?: string } | null;
  templateId?: number | string | null;
  template_id?: number | string | null;
  template?: { id: number | string; title: string; description?: string } | null;
  sessionRate?: number;
  session_rate?: number;
  createdAt?: string;
}

// Complete detailed patient info returned by GET /patients/:id
export interface DetailedPatient extends EssentialPatient {
  birthdate?: string;
  birthDate?: string;
  gender?: string;
  notes?: string | null;
  maritalStatus?: string | null;
  marital_status?: string | null;
  emergencyContact?: string | null;
  emergency_contact?: string | null;
  appointments?: any[];
  updatedAt?: string;
}

export interface FormTemplate {
  id: number | string;
  title: string;
  description?: string;
}

export default function PatientsListPage() {
  const { toast } = useToast();

  // Primary summary table state
  const [patients, setPatients] = useState<EssentialPatient[]>([]);
  const [templates, setTemplates] = useState<FormTemplate[]>([]);
  const [therapists, setTherapists] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      if (page !== 1) setPage(1);
    }, 400);
    return () => clearTimeout(handler);
  }, [search]);

  // View Details Modal State (calls GET /patients/:id)
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [detailedPatient, setDetailedPatient] = useState<DetailedPatient | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [savingDetails, setSavingDetails] = useState(false);
  const [detailsTab, setDetailsTab] = useState<'personal' | 'financial' | 'appointments'>('personal');

  // Schedule Plan Form inside Details Modal
  const [modalEnablePlan, setModalEnablePlan] = useState(false);
  const [modalStartDate, setModalStartDate] = useState('');
  const [modalEndDate, setModalEndDate] = useState('');
  const [modalPlanUserId, setModalPlanUserId] = useState<string | number>('');
  const [modalSelectedDays, setModalSelectedDays] = useState<{ [key: number]: { enabled: boolean; startTime: string; endTime: string } }>({
    1: { enabled: true, startTime: '14:00', endTime: '15:00' },
    3: { enabled: true, startTime: '14:00', endTime: '15:00' },
    5: { enabled: false, startTime: '14:00', endTime: '15:00' },
  });
  const [generatingSchedule, setGeneratingSchedule] = useState(false);

  useEffect(() => {
    if (modalStartDate && !modalEndDate) {
      const start = new Date(modalStartDate + 'T00:00:00');
      start.setMonth(start.getMonth() + 1);
      const y = start.getFullYear();
      const m = String(start.getMonth() + 1).padStart(2, '0');
      const d = String(start.getDate()).padStart(2, '0');
      setModalEndDate(`${y}-${m}-${d}`);
    }
  }, [modalStartDate, modalEndDate]);

  const toggleModalDaySelection = (dayId: number) => {
    setModalSelectedDays((prev) => ({
      ...prev,
      [dayId]: {
        enabled: !prev[dayId]?.enabled,
        startTime: prev[dayId]?.startTime || '14:00',
        endTime: prev[dayId]?.endTime || '15:00',
      },
    }));
  };

  const handleModalWeeklyCountChange = (newWeeklyCount: number) => {
    const defaultOrder = [1, 2, 3, 4, 5, 6, 0];
    const newSelectedDays: { [key: number]: { enabled: boolean; startTime: string; endTime: string } } = { ...modalSelectedDays };

    let enabledSoFar = 0;
    for (const dayId of defaultOrder) {
      if (enabledSoFar < newWeeklyCount) {
        newSelectedDays[dayId] = {
          enabled: true,
          startTime: modalSelectedDays[dayId]?.startTime || '14:00',
          endTime: modalSelectedDays[dayId]?.endTime || '15:00',
        };
        enabledSoFar++;
      } else {
        newSelectedDays[dayId] = {
          enabled: false,
          startTime: modalSelectedDays[dayId]?.startTime || '14:00',
          endTime: modalSelectedDays[dayId]?.endTime || '15:00',
        };
      }
    }
    setModalSelectedDays(newSelectedDays);
  };

  const updateModalDayTime = (dayId: number, field: 'startTime' | 'endTime', value: string) => {
    setModalSelectedDays((prev) => ({
      ...prev,
      [dayId]: {
        ...prev[dayId],
        [field]: value,
      },
    }));
  };

  const handleGenerateModalSchedule = async () => {
    if (!detailedPatient?.id) return;

    const plan = calculatePlanDetails(modalStartDate, modalEndDate, modalSelectedDays);
    if (plan.weeklyCount === 0) {
      toast({
        title: 'Selecione Horários',
        description: 'Selecione pelo menos 1 dia da semana para o Plano de Atendimento.',
        type: 'warning',
      });
      return;
    }

    if (plan.totalSessions <= 0) {
      toast({
        title: 'Datas Inválidas',
        description: 'A Data Final deve ser posterior à Data de Início.',
        type: 'warning',
      });
      return;
    }

    const activeSlots = Object.entries(modalSelectedDays)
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

    setGeneratingSchedule(true);
    try {
      const response = await api.put(`/patients/${detailedPatient.id}`, {
        userId: modalPlanUserId || detailedPatient.userId,
        schedulePlan: {
          totalSessions: plan.totalSessions,
          startDate: modalStartDate,
          endDate: modalEndDate,
          slots: activeSlots,
        },
      });

      const updatedData = response?.data || response;
      if (updatedData && Array.isArray(updatedData.appointments)) {
        setDetailedPatient(updatedData);
      } else {
        const res = await api.get(`/patients/${detailedPatient.id}`).catch(() => null);
        if (res) {
          setDetailedPatient(res.data || res);
        }
      }

      toast({
        title: 'Agendamentos Lançados na Agenda!',
        description: `Foram gerados ${plan.totalSessions} novos atendimentos para ${detailedPatient.name || detailedPatient.fullName}.`,
        type: 'success',
      });
      setModalEnablePlan(false);
    } catch (err: any) {
      const errorMsg = err?.response?.data?.error || err?.message || 'Não foi possível lançar os agendamentos.';
      toast({
        title: 'Conflito de Horário / Erro',
        description: errorMsg,
        type: 'error',
      });
    } finally {
      setGeneratingSchedule(false);
    }
  };

  // Individual appointment editing & deletion modal state
  const [editingAppId, setEditingAppId] = useState<number | string | null>(null);
  const [editingAppForm, setEditingAppForm] = useState({ date: '', startTime: '', endTime: '', status: 'pendente', userId: '' });
  const [savingAppEdit, setSavingAppEdit] = useState(false);

  const [deleteAppModalOpen, setDeleteAppModalOpen] = useState(false);
  const [appointmentToDelete, setAppointmentToDelete] = useState<any | null>(null);
  const [deletingAppointment, setDeletingAppointment] = useState(false);

  const openDeleteAppointmentModal = (app: any) => {
    if (app.status === 'finalizado') {
      toast({
        title: 'Atendimento Protegido',
        description: 'Não é permitido excluir um atendimento que já foi realizado/marcado como atendido.',
        type: 'warning',
      });
      return;
    }
    setAppointmentToDelete(app);
    setDeleteAppModalOpen(true);
  };

  const confirmDeleteAppointment = async () => {
    if (!appointmentToDelete?.id) return;
    setDeletingAppointment(true);

    try {
      await api.delete(`/appointments/${appointmentToDelete.id}`);
      toast({
        title: 'Agendamento Excluído',
        description: 'O lançamento foi removido da agenda com sucesso.',
        type: 'info',
      });
      setDetailedPatient((prev: any) => ({
        ...prev,
        appointments: prev?.appointments?.filter((a: any) => String(a.id) !== String(appointmentToDelete.id)),
      }));
      setDeleteAppModalOpen(false);
      setAppointmentToDelete(null);
    } catch (err: any) {
      toast({
        title: 'Erro ao excluir',
        description: err?.response?.data?.error || err?.message || 'Não foi possível remover o agendamento.',
        type: 'error',
      });
    } finally {
      setDeletingAppointment(false);
    }
  };

  const apiToUiStatus = (apiStatus?: string) => {
    switch (apiStatus?.toLowerCase()) {
      case 'pendente': return 'Agendado';
      case 'confirmado': return 'Presença confirmada';
      case 'finalizado': return 'Atendido';
      case 'em_atendimento': return 'Atendido';
      case 'ausente': return 'Faltou';
      case 'desmarcado': return 'Faltou (com aviso prévio)';
      case 'cancelado': return 'Não atendido (Sem cobrança)';
      default: return 'Agendado';
    }
  };

  const uiToApiStatus = (uiStatus: string) => {
    switch (uiStatus) {
      case 'Agendado': return 'pendente';
      case 'Atendido': return 'finalizado';
      case 'Faltou': return 'ausente';
      case 'Faltou (com aviso prévio)': return 'desmarcado';
      case 'Faltou (sem aviso prévio)': return 'ausente';
      case 'Não atendido (Sem cobrança)': return 'cancelado';
      case 'Presença confirmada': return 'confirmado';
      default: return 'pendente';
    }
  };

  const handleUpdateAppointmentStatus = async (appId: number | string, newStatusUi: string) => {
    const targetApp = detailedPatient?.appointments?.find((a: any) => String(a.id) === String(appId));

    if (newStatusUi === 'Remarcar') {
      if (targetApp) {
        const formattedDate = targetApp.date ? String(targetApp.date).split('T')[0] : '';
        setEditingAppId(targetApp.id);
        setEditingAppForm({
          date: formattedDate,
          startTime: targetApp.startTime || '14:00',
          endTime: targetApp.endTime || '15:00',
          status: targetApp.status || 'pendente',
          userId: targetApp.userId || targetApp.user_id || '',
        });
      }
      return;
    }

    const apiStatus = uiToApiStatus(newStatusUi);

    try {
      await api.put(`/appointments/${appId}`, { status: apiStatus });
      toast({
        title: 'Status Atualizado',
        description: `Agendamento alterado para "${newStatusUi}".`,
        type: 'success',
      });
      setDetailedPatient((prev: any) => ({
        ...prev,
        appointments: prev?.appointments?.map((a: any) =>
          String(a.id) === String(appId) ? { ...a, status: apiStatus } : a
        ),
      }));
    } catch (err: any) {
      toast({
        title: 'Erro ao atualizar',
        description: err?.response?.data?.error || err?.message || 'Falha ao alterar o status do agendamento.',
        type: 'error',
      });
    }
  };

  const handleSaveAppointmentEdit = async (appId: number | string) => {
    setSavingAppEdit(true);
    try {
      const response = await api.put(`/appointments/${appId}`, {
        date: editingAppForm.date,
        startTime: editingAppForm.startTime,
        endTime: editingAppForm.endTime,
        status: editingAppForm.status,
        userId: editingAppForm.userId ? Number(editingAppForm.userId) : undefined,
      });

      const updated = response?.data || response;

      toast({
        title: 'Agendamento Atualizado',
        description: 'A data, horário e profissional do atendimento foram salvos com sucesso.',
        type: 'success',
      });

      const matchedTherapist = therapists.find((t: any) => String(t.id) === String(editingAppForm.userId));

      setDetailedPatient((prev: any) => ({
        ...prev,
        appointments: prev?.appointments?.map((a: any) =>
          String(a.id) === String(appId)
            ? {
                ...a,
                date: editingAppForm.date,
                startTime: editingAppForm.startTime,
                endTime: editingAppForm.endTime,
                status: editingAppForm.status,
                userId: editingAppForm.userId ? Number(editingAppForm.userId) : a.userId,
                user: updated?.user || (matchedTherapist ? { id: matchedTherapist.id, fullName: matchedTherapist.name || matchedTherapist.fullName, crefito: matchedTherapist.crefito } : a.user),
                professionalName: updated?.user?.fullName || (matchedTherapist ? (matchedTherapist.name || matchedTherapist.fullName) : a.professionalName),
                professionalCrefito: updated?.user?.crefito || (matchedTherapist ? matchedTherapist.crefito : a.professionalCrefito),
              }
            : a
        ),
      }));
      setEditingAppId(null);
    } catch (err: any) {
      const errorMsg = err?.response?.data?.error || err?.message || 'Não foi possível salvar as alterações.';
      toast({
        title: 'Conflito de Horário / Erro',
        description: errorMsg,
        type: 'error',
      });
    } finally {
      setSavingAppEdit(false);
    }
  };

  // Edit Modal State (calls GET /patients/:id then PUT /patients/:id)
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingPatientId, setEditingPatientId] = useState<number | string | null>(null);
  const [loadingEdit, setLoadingEdit] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    cpf: '',
    phone: '',
    email: '',
    birthdate: '',
    gender: 'Outro',
    userId: '' as string | number,
    templateId: '' as string | number,
    notes: '',
  });

  // Delete Modal State (calls DELETE /patients/:id)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingPatient, setDeletingPatient] = useState<EssentialPatient | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Fetch summary patients list & team therapists
  const loadInitialData = () => {
    setLoading(true);
    const params = new URLSearchParams({
      page: page.toString(),
      limit: '5',
      ...(debouncedSearch ? { q: debouncedSearch } : {})
    });

    Promise.all([
      api.get(`/patients?${params.toString()}`).catch(() => null),
      api.get('/team').catch(() => null),
    ])
      .then(([patientRes, teamRes]) => {
        const resData = patientRes?.data || patientRes;
        const patientData = resData?.data || (Array.isArray(resData) ? resData : []);
        const meta = resData?.meta;
        
        setPatients(patientData);
        if (meta) {
          setTotalPages(meta.lastPage || 1);
          setTotalRecords(meta.total || 0);
        } else {
          setTotalPages(1);
          setTotalRecords(patientData.length);
        }

        const teamData = Array.isArray(teamRes) ? teamRes : teamRes?.data || [];
        const activeTherapists = teamData.filter((t: any) =>
          (t.role === 'physiotherapist' || t.role === 'clinic_admin') && t.active !== false
        );
        setTherapists(activeTherapists);
      })
      .catch(() => {
        setPatients([]);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadInitialData();
  }, [page, debouncedSearch]);



  // Calculate age from birthdate ISO string
  const calculateAge = (birthdate?: string) => {
    if (!birthdate) return null;
    const birth = new Date(birthdate);
    if (isNaN(birth.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  // Format date helper (safe against UTC timezone shift)
  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'Não informada';
    try {
      const clean = String(dateStr).split('T')[0];
      const parts = clean.split('-');
      if (parts.length === 3 && parts[0].length === 4) {
        return `${parts[2].padStart(2, '0')}/${parts[1].padStart(2, '0')}/${parts[0]}`;
      }
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('pt-BR');
    } catch {
      return dateStr;
    }
  };

  const openDetailsModal = (id: number | string) => {
    setDetailsModalOpen(true);
    setLoadingDetails(true);
    setDetailedPatient(null);
    setDetailsTab('personal');
    setModalEnablePlan(false);

    const todayStr = new Date().toISOString().split('T')[0];
    setModalStartDate(todayStr);

    Promise.all([
      api.get(`/patients/${id}`).catch(() => null),
      api.get('/form-templates').catch(() => null),
      api.get('/team').catch(() => null)
    ])
      .then(([res, templateRes, teamRes]) => {
        const templateData = Array.isArray(templateRes) ? templateRes : templateRes?.data || [];
        setTemplates(templateData);

        let activeTherapists: any[] = therapists;
        if (teamRes) {
          const teamData = Array.isArray(teamRes) ? teamRes : teamRes?.data || [];
          activeTherapists = teamData.filter((t: any) =>
            (t.role === 'physiotherapist' || t.role === 'clinic_admin') && t.active !== false
          );
          setTherapists(activeTherapists);
        }

        const data = res?.data || (res?.id ? res : null);
        if (data) {
          setDetailedPatient(data);
          setModalPlanUserId(data.userId || data.user_id || (activeTherapists[0]?.id ?? ''));
        } else {
          const localPatient = patients.find((p) => String(p.id) === String(id));
          if (localPatient) {
            setDetailedPatient(localPatient);
            setModalPlanUserId(localPatient.userId || (activeTherapists[0]?.id ?? ''));
          } else {
            setDetailedPatient(null);
          }
        }
      })
      .catch(() => {
        const localPatient = patients.find((p) => String(p.id) === String(id));
        if (localPatient) {
          setDetailedPatient(localPatient);
        } else {
          setDetailedPatient(null);
        }
      })
      .finally(() => setLoadingDetails(false));
  };

  const isModalNameValid = Boolean((detailedPatient?.name || detailedPatient?.fullName || '').trim());
  const isModalCpfValid = (detailedPatient?.cpf || '').replace(/\D/g, '').length === 11;
  const isModalPhoneValid = (detailedPatient?.phone || '').replace(/\D/g, '').length >= 10;
  const isModalPatientValid = Boolean(detailedPatient) && isModalNameValid && isModalCpfValid && isModalPhoneValid;

  const isEditNameValid = Boolean(editForm.name.trim());
  const isEditCpfValid = editForm.cpf.replace(/\D/g, '').length === 11;
  const isEditPhoneValid = editForm.phone.replace(/\D/g, '').length >= 10;
  const isEditFormValid = isEditNameValid && isEditCpfValid && isEditPhoneValid;

  // Save changes made inside live details modal
  const handleSaveModalPatient = async () => {
    if (!detailedPatient) return;

    if (!isModalPatientValid) {
      toast({
        title: 'Campos obrigatórios incompletos',
        description: !isModalNameValid
          ? 'Informe o nome completo do paciente.'
          : !isModalCpfValid
          ? 'Informe um CPF válido com 11 dígitos.'
          : 'Informe um telefone/WhatsApp válido.',
        type: 'error',
      });
      return;
    }

    setSavingDetails(true);

    const patientName = detailedPatient.name || detailedPatient.fullName || '';
    const rawTemplateId = detailedPatient.templateId ?? detailedPatient.template_id ?? detailedPatient.template?.id;
    const parsedTemplateId = rawTemplateId ? Number(rawTemplateId) : null;
    const rawUserId = detailedPatient.userId ?? detailedPatient.user_id ?? detailedPatient.user?.id;
    const parsedUserId = rawUserId ? Number(rawUserId) : null;
    const selectedTherapist = therapists.find((t) => String(t.id) === String(parsedUserId));

    const payload = {
      name: patientName.trim(),
      fullName: patientName.trim(),
      cpf: (detailedPatient.cpf || '').trim(),
      phone: (detailedPatient.phone || '').trim(),
      email: (detailedPatient.email || '').trim() || null,
      birthdate: detailedPatient.birthdate || detailedPatient.birthDate || null,
      birthDate: detailedPatient.birthdate || detailedPatient.birthDate || null,
      gender: detailedPatient.gender || 'Outro',
      sessionRate: Number(detailedPatient.sessionRate || detailedPatient.session_rate || 0),
      session_rate: Number(detailedPatient.sessionRate || detailedPatient.session_rate || 0),
      maritalStatus: detailedPatient.maritalStatus || detailedPatient.marital_status || 'Solteiro(a)',
      marital_status: detailedPatient.maritalStatus || detailedPatient.marital_status || 'Solteiro(a)',
      emergencyContact: (detailedPatient.emergencyContact || detailedPatient.emergency_contact || '').trim() || null,
      emergency_contact: (detailedPatient.emergencyContact || detailedPatient.emergency_contact || '').trim() || null,
      userId: parsedUserId,
      user_id: parsedUserId,
      templateId: parsedTemplateId,
      template_id: parsedTemplateId,
      notes: (detailedPatient.notes || '').trim() || null,
    };

    try {
      await api.put(`/patients/${detailedPatient.id}`, payload);

      const selectedTemp = templates.find((t) => String(t.id) === String(payload.templateId));

      setPatients((prev) =>
        prev.map((p) =>
          String(p.id) === String(detailedPatient.id)
            ? {
                ...p,
                name: payload.name,
                fullName: payload.name,
                cpf: payload.cpf,
                phone: payload.phone,
                email: payload.email || undefined,
                sessionRate: payload.sessionRate,
                session_rate: payload.session_rate,
                userId: payload.userId,
                user_id: payload.userId,
                user: selectedTherapist
                  ? { id: selectedTherapist.id, fullName: selectedTherapist.fullName || selectedTherapist.name, email: selectedTherapist.email }
                  : (payload.userId ? p.user : null),
                templateId: payload.templateId,
                template_id: payload.templateId,
                template: selectedTemp ? { id: selectedTemp.id, title: selectedTemp.title } : null,
              }
            : p
        )
      );

      toast({
        title: 'Dados Atualizados com Sucesso!',
        description: `As informações de ${payload.name} foram salvas.`,
        type: 'success',
      });
    } catch (err: any) {
      const serverErr = err?.response?.data?.error || err?.message || 'Não foi possível atualizar o cadastro.';
      toast({
        title: 'Erro ao Salvar',
        description: serverErr,
        type: 'error',
      });
    } finally {
      setSavingDetails(false);
    }
  };

  // 2. OPEN EDIT MODAL -> Calls GET /patients/:id, GET /form-templates, and GET /team to fetch full info for editing
  const openEditModal = (id: number | string) => {
    setEditingPatientId(id);
    setEditModalOpen(true);
    setLoadingEdit(true);

    Promise.all([
      api.get(`/patients/${id}`).catch(() => null),
      api.get('/form-templates').catch(() => null),
      api.get('/team').catch(() => null)
    ])
      .then(([res, templateRes, teamRes]) => {
        const templateData = Array.isArray(templateRes) ? templateRes : templateRes?.data || [];
        setTemplates(templateData);

        if (teamRes) {
          const teamData = Array.isArray(teamRes) ? teamRes : teamRes?.data || [];
          const activeTherapists = teamData.filter((t: any) =>
            (t.role === 'physiotherapist' || t.role === 'clinic_admin') && t.active !== false
          );
          setTherapists(activeTherapists);
        }

        const data = res?.data || res || {};
        const found = patients.find((p) => String(p.id) === String(id));
        setEditForm({
          name: data.name || data.fullName || found?.name || found?.fullName || '',
          cpf: data.cpf || found?.cpf || '',
          phone: data.phone || found?.phone || '',
          email: data.email || found?.email || '',
          birthdate: data.birthdate || data.birthDate || '',
          gender: data.gender || 'Outro',
          userId: data.userId ?? data.user_id ?? data.user?.id ?? found?.userId ?? found?.user_id ?? found?.user?.id ?? '',
          templateId: data.templateId || data.template?.id || found?.templateId || found?.template?.id || '',
          notes: data.notes || '',
        });
      })
      .finally(() => setLoadingEdit(false));
  };

  // Save patient edits via PUT /patients/:id
  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPatientId) return;

    if (!isEditFormValid) {
      toast({
        title: 'Campos obrigatórios incompletos',
        description: !isEditNameValid
          ? 'Informe o nome completo do paciente.'
          : !isEditCpfValid
          ? 'Informe um CPF válido com 11 dígitos.'
          : 'Informe um telefone válido.',
        type: 'error',
      });
      return;
    }

    setSavingEdit(true);
    const parsedEditTempId = editForm.templateId ? Number(editForm.templateId) : null;
    const parsedEditUserId = editForm.userId ? Number(editForm.userId) : null;
    const selectedTherapist = therapists.find((t) => String(t.id) === String(parsedEditUserId));

    const payload = {
      name: editForm.name.trim(),
      cpf: editForm.cpf.trim(),
      phone: editForm.phone.trim(),
      email: editForm.email.trim() || null,
      birthdate: editForm.birthdate || null,
      gender: editForm.gender,
      userId: parsedEditUserId,
      user_id: parsedEditUserId,
      templateId: parsedEditTempId,
      template_id: parsedEditTempId,
      notes: editForm.notes.trim() || null,
    };

    const selectedTemp = templates.find((t) => String(t.id) === String(editForm.templateId));

    api
      .put(`/patients/${editingPatientId}`, payload)
      .then(() => {
        // Update local list
        setPatients(
          patients.map((p) =>
            String(p.id) === String(editingPatientId)
              ? {
                  ...p,
                  name: payload.name,
                  fullName: payload.name,
                  cpf: payload.cpf,
                  phone: payload.phone,
                  email: payload.email || undefined,
                  userId: payload.userId,
                  user_id: payload.userId,
                  user: selectedTherapist
                    ? { id: selectedTherapist.id, fullName: selectedTherapist.fullName || selectedTherapist.name, email: selectedTherapist.email }
                    : (payload.userId ? p.user : null),
                  templateId: payload.templateId,
                  template_id: payload.templateId,
                  template: selectedTemp ? { id: selectedTemp.id, title: selectedTemp.title } : null,
                }
              : p
          )
        );

        toast({
          title: 'Paciente Atualizado!',
          description: `Os dados de ${payload.name} foram salvos com sucesso.`,
          type: 'success',
        });
        setEditModalOpen(false);
      })
      .catch((err: any) => {
        const serverErr = err?.response?.data?.error || err?.message || 'Erro ao atualizar dados do paciente.';
        toast({
          title: 'Erro ao Salvar',
          description: serverErr,
          type: 'error',
        });
      })
      .finally(() => {
        setSavingEdit(false);
      });
  };

  // 3. OPEN DELETE MODAL
  const openDeleteModal = (patient: EssentialPatient) => {
    setDeletingPatient(patient);
    setDeleteModalOpen(true);
  };

  // Confirm Delete via DELETE /patients/:id
  const handleConfirmDelete = () => {
    if (!deletingPatient) return;
    setDeleting(true);

    api
      .delete(`/patients/${deletingPatient.id}`)
      .catch(() => {})
      .finally(() => {
        setDeleting(false);
        setPatients(patients.filter((p) => String(p.id) !== String(deletingPatient.id)));
        toast({
          title: 'Paciente Removido',
          description: `O paciente "${deletingPatient.name || deletingPatient.fullName}" foi excluído.`,
          type: 'info',
        });
        setDeleteModalOpen(false);
      });
  };

  return (
    <>
      <Header
        title="Gestão de Pacientes"
        subtitle="Consulte, filtre e gerencie a lista de pacientes da clínica"
      />

      <main className="flex-1 p-3.5 sm:p-6 md:p-8 pb-8 lg:pb-20 space-y-4 sm:space-y-6 overflow-y-auto max-w-full">
        {/* Control Bar: Search & New Patient Action */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3 bg-white dark:bg-slate-900 p-3.5 sm:p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="relative w-full sm:w-80 md:w-96" data-tour="patients-search">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome ou telefone..."
              className="w-full h-9 bg-slate-50/80 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-700/80 rounded-lg pl-10 pr-4 py-1.5 text-[13px] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 transition-all"
            />
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium hidden md:inline-block">
              Total: <strong className="text-slate-800 dark:text-slate-200 font-mono">{totalRecords}</strong> pacientes
            </span>
            <Link
              href="/pacientes/new"
              data-tour="patients-new-btn"
              prefetch={false}
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 min-h-[40px] sm:h-9 bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white px-4 rounded-lg font-semibold text-[13px] shadow-2xs transition-all shrink-0"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Cadastrar Paciente</span>
            </Link>
          </div>
        </div>

        {/* Patients Interactive Table */}
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center text-slate-500 space-y-3">
            <Loader2 className="w-9 h-9 animate-spin text-blue-600" />
            <p className="text-xs font-semibold text-slate-400">Carregando lista essencial de pacientes...</p>
          </div>
        ) : patients.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 sm:p-12 text-center space-y-3 shadow-xs">
            <Users className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto" />
            <h3 className="text-lg font-bold text-slate-700 dark:text-slate-100">Nenhum paciente encontrado</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">Tente buscar por outro termo ou cadastre um novo paciente.</p>
          </div>
        ) : (
          <div data-tour="patients-table" className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <>
              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-300 font-bold uppercase tracking-wider">
                      <th className="py-3.5 px-4 sm:px-6">Paciente</th>
                      <th className="py-3.5 px-4">Fisioterapeuta</th>
                      <th className="py-3.5 px-4">Contato</th>
                      <th className="py-3.5 px-4 hidden lg:table-cell">Cadastro</th>
                      <th className="py-3.5 px-4 text-center">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {patients.map((patient, idx) => {
                      const patientName = patient.name || patient.fullName || 'Paciente sem Nome';
                      const initial = patientName.charAt(0).toUpperCase();

                      return (
                        <motion.tr
                          key={patient.id}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.15, delay: idx * 0.03 }}
                          className="hover:bg-blue-50/40 dark:hover:bg-slate-800/50 transition-colors group"
                        >
                          {/* Paciente Column */}
                          <td className="py-3.5 px-4 sm:px-6">
                            <div className="flex items-center space-x-3 min-w-0">
                              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-bold flex items-center justify-center text-xs shadow-xs shrink-0">
                                {initial}
                              </div>
                              <div className="min-w-0">
                                <p className="font-bold text-slate-800 dark:text-slate-100 text-sm truncate group-hover:text-blue-600 dark:group-hover:text-cyan-400 transition-colors">
                                  {patientName}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Fisioterapeuta Column */}
                          <td className="py-3.5 px-4 text-slate-700 dark:text-slate-200 whitespace-nowrap">
                            <div className="flex items-center space-x-1.5">
                              <User className="w-3.5 h-3.5 text-blue-500 dark:text-cyan-400 shrink-0" />
                              <span className="font-medium text-xs">
                                {patient.user?.fullName || patient.user?.name || 'Não vinculado'}
                              </span>
                            </div>
                          </td>

                          {/* Contato Column */}
                          <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            <div className="flex items-center space-x-1.5">
                              <Phone className="w-3.5 h-3.5 text-slate-400 dark:text-slate-400 shrink-0" />
                              <span className="font-mono">{patient.phone || '—'}</span>
                            </div>
                          </td>

                          {/* Cadastro Date Column */}
                          <td className="py-3.5 px-4 text-slate-500 dark:text-slate-300 whitespace-nowrap hidden lg:table-cell font-mono">
                            {formatDate(patient.createdAt)}
                          </td>

                          {/* Action Buttons Column */}
                          <td className="py-3.5 px-4 text-center whitespace-nowrap">
                            <div className="inline-flex items-center justify-center space-x-1.5">
                              {/* 1. Visualizar / Detalhes (Opens Modal GET /patients/:id) */}
                              <button
                                onClick={() => openDetailsModal(patient.id)}
                                className="p-2 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-cyan-400 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-xl transition-all border border-transparent hover:border-blue-200 dark:hover:border-slate-700 cursor-pointer"
                                title="Visualizar Informações Detalhadas"
                              >
                                <Eye className="w-4 h-4" />
                              </button>

                              {/* 2. Excluir Paciente Button */}
                              <button
                                onClick={() => openDeleteModal(patient)}
                                className="p-2 text-slate-500 dark:text-slate-300 hover:text-red-600 dark:hover:text-rose-400 hover:bg-red-50 dark:hover:bg-rose-950/40 rounded-xl transition-all border border-transparent hover:border-red-200 dark:hover:border-rose-800/50 cursor-pointer"
                                title="Excluir Paciente"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards View */}
              <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
                {patients.map((patient, idx) => {
                  const patientName = patient.name || patient.fullName || 'Paciente sem Nome';
                  const initial = patientName.charAt(0).toUpperCase();

                  return (
                    <motion.div
                      key={patient.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.15, delay: Math.min(idx * 0.03, 0.2) }}
                      className="p-3.5 sm:p-4 flex flex-col space-y-3 bg-white dark:bg-slate-900"
                    >
                      <button
                        type="button"
                        onClick={() => openDetailsModal(patient.id)}
                        className="w-full text-left flex items-center space-x-3 cursor-pointer active:opacity-80 transition-opacity"
                      >
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-bold flex items-center justify-center text-sm shadow-xs shrink-0">
                          {initial}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-slate-900 dark:text-slate-100 text-sm truncate">{patientName}</p>
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-0.5">
                            <p className="text-[11px] text-slate-500 dark:text-slate-300 flex items-center space-x-1">
                              <Phone className="w-3 h-3 text-slate-400" />
                              <span className="font-mono">{patient.phone || 'S/ telefone'}</span>
                            </p>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center space-x-1 truncate max-w-[150px]">
                              <User className="w-3 h-3 text-blue-500 dark:text-cyan-400 shrink-0" />
                              <span className="truncate">{patient.user?.fullName || patient.user?.name || 'Clínica'}</span>
                            </span>
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                        <button
                          type="button"
                          onClick={() => openDetailsModal(patient.id)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-cyan-400 border border-blue-200/70 dark:border-blue-800/70 text-xs font-semibold active:scale-[0.98] transition-all cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Ver ficha e agenda</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openDeleteModal(patient)}
                          aria-label="Excluir paciente"
                          className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60 active:scale-95 transition-all cursor-pointer shrink-0"
                          title="Excluir"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </>

            {totalPages > 1 && (
              <div className="flex items-center justify-between sm:justify-center gap-2 px-4 py-3.5 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="h-9 sm:h-8 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 disabled:opacity-40 font-medium text-xs hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-95 transition-all cursor-pointer"
                >
                  Anterior
                </button>
                <span className="text-xs font-mono font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                  {page} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="h-9 sm:h-8 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 disabled:opacity-40 font-medium text-xs hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-95 transition-all cursor-pointer"
                >
                  Próxima
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* ========================================================================= */}
      {/* 1. MODAL DE DETALHES COMPLETOS DO PACIENTE (Bate na rota GET /patients/:id) */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {detailsModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 overflow-clip">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
              onClick={() => setDetailsModalOpen(false)}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 8 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="relative z-10 bg-white dark:bg-slate-900 rounded-none sm:rounded-2xl border-0 sm:border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-[100vw] sm:max-w-4xl min-w-0 h-full sm:h-auto max-h-[100dvh] sm:max-h-[92dvh] flex flex-col overflow-clip"
            >
              {/* Modal Header */}
              <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 bg-white dark:bg-slate-900">
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-100 dark:bg-blue-950/70 text-blue-700 dark:text-cyan-400 flex items-center justify-center font-bold shrink-0">
                    <User className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm sm:text-lg leading-tight truncate">
                      Prontuário & Edição do Paciente
                    </h3>
                    <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                      Edite informações pessoais, financeiro e agenda
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setDetailsModalOpen(false)}
                  aria-label="Fechar modal"
                  className="w-10 h-10 sm:w-9 sm:h-9 inline-flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain p-4 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-5">
              {loadingDetails ? (
                <div className="py-16 flex flex-col items-center justify-center space-y-3 text-slate-500">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                  <p className="text-xs font-semibold text-slate-400">Buscando dados completos na API...</p>
                </div>
              ) : detailedPatient ? (
                <div className="space-y-5 text-xs">
                  {/* Patient Primary Header Banner */}
                  <div className="bg-slate-900 text-white p-5 rounded-2xl shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center space-x-4">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 to-cyan-500 flex items-center justify-center text-xl font-bold text-white shadow-lg border border-blue-400/30 shrink-0">
                        {(detailedPatient.name || detailedPatient.fullName || 'P').charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h4 className="text-lg font-bold text-white">
                          {detailedPatient.name || detailedPatient.fullName}
                        </h4>
                        <div className="flex flex-wrap items-center gap-2 mt-1.5 text-slate-300 text-xs">
                          {detailedPatient.phone && (
                            <span className="font-mono bg-slate-800 px-2.5 py-0.5 rounded-md border border-slate-700">
                              Tel: {detailedPatient.phone}
                            </span>
                          )}
                          <span className="bg-emerald-950 text-emerald-300 px-2.5 py-0.5 rounded-md border border-emerald-800 font-bold flex items-center space-x-1">
                            <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Sessão: {formatCurrency(detailedPatient.sessionRate || detailedPatient.session_rate || 0)}</span>
                          </span>
                          {detailedPatient.gender && (
                            <span className="bg-slate-800 text-blue-300 px-2 py-0.5 rounded-md border border-slate-700">
                              {detailedPatient.gender}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleSaveModalPatient}
                      disabled={savingDetails || !isModalPatientValid}
                      title={!isModalPatientValid ? 'Preencha Nome, CPF (11 dígitos) e Telefone para salvar' : 'Salvar alterações'}
                      className="w-full sm:w-auto min-h-[40px] sm:min-h-0 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed text-white px-4 py-2 rounded-xl font-bold text-xs shadow-md transition-all shrink-0 flex items-center justify-center space-x-2 cursor-pointer"
                    >
                      {savingDetails ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      <span>Salvar alterações</span>
                    </button>
                  </div>

                  {/* Concise Navigation Tabs Bar */}
                  <div className="bg-slate-100 dark:bg-slate-800 p-1 rounded-xl grid grid-cols-3 gap-1 border border-slate-200 dark:border-slate-700">
                    {[
                      { id: 'personal', label: 'Dados Pessoais', shortLabel: 'Pessoais', icon: User },
                      { id: 'financial', label: 'Financeiro', shortLabel: 'Financeiro', icon: DollarSign },
                      { id: 'appointments', label: 'Agenda', shortLabel: 'Agenda', icon: Calendar },
                    ].map((tab) => {
                      const Icon = tab.icon;
                      const isActive = detailsTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setDetailsTab(tab.id as any)}
                          className={`min-h-[38px] px-2 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer whitespace-nowrap ${
                            isActive
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-700/60'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="sm:hidden">{tab.shortLabel}</span>
                          <span className="hidden sm:inline">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Tab 1: Dados Pessoais (Live Editable) */}
                  {detailsTab === 'personal' && (
                    <div className="space-y-4 pt-1">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div className="sm:col-span-2 lg:col-span-1">
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                            Nome completo <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={detailedPatient.name || detailedPatient.fullName || ''}
                            onChange={(e) =>
                              setDetailedPatient({
                                ...detailedPatient,
                                name: e.target.value,
                                fullName: e.target.value,
                              })
                            }
                            className={`w-full h-9 bg-slate-50/80 dark:bg-slate-950/90 border rounded-lg px-3 py-1.5 text-[13px] font-medium text-slate-800 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:outline-none transition-all ${
                              !isModalNameValid
                                ? 'border-rose-500/80 dark:border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/20'
                                : 'border-slate-200 dark:border-slate-700/80 focus:border-blue-500 focus:ring-blue-500/20'
                            }`}
                          />
                          {!isModalNameValid && (
                            <p className="text-[10px] text-rose-500 dark:text-rose-400 mt-1 font-medium">
                              Nome obrigatório
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                            CPF <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            maxLength={14}
                            value={detailedPatient.cpf || ''}
                            onChange={(e) =>
                              setDetailedPatient({
                                ...detailedPatient,
                                cpf: maskCpf(e.target.value),
                              })
                            }
                            placeholder="000.000.000-00"
                            className={`w-full h-9 bg-slate-50/80 dark:bg-slate-950/90 border rounded-lg px-3 py-1.5 text-[13px] font-mono font-medium text-slate-800 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:outline-none transition-all ${
                              !isModalCpfValid
                                ? 'border-rose-500/80 dark:border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/20'
                                : 'border-slate-200 dark:border-slate-700/80 focus:border-blue-500 focus:ring-blue-500/20'
                            }`}
                          />
                          {!isModalCpfValid && (
                            <p className="text-[10px] text-rose-500 dark:text-rose-400 mt-1 font-medium">
                              Informe os 11 dígitos do CPF
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                            Data de nascimento
                          </label>
                          <input
                            type="date"
                            value={detailedPatient.birthdate || detailedPatient.birthDate || ''}
                            onChange={(e) =>
                              setDetailedPatient({
                                ...detailedPatient,
                                birthdate: e.target.value,
                                birthDate: e.target.value,
                              })
                            }
                            className="w-full h-9 bg-slate-50/80 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-1.5 text-[13px] font-medium text-slate-800 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                            Gênero
                          </label>
                          <CustomSelect
                            value={detailedPatient.gender || 'Outro'}
                            onChange={(val) =>
                              setDetailedPatient({
                                ...detailedPatient,
                                gender: String(val),
                              })
                            }
                            options={[
                              { value: 'Feminino', label: 'Feminino' },
                              { value: 'Masculino', label: 'Masculino' },
                              { value: 'Outro', label: 'Outro' },
                            ]}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                            Telefone / WhatsApp <span className="text-rose-500">*</span>
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              required
                              value={detailedPatient.phone || ''}
                              onChange={(e) =>
                                setDetailedPatient({
                                  ...detailedPatient,
                                  phone: formatPhone(e.target.value),
                                })
                              }
                              maxLength={15}
                              placeholder="(11) 99999-9999"
                              className={`w-full h-9 bg-slate-50/80 dark:bg-slate-950/90 border rounded-lg px-3 py-1.5 text-[13px] font-mono font-medium text-slate-800 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:outline-none transition-all ${
                                !isModalPhoneValid
                                  ? 'border-rose-500/80 dark:border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/20'
                                  : 'border-slate-200 dark:border-slate-700/80 focus:border-blue-500 focus:ring-blue-500/20'
                              }`}
                            />
                            {detailedPatient.phone && (
                              <a
                                href={`https://wa.me/55${detailedPatient.phone.replace(/\D/g, '')}`}
                                target="_blank"
                                rel="noreferrer"
                                className="h-9 bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 rounded-lg font-semibold text-xs shrink-0 inline-flex items-center justify-center transition-colors"
                                title="Abrir WhatsApp"
                              >
                                WA
                              </a>
                            )}
                          </div>
                          {!isModalPhoneValid && (
                            <p className="text-[10px] text-rose-500 dark:text-rose-400 mt-1 font-medium">
                              Informe um telefone válido com DDD
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                            Estado civil
                          </label>
                          <CustomSelect
                            value={detailedPatient.maritalStatus || detailedPatient.marital_status || 'Solteiro(a)'}
                            onChange={(val) =>
                              setDetailedPatient({
                                ...detailedPatient,
                                maritalStatus: String(val),
                                marital_status: String(val),
                              })
                            }
                            options={[
                              { value: 'Solteiro(a)', label: 'Solteiro(a)' },
                              { value: 'Casado(a)', label: 'Casado(a)' },
                              { value: 'Divorciado(a)', label: 'Divorciado(a)' },
                              { value: 'Viúvo(a)', label: 'Viúvo(a)' },
                              { value: 'União Estável', label: 'União Estável' },
                            ]}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                            Telefone de emergência
                          </label>
                          <input
                            type="text"
                            value={detailedPatient.emergencyContact || detailedPatient.emergency_contact || ''}
                            onChange={(e) => {
                              const formatted = formatPhone(e.target.value);
                              setDetailedPatient({
                                ...detailedPatient,
                                emergencyContact: formatted,
                                emergency_contact: formatted,
                              });
                            }}
                            maxLength={15}
                            placeholder="(11) 98888-8888"
                            className="w-full h-9 bg-slate-50/80 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-1.5 text-[13px] font-mono font-medium text-slate-800 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                            E-mail
                          </label>
                          <input
                            type="email"
                            value={detailedPatient.email || ''}
                            onChange={(e) =>
                              setDetailedPatient({
                                ...detailedPatient,
                                email: e.target.value,
                              })
                            }
                            placeholder="paciente@email.com"
                            className="w-full h-9 bg-slate-50/80 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-1.5 text-[13px] font-medium text-slate-800 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                            Fisioterapeuta responsável
                          </label>
                          <CustomSelect
                            value={detailedPatient.userId ?? detailedPatient.user_id ?? detailedPatient.user?.id ?? ''}
                            onChange={(val) => {
                              const selected = therapists.find((t) => String(t.id) === String(val));
                              setDetailedPatient({
                                ...detailedPatient,
                                userId: val ? Number(val) : null,
                                user_id: val ? Number(val) : null,
                                user: selected ? { id: selected.id, fullName: selected.fullName || selected.name, email: selected.email } : null,
                              });
                            }}
                            options={[
                              { value: '', label: 'Sem fisioterapeuta vinculado' },
                              ...therapists.map((t) => ({
                                value: t.id,
                                label: t.fullName || t.name || t.email,
                                sublabel: t.crefito ? `CREFITO: ${t.crefito}` : undefined,
                              })),
                            ]}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                            Valor por sessão (R$)
                          </label>
                          <CurrencyInput
                            value={Number(detailedPatient.sessionRate || detailedPatient.session_rate || 0)}
                            onChange={(val) =>
                              setDetailedPatient({
                                ...detailedPatient,
                                sessionRate: val,
                                session_rate: val,
                              })
                            }
                            placeholder="R$ 150,00"
                          />
                        </div>
                      </div>


                    </div>
                  )}


                  {/* Tab 3: Financeiro & Valor por Sessão (Live Editable) */}
                  {detailsTab === 'financial' && (
                    <div className="space-y-4 pt-1">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="bg-emerald-50/80 dark:bg-emerald-950/30 p-5 rounded-xl border border-emerald-200 dark:border-emerald-800/60 space-y-3">
                          <label className="block text-xs font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300">
                            Valor Acordado por Sessão (R$)
                          </label>
                          <CurrencyInput
                            value={detailedPatient.sessionRate || detailedPatient.session_rate || 0}
                            onChange={(val) =>
                              setDetailedPatient({
                                ...detailedPatient,
                                sessionRate: val,
                                session_rate: val,
                              })
                            }
                            placeholder="R$ 150,00"
                          />
                          <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                            Altere o valor acima para atualizar a base de baixa no financeiro.
                          </p>
                        </div>

                        <div className="bg-blue-50/80 dark:bg-blue-950/30 p-5 rounded-xl border border-blue-200 dark:border-blue-800/60 space-y-2">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-blue-800 dark:text-blue-300">Resumo de Sessões e Faturamento</p>
                          <div className="space-y-1.5 text-slate-800 dark:text-slate-200 text-xs">
                            <p><strong className="text-slate-900 dark:text-white">Total de Agendamentos:</strong> {detailedPatient.appointments?.length || 0} sessões</p>
                            <p><strong className="text-slate-900 dark:text-white">Concluídas / Baixadas:</strong> {detailedPatient.appointments?.filter((a: any) => a.status === 'finalizado').length || 0} sessões</p>
                            <p>
                              <strong className="text-slate-900 dark:text-white">Estimativa Total Tratamento:</strong>{' '}
                              <span className="font-extrabold text-blue-900 dark:text-blue-300 text-sm">
                                {formatCurrency((Number(detailedPatient.sessionRate || detailedPatient.session_rate || 0)) * (detailedPatient.appointments?.length || 0))}
                              </span>
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Tab 4: Agenda de Atendimentos */}
                  {detailsTab === 'appointments' && (() => {
                    const rawApps = detailedPatient.appointments || [];
                    const apps = [...rawApps].sort((a: any, b: any) => {
                      const dateA = a.date ? new Date(a.date).getTime() : 0;
                      const dateB = b.date ? new Date(b.date).getTime() : 0;
                      if (dateA !== dateB) return dateA - dateB;
                      return String(a.startTime || '').localeCompare(String(b.startTime || ''));
                    });
                    const firstApp = apps.length > 0 ? apps[0] : null;
                    const lastApp = apps.length > 0 ? apps[apps.length - 1] : null;
                    const plan = calculatePlanDetails(modalStartDate, modalEndDate, modalSelectedDays);

                    return (
                      <div className="space-y-4 pt-1 text-xs">
                        {/* Emergency Contact Highlight Banner */}
                        <div className="bg-gradient-to-r from-red-50 to-amber-50/80 dark:from-red-950/40 dark:to-slate-900 border-2 border-red-200 dark:border-red-900/60 rounded-xl p-3.5 flex items-center justify-between gap-3 shadow-xs">
                          <div className="flex items-center space-x-3 text-red-900 dark:text-red-200">
                            <div className="w-9 h-9 rounded-xl bg-red-600 text-white flex items-center justify-center font-bold shrink-0 shadow-sm animate-pulse">
                              <Phone className="w-4.5 h-4.5" />
                            </div>
                            <div>
                              <div className="flex items-center space-x-1.5">
                                <span className="font-extrabold text-red-900 dark:text-red-300 text-xs uppercase tracking-wider">Contato de Emergência</span>
                                <span className="bg-red-200 dark:bg-red-900/60 text-red-900 dark:text-red-200 text-[9px] font-black px-1.5 py-0.2 rounded uppercase">Emergência</span>
                              </div>
                              <p className="font-mono font-black text-red-950 dark:text-red-100 text-sm tracking-wide">
                                {detailedPatient.emergencyContact || detailedPatient.emergency_contact || 'Não cadastrado'}
                              </p>
                            </div>
                          </div>

                          {(detailedPatient.emergencyContact || detailedPatient.emergency_contact) && (
                            <a
                              href={`tel:${(detailedPatient.emergencyContact || detailedPatient.emergency_contact || '').replace(/\D/g, '')}`}
                              className="bg-red-600 hover:bg-red-700 text-white font-extrabold px-3.5 py-2 rounded-xl text-xs flex items-center space-x-1.5 shadow-md transition-all shrink-0 cursor-pointer"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              <span>Ligar Emergência</span>
                            </a>
                          )}
                        </div>

                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <h5 className="font-extrabold text-slate-800 dark:text-white text-xs uppercase tracking-wider flex items-center space-x-2">
                            <Calendar className="w-4 h-4 text-blue-500 dark:text-blue-400" />
                            <span>Plano de Atendimento e Datas do Tratamento</span>
                          </h5>
                          <div className="flex items-center space-x-2">
                            <button
                              type="button"
                              onClick={() => setModalEnablePlan(!modalEnablePlan)}
                              className={`px-3.5 py-1.5 rounded-xl font-bold text-xs transition-all flex items-center space-x-1.5 cursor-pointer ${
                                modalEnablePlan
                                  ? 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-700'
                                  : 'bg-blue-600 text-white hover:bg-blue-700 shadow-xs'
                              }`}
                            >
                              <PlusCircle className="w-3.5 h-3.5" />
                              <span>{modalEnablePlan ? 'Fechar Gerador' : 'Gerar / Atualizar Plano'}</span>
                            </button>
                          </div>
                        </div>

                        {/* Interactive Schedule Plan Generator Card */}
                        {modalEnablePlan && (
                          <div className="bg-blue-50/80 dark:bg-slate-800/70 p-4 rounded-xl border border-blue-200 dark:border-slate-700 space-y-4">
                            <div className="flex items-center justify-between border-b border-blue-200/80 dark:border-slate-700 pb-2">
                              <span className="font-bold text-blue-900 dark:text-blue-300 text-xs uppercase tracking-wider">
                                Gerar / Reestruturar Agendamentos Recorrentes
                              </span>
                              <span className="text-[11px] text-blue-700 dark:text-blue-400 font-medium">Defina o período, dias e horários</span>
                            </div>

                            {/* Safe Transition Banner */}
                            <div className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/40 dark:to-orange-950/30 border border-amber-200 dark:border-amber-800/60 p-3 rounded-xl flex items-start space-x-2.5 text-xs text-amber-950 dark:text-amber-200">
                              <span className="text-base shrink-0">🛡️</span>
                              <div className="space-y-0.5">
                                <p className="font-bold text-[11px] uppercase tracking-wide text-amber-900 dark:text-amber-300">Transição Segura de Plano:</p>
                                <p className="text-[11px] leading-relaxed text-amber-900/90 dark:text-amber-200/90">
                                  Atendimentos já <strong>realizados/atendidos</strong> são <strong>100% preservados</strong> no prontuário e financeiro.
                                  Ao definir uma nova data de início (ex: mês que vem), apenas as sessões pendentes futuras a partir dessa data serão readequadas para os novos dias selecionados.
                                </p>
                              </div>
                            </div>

                            {/* 4 Columns Grid */}
                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                              <div>
                                <label className="block font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider mb-1 text-[11px]">
                                  Qtd. por Semana *
                                </label>
                                <CustomSelect
                                  value={plan.weeklyCount || 1}
                                  onChange={(val) => handleModalWeeklyCountChange(Number(val))}
                                  size="sm"
                                  options={[1, 2, 3, 4, 5, 6, 7].map((val) => ({
                                    value: val,
                                    label: `${val}x / sem (~${val * 4}/mês)`,
                                  }))}
                                />
                              </div>

                              <div>
                                <label className="block font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider mb-1 text-[11px]">
                                  Data de Início *
                                </label>
                                <input
                                  type="date"
                                  value={modalStartDate}
                                  onChange={(e) => setModalStartDate(e.target.value)}
                                  className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
                                />
                              </div>

                              <div>
                                <label className="block font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider mb-1 text-[11px]">
                                  Data Final do Tratamento *
                                </label>
                                <input
                                  type="date"
                                  value={modalEndDate}
                                  onChange={(e) => setModalEndDate(e.target.value)}
                                  className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
                                />
                              </div>

                              <div>
                                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                                  Profissional responsável <span className="text-rose-500">*</span>
                                </label>
                                <CustomSelect
                                  value={modalPlanUserId}
                                  onChange={(val) => setModalPlanUserId(String(val))}
                                  size="sm"
                                  placeholder="Selecione o profissional"
                                  options={therapists.map((t: any) => ({
                                    value: String(t.id),
                                    label: t.fullName || t.name || t.email,
                                  }))}
                                />
                              </div>
                            </div>

                            {/* Indicators */}
                            <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-blue-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                              <span>Frequência: <strong className="text-blue-900 dark:text-blue-300">{plan.weeklyCount}x/semana</strong></span>
                              <span>Projeção Mensal: <strong className="text-emerald-900 dark:text-emerald-300">~{plan.monthlyCount} atendimentos/mês</strong></span>
                              <span>Total de Atendimentos: <strong className="text-slate-900 dark:text-white">{plan.totalSessions} sessões geradas</strong></span>
                            </div>

                            {/* Rule Banner */}
                            <div className="bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800/60 p-2.5 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-indigo-900 dark:text-indigo-200">
                              <span className="font-medium flex items-center space-x-1">
                                <span>📌</span>
                                <span><strong>1ª Sessão:</strong> Avaliação Inicial | <strong>1º Atendimento do Mês:</strong> Reavaliação Mensal</span>
                              </span>
                              <span className="text-[10px] bg-indigo-100 dark:bg-indigo-900/70 text-indigo-800 dark:text-indigo-200 font-bold px-2 py-0.5 rounded-full uppercase">Regra do Sistema</span>
                            </div>

                            {/* Weekdays Checkboxes */}
                            <div className="space-y-2">
                              <label className="block font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider text-[11px]">
                                Dias da Semana & Horários Disponíveis *
                              </label>
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {WEEKDAYS.map((day) => {
                                  const dayConfig = modalSelectedDays[day.id] || { enabled: false, startTime: '14:00', endTime: '15:00' };
                                  const isSelected = dayConfig.enabled;

                                  return (
                                    <div
                                      key={day.id}
                                      className={`p-2 rounded-lg border text-xs transition-all space-y-1 ${
                                        isSelected ? 'bg-white dark:bg-slate-900 border-blue-400 dark:border-blue-500' : 'bg-slate-100/70 dark:bg-slate-900/40 border-slate-200 dark:border-slate-700 text-slate-400'
                                      }`}
                                    >
                                      <div
                                        onClick={() => toggleModalDaySelection(day.id)}
                                        className="flex items-center justify-between cursor-pointer select-none"
                                      >
                                        <span className={`font-bold text-[11px] ${isSelected ? 'text-blue-900 dark:text-blue-300' : 'text-slate-500 dark:text-slate-400'}`}>
                                          {day.label}
                                        </span>
                                        <input
                                          type="checkbox"
                                          checked={isSelected}
                                          onChange={() => {}}
                                          className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300 dark:border-slate-600 cursor-pointer"
                                        />
                                      </div>

                                      {isSelected && (
                                        <div className="grid grid-cols-2 gap-1 pt-1 border-t border-slate-100 dark:border-slate-800">
                                          <input
                                            type="time"
                                            value={dayConfig.startTime}
                                            onChange={(e) => updateModalDayTime(day.id, 'startTime', e.target.value)}
                                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded px-1 py-0.5 text-[10px] font-mono font-bold text-slate-800 dark:text-slate-100"
                                          />
                                          <input
                                            type="time"
                                            value={dayConfig.endTime}
                                            onChange={(e) => updateModalDayTime(day.id, 'endTime', e.target.value)}
                                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded px-1 py-0.5 text-[10px] font-mono font-bold text-slate-800 dark:text-slate-100"
                                          />
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="flex justify-end pt-1">
                              <button
                                type="button"
                                disabled={generatingSchedule}
                                onClick={handleGenerateModalSchedule}
                                className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center space-x-2 transition-all disabled:opacity-50 shadow-xs"
                              >
                                {generatingSchedule ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <>
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Lançar {plan.totalSessions} Agendamentos na Agenda</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Date Summary Badges */}
                        {apps.length > 0 && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 dark:bg-slate-800/90 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs shadow-xs">
                            <div>
                              <p className="text-[10px] font-extrabold text-blue-700 dark:text-blue-400 uppercase tracking-wide">Início do Tratamento</p>
                              <p className="font-black text-slate-900 dark:text-white text-base tracking-tight">{formatDate(firstApp?.date)}</p>
                            </div>
                            <div>
                              <p className="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-400 uppercase tracking-wide flex items-center space-x-1.5">
                                <span>Término Previsto</span>
                                <span className="bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 text-[9px] px-1.5 py-0.2 rounded font-mono font-bold">calculado</span>
                              </p>
                              <p className="font-black text-emerald-900 dark:text-emerald-300 text-base tracking-tight">{formatDate(lastApp?.date)}</p>
                            </div>
                          </div>
                        )}

                        {/* Appointments List */}
                        {apps.length > 0 ? (
                          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                            {apps.map((app: any, idx: number) => {
                              const isEditingThis = String(editingAppId) === String(app.id);
                              const statusStyle = getAppointmentStatusStyle(app.status);

                              return (
                                <div
                                  key={app.id || idx}
                                  className={`p-3 rounded-xl border transition-all space-y-2 ${statusStyle.cardClass} ${statusStyle.barClass}`}
                                >
                                  {isEditingThis ? (
                                    <div className="space-y-2.5 bg-white dark:bg-slate-900 p-3 rounded-lg border border-blue-300 dark:border-blue-700">
                                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
                                        <div>
                                          <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">Data</label>
                                          <input
                                            type="date"
                                            value={editingAppForm.date}
                                            onChange={(e) => setEditingAppForm({ ...editingAppForm, date: e.target.value })}
                                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1 font-bold text-slate-800 dark:text-slate-100 text-xs"
                                          />
                                        </div>
                                        <div>
                                          <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">Início</label>
                                          <input
                                            type="time"
                                            value={editingAppForm.startTime}
                                            onChange={(e) => setEditingAppForm({ ...editingAppForm, startTime: e.target.value })}
                                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1 font-mono font-bold text-slate-800 dark:text-slate-100 text-xs"
                                          />
                                        </div>
                                        <div>
                                          <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">Término</label>
                                          <input
                                            type="time"
                                            value={editingAppForm.endTime}
                                            onChange={(e) => setEditingAppForm({ ...editingAppForm, endTime: e.target.value })}
                                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1 font-mono font-bold text-slate-800 dark:text-slate-100 text-xs"
                                          />
                                        </div>
                                        <div>
                                          <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">Profissional</label>
                                          <CustomSelect
                                            value={editingAppForm.userId}
                                            onChange={(val) => setEditingAppForm({ ...editingAppForm, userId: String(val) })}
                                            size="xs"
                                            placeholder="Selecione..."
                                            options={[
                                              { value: '', label: 'Selecione...' },
                                              ...therapists.map((t: any) => ({
                                                value: String(t.id),
                                                label: t.fullName || t.name || t.email,
                                              })),
                                            ]}
                                          />
                                        </div>
                                      </div>

                                      <div className="flex items-center justify-end space-x-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                                        <button
                                          type="button"
                                          onClick={() => setEditingAppId(null)}
                                          className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-[11px] font-bold hover:bg-slate-50 dark:hover:bg-slate-800"
                                        >
                                          Cancelar
                                        </button>
                                        <button
                                          type="button"
                                          disabled={savingAppEdit}
                                          onClick={() => handleSaveAppointmentEdit(app.id)}
                                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1 rounded-lg text-[11px] flex items-center space-x-1 disabled:opacity-50"
                                        >
                                          {savingAppEdit ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                                          <span>Salvar</span>
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="flex items-center justify-between text-xs gap-2">
                                      <div className="flex items-center space-x-3 min-w-0">
                                        <div className={`w-8 h-8 rounded-lg ${statusStyle.iconBg} flex items-center justify-center font-bold shrink-0 shadow-xs`}>
                                          <Clock className="w-4 h-4" />
                                        </div>
                                        <div className="min-w-0">
                                          <div className="flex items-center gap-2 flex-wrap">
                                            <p className="font-extrabold text-slate-900 dark:text-white text-xs truncate">{formatDate(app.date)}</p>
                                            <span className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full border shadow-2xs ${statusStyle.badgeClass}`}>
                                              {statusStyle.label}
                                            </span>
                                          </div>
                                          <p className="text-[11px] text-slate-600 dark:text-slate-300 font-mono font-semibold">
                                            {app.startTime} - {app.endTime} ({app.specialty || 'Atendimento'})
                                          </p>
                                          {(app.professionalName || app.user?.fullName) && (
                                            <p className="text-[10px] font-bold text-blue-700 dark:text-cyan-300 flex items-center gap-1 mt-0.5">
                                              <User className="w-3 h-3 text-blue-600 dark:text-cyan-400 shrink-0" />
                                              <span>Profissional: <strong className="text-blue-900 dark:text-cyan-200">{app.professionalName || app.user?.fullName}</strong></span>
                                            </p>
                                          )}
                                        </div>
                                      </div>

                                      <div className="flex items-center space-x-2 shrink-0">
                                        {/* Status Dropdown */}
                                        <div className="min-w-[140px]">
                                          <CustomSelect
                                            size="sm"
                                            value={apiToUiStatus(app.status)}
                                            onChange={(val) => handleUpdateAppointmentStatus(app.id, String(val))}
                                            options={[
                                              { value: 'Agendado', label: 'Agendado' },
                                              { value: 'Atendido', label: 'Atendido' },
                                              { value: 'Presença confirmada', label: 'Confirmado' },
                                              { value: 'Faltou', label: 'Faltou' },
                                              { value: 'Faltou (com aviso prévio)', label: 'Desmarcou (com aviso)' },
                                              { value: 'Faltou (sem aviso prévio)', label: 'Faltou (sem aviso)' },
                                              { value: 'Não atendido (Sem cobrança)', label: 'Não atendido' },
                                              { value: 'Remarcar', label: 'Remarcar' },
                                            ]}
                                          />
                                        </div>

                                        {/* Edit Button */}
                                        {app.status === 'finalizado' ? (
                                          <span
                                            title="Atendimento já realizado (data e horário protegidos)"
                                            className="p-1.5 rounded-lg border border-slate-300/80 dark:border-slate-700/80 text-slate-400 dark:text-slate-400 bg-slate-100/90 dark:bg-slate-800/90 cursor-not-allowed inline-flex items-center shadow-2xs"
                                          >
                                            <Lock className="w-3.5 h-3.5" />
                                          </span>
                                        ) : (
                                          <button
                                            type="button"
                                            title="Alterar Data, Horário ou Profissional"
                                            onClick={() => {
                                              const formattedDate = app.date ? String(app.date).split('T')[0] : '';
                                              setEditingAppForm({
                                                date: formattedDate,
                                                startTime: app.startTime || '14:00',
                                                endTime: app.endTime || '15:00',
                                                status: app.status || 'pendente',
                                                userId: app.userId || app.user_id || (detailedPatient?.userId ? String(detailedPatient.userId) : ''),
                                              });
                                              setEditingAppId(app.id);
                                            }}
                                            className="p-1.5 rounded-lg border border-slate-300/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors cursor-pointer bg-white dark:bg-slate-800 shadow-2xs"
                                          >
                                            <Edit3 className="w-3.5 h-3.5" />
                                          </button>
                                        )}

                                        {/* Delete Button */}
                                        {app.status === 'finalizado' ? (
                                          <span
                                            title="Atendimento já realizado e protegido contra exclusão"
                                            className="p-1.5 rounded-lg border border-slate-300/80 dark:border-slate-700/80 text-slate-400 dark:text-slate-400 bg-slate-100/90 dark:bg-slate-800/90 cursor-not-allowed inline-flex items-center shadow-2xs"
                                          >
                                            <Lock className="w-3.5 h-3.5" />
                                          </span>
                                        ) : (
                                          <button
                                            type="button"
                                            title="Excluir este agendamento pendente"
                                            onClick={() => openDeleteAppointmentModal(app)}
                                            className="p-1.5 rounded-lg border border-slate-300/80 dark:border-slate-700/80 text-slate-500 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 hover:border-red-300 dark:hover:border-red-800 transition-colors cursor-pointer bg-white dark:bg-slate-800 shadow-2xs"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 italic text-center text-xs">
                            Nenhum atendimento agendado para este paciente.
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Actions Footer */}
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                    <span className="text-[11px] text-slate-400 flex items-center space-x-1">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Cadastrado em {formatDate(detailedPatient.createdAt)}</span>
                    </span>

                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={handleSaveModalPatient}
                        disabled={savingDetails || !isModalPatientValid}
                        title={!isModalPatientValid ? 'Preencha Nome, CPF (11 dígitos) e Telefone para salvar' : 'Salvar alterações'}
                        className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed text-white font-bold px-5 py-2.5 rounded-xl text-xs flex items-center space-x-1.5 shadow-md transition-all cursor-pointer"
                      >
                        {savingDetails ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Save className="w-3.5 h-3.5" />
                        )}
                        <span>Salvar</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDetailsModalOpen(false)}
                        className="bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold px-4 py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
                      >
                        Fechar
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-16 text-center space-y-3">
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100">Não foi possível carregar os dados deste paciente.</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Tente fechar e abrir novamente ou recarregue a página.</p>
                  <button
                    type="button"
                    onClick={() => setDetailsModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                  >
                    Fechar
                  </button>
                </div>
              )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* 2. MODAL DE EDIÇÃO DO PACIENTE (Carrega GET /patients/:id e faz PUT)      */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {editModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
              onClick={() => setEditModalOpen(false)}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="relative z-10 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 w-full max-w-xl space-y-5 max-h-[92vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center space-x-2.5">
                  <Edit3 className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  <h3 className="font-bold text-slate-800 dark:text-slate-100 text-lg">Editar Dados do Paciente</h3>
                </div>
                <button
                  onClick={() => setEditModalOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {loadingEdit ? (
                <div className="py-12 flex justify-center text-slate-500">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                </div>
              ) : (
                <form onSubmit={handleSaveEdit} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Nome completo <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      className="w-full h-9 bg-slate-50/80 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-1.5 text-[13px] text-slate-800 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        CPF <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={editForm.cpf}
                        placeholder="000.000.000-00"
                        onChange={(e) => setEditForm({ ...editForm, cpf: maskCpf(e.target.value) })}
                        className="w-full h-9 bg-slate-50/80 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-1.5 text-[13px] text-slate-800 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none font-mono transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Nascimento
                      </label>
                      <input
                        type="date"
                        value={editForm.birthdate ? editForm.birthdate.split('T')[0] : ''}
                        onChange={(e) => setEditForm({ ...editForm, birthdate: e.target.value })}
                        className="w-full h-9 bg-slate-50/80 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-1.5 text-[13px] text-slate-800 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Gênero
                      </label>
                      <CustomSelect
                        value={editForm.gender}
                        onChange={(val) => setEditForm({ ...editForm, gender: String(val) })}
                        options={[
                          { value: 'Feminino', label: 'Feminino' },
                          { value: 'Masculino', label: 'Masculino' },
                          { value: 'Outro', label: 'Outro' },
                        ]}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Telefone / WhatsApp <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={editForm.phone}
                        placeholder="(11) 99999-9999"
                        onChange={(e) => setEditForm({ ...editForm, phone: maskPhone(e.target.value) })}
                        className="w-full h-9 bg-slate-50/80 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-1.5 text-[13px] text-slate-800 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none font-mono transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        E-mail
                      </label>
                      <input
                        type="email"
                        value={editForm.email}
                        onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                        className="w-full h-9 bg-slate-50/80 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-1.5 text-[13px] text-slate-800 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Fisioterapeuta responsável
                      </label>
                      <CustomSelect
                        value={editForm.userId}
                        onChange={(val) => setEditForm({ ...editForm, userId: String(val) })}
                        placeholder="Sem fisioterapeuta vinculado"
                        options={[
                          { value: '', label: 'Sem fisioterapeuta vinculado' },
                          ...therapists.map((t) => ({
                            value: String(t.id),
                            label: t.fullName || t.name || t.email,
                            sublabel: t.crefito ? `CREFITO: ${t.crefito}` : undefined,
                          })),
                        ]}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Avaliação associada
                      </label>
                      <CustomSelect
                        value={editForm.templateId}
                        onChange={(val) => setEditForm({ ...editForm, templateId: String(val) })}
                        placeholder="Nenhuma avaliação vinculada"
                        options={[
                          { value: '', label: 'Nenhuma avaliação vinculada' },
                          ...templates.map((t) => ({
                            value: String(t.id),
                            label: t.title,
                          })),
                        ]}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Observações clínicas
                    </label>
                    <textarea
                      rows={3}
                      value={editForm.notes}
                      onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                      className="w-full bg-slate-50/80 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-2 text-[13px] text-slate-800 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none resize-none transition-all"
                    />
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditModalOpen(false)}
                      className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[13px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={savingEdit || !isEditFormValid}
                      title={!isEditFormValid ? 'Preencha Nome, CPF (11 dígitos) e Telefone para salvar' : 'Salvar'}
                      className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-45 disabled:cursor-not-allowed text-white text-[13px] font-medium shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {savingEdit ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                      <span>Salvar</span>
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* 3. MODAL DE EXCLUSÃO DE PACIENTE (Bate em DELETE /patients/:id)            */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {deleteModalOpen && deletingPatient && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
              onClick={() => setDeleteModalOpen(false)}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative z-10 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 w-full max-w-md space-y-4"
            >
              <div className="flex items-center space-x-3 text-red-600 dark:text-red-400">
                <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-950/50 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">Excluir Paciente</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Confirmação de exclusão definitiva</p>
                </div>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Tem certeza que deseja excluir o cadastro do paciente{' '}
                <strong className="text-slate-800 dark:text-slate-100 font-bold">{deletingPatient.name || deletingPatient.fullName}</strong>?
                Esta ação removerá o paciente da listagem ativa.
              </p>

              <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-xl p-3 text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">
                <strong>Aviso Legal (LGPD & COFFITO):</strong> Em conformidade com a Resolução COFFITO nº 414/2012 e a Lei Federal nº 13.787/2018, registros de atendimentos e laudos clínicos já emitidos permanecem resguardados pelo prazo regulatório obrigatório de 20 anos para fins de histórico e defesa profissional (Art. 16, I da LGPD).
              </div>

              <div className="pt-2 flex items-center justify-end space-x-3 text-xs">
                <button
                  type="button"
                  onClick={() => setDeleteModalOpen(false)}
                  className="px-4 py-2 font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  disabled={deleting}
                  className="bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-semibold px-5 py-2.5 rounded-xl shadow-xs flex items-center space-x-1.5"
                >
                  {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                  <span>Confirmar Exclusão</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 4. Delete Appointment Confirmation Modal */}
      <AnimatePresence>
        {deleteAppModalOpen && appointmentToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
              onClick={() => {
                setDeleteAppModalOpen(false);
                setAppointmentToDelete(null);
              }}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative z-10 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 w-full max-w-md space-y-4"
            >
              <div className="flex items-center space-x-3 text-red-600 dark:text-red-400">
                <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-950/50 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">Excluir Agendamento</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Confirmação de exclusão do atendimento</p>
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-slate-950 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                <p><strong className="text-slate-900 dark:text-slate-100">Data do Atendimento:</strong> {formatDate(appointmentToDelete.date)}</p>
                <p><strong className="text-slate-900 dark:text-slate-100">Horário:</strong> {appointmentToDelete.startTime} - {appointmentToDelete.endTime}</p>
                <p><strong className="text-slate-900 dark:text-slate-100">Especialidade:</strong> {appointmentToDelete.specialty || 'Atendimento Fisioterapêutico'}</p>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Tem certeza que deseja cancelar e excluir este agendamento? Caso já tenha sido baixado, o registro no financeiro também será ajustado.
              </p>

              <div className="pt-2 flex items-center justify-end space-x-3 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setDeleteAppModalOpen(false);
                    setAppointmentToDelete(null);
                  }}
                  className="px-4 py-2 font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={confirmDeleteAppointment}
                  disabled={deletingAppointment}
                  className="bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-semibold px-5 py-2.5 rounded-xl shadow-xs flex items-center space-x-1.5 cursor-pointer"
                >
                  {deletingAppointment ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                  <span>Sim, Excluir Agendamento</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>


    </>
  );
}
