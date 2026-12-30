'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Sparkles,
  Calendar,
  FileText,
  TrendingUp,
  Download,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Activity,
  User,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Copy,
  Check,
  PenTool,
  RotateCcw,
} from 'lucide-react';
import { api } from '@/lib/api';
import { PatientItem } from '@/lib/clinical-report-engine';
import {
  generateEvolutionReportPdf,
  sanitizeForPdf,
  EvolutionChartPoint,
  EvolutionSessionItem,
} from '@/lib/pdf-report-generator';
import { CustomSelect } from '@/components/custom-select';
import { useAuth } from '@/context/auth-context';

interface EvolutionReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  patient?: PatientItem | null;
  patientsList?: PatientItem[];
}

type PeriodOption = '7d' | '15d' | '30d' | '60d' | '90d' | 'all' | 'custom';
type AiTone = 'clinical' | 'patient_friendly' | 'goals';

export function stripHtml(html?: string | null): string {
  return sanitizeForPdf(html, 0);
}

export function EvolutionReportModal({
  isOpen,
  onClose,
  patient: initialPatient,
  patientsList = [],
}: EvolutionReportModalProps) {
  const { user: authUser } = useAuth();

  // State for selected patient
  const [selectedPatient, setSelectedPatient] = useState<PatientItem | null>(initialPatient || null);

  // Period state (default: last 30 days)
  const defaultDates = useMemo(() => {
    const today = new Date();
    const endStr = today.toISOString().split('T')[0];
    const start = new Date(today);
    start.setDate(today.getDate() - 30);
    const startStr = start.toISOString().split('T')[0];
    return { startStr, endStr };
  }, []);

  const [startDate, setStartDate] = useState(defaultDates.startStr);
  const [endDate, setEndDate] = useState(defaultDates.endStr);

  // AI tone
  const [tone, setTone] = useState<AiTone>('clinical');

  // Professional Identification (Physiotherapist name and CREFITO)
  const [professionalName, setProfessionalName] = useState('');
  const [professionalCrefito, setProfessionalCrefito] = useState('');

  // Data fetching & AI state
  const [loadingData, setLoadingData] = useState(false);
  const [loadingAi, setLoadingAi] = useState(false);
  const [sessions, setSessions] = useState<EvolutionSessionItem[]>([]);
  const [sessionsPage, setSessionsPage] = useState(1);
  const SESSIONS_PER_PAGE = 3;

  const totalSessionsPages = Math.ceil(sessions.length / SESSIONS_PER_PAGE) || 1;
  const paginatedSessions = useMemo(() => {
    const start = (sessionsPage - 1) * SESSIONS_PER_PAGE;
    return sessions.slice(start, start + SESSIONS_PER_PAGE);
  }, [sessions, sessionsPage]);
  
  // AI results
  const [aiSummary, setAiSummary] = useState('');
  const [aiGains, setAiGains] = useState<string[]>([]);
  const [aiAlerts, setAiAlerts] = useState<string[]>([]);
  const [aiNextSteps, setAiNextSteps] = useState<string[]>([]);
  const [chartData, setChartData] = useState<EvolutionChartPoint[]>([]);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [copied, setCopied] = useState(false);

  // Digital Signature State
  const [signatureModalOpen, setSignatureModalOpen] = useState(false);
  const [signatureImage, setSignatureImage] = useState<string | null>(null);
  const [signatureDate, setSignatureDate] = useState<string | null>(null);
  const [rememberSignature, setRememberSignature] = useState(true);

  // Canvas Drawing State
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);

  // Load saved signature from localStorage strictly scoped to the current professional
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const cleanName = professionalName.trim().toLowerCase().replace(/\s+/g, '_');
    if (!cleanName) {
      setSignatureImage(null);
      setSignatureDate(null);
      return;
    }
    const key = `fisiomovie_signature_${cleanName}`;
    const saved = localStorage.getItem(key);
    if (saved) {
      setSignatureImage(saved);
      const savedDate = localStorage.getItem(`${key}_date`);
      setSignatureDate(savedDate || new Date().toLocaleString('pt-BR'));
    } else {
      setSignatureImage(null);
      setSignatureDate(null);
    }
  }, [professionalName]);

  // Canvas setup with retina/high-DPI crisp resolution
  const setupCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    ctx.strokeStyle = '#1e3a8a'; // Ink dark blue
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    setHasDrawn(false);
  };

  useEffect(() => {
    if (signatureModalOpen) {
      const timer = setTimeout(() => {
        setupCanvas();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [signatureModalOpen]);

  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    if ('touches' in e) {
      const touch = e.touches[0];
      return {
        x: touch.clientX - rect.left,
        y: touch.clientY - rect.top,
      };
    } else {
      return {
        x: (e as React.MouseEvent).clientX - rect.left,
        y: (e as React.MouseEvent).clientY - rect.top,
      };
    }
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCanvasCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCanvasCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasDrawn(true);
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.closePath();
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setupCanvas();
    setHasDrawn(false);
  };

  const executePdfExport = (sigImg?: string | null, sigDate?: string | null) => {
    if (!selectedPatient) return;
    generateEvolutionReportPdf({
      patient: selectedPatient,
      periodLabel: dateRange.label,
      startDate: dateRange.startDate,
      endDate: dateRange.endDate,
      summary: aiSummary,
      gains: aiGains,
      alerts: aiAlerts,
      nextSteps: aiNextSteps,
      chartData,
      sessions,
      tone,
      professionalName: professionalName.trim() || undefined,
      professionalCrefito: professionalCrefito.trim() || undefined,
      signatureImage: (sigImg !== undefined ? sigImg : signatureImage) || undefined,
      signatureDate: (sigDate !== undefined ? sigDate : signatureDate) || undefined,
    });
  };

  const handleSaveSignatureAndExport = () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasDrawn) return;

    const dataUrl = canvas.toDataURL('image/png');
    const nowStr = new Date().toLocaleString('pt-BR');
    setSignatureImage(dataUrl);
    setSignatureDate(nowStr);

    if (rememberSignature) {
      try {
        const cleanName = professionalName.trim().toLowerCase().replace(/\s+/g, '_');
        if (cleanName) {
          const key = `fisiomovie_signature_${cleanName}`;
          localStorage.setItem(key, dataUrl);
          localStorage.setItem(`${key}_date`, nowStr);
        }
      } catch (err) {
        console.warn('Não foi possível salvar assinatura no localStorage:', err);
      }
    }

    setSignatureModalOpen(false);
    executePdfExport(dataUrl, nowStr);
  };

  // Sync initial patient & professional
  useEffect(() => {
    if (initialPatient) {
      setSelectedPatient(initialPatient);
    } else if (patientsList.length > 0 && !selectedPatient) {
      setSelectedPatient(patientsList[0]);
    }
  }, [initialPatient, patientsList]);

  // Sync physiotherapist information
  useEffect(() => {
    const patientUser = selectedPatient?.user;
    const initialName =
      selectedPatient?.professionalName ||
      patientUser?.fullName ||
      (patientUser as any)?.name ||
      authUser?.fullName ||
      authUser?.name ||
      '';
    const initialCrefito =
      selectedPatient?.professionalCrefito ||
      patientUser?.crefito ||
      authUser?.crefito ||
      '';

    if (initialName) setProfessionalName(initialName);
    if (initialCrefito) setProfessionalCrefito(initialCrefito);
  }, [selectedPatient, authUser]);

  // Compute period label
  const dateRange = useMemo(() => {
    const formatPt = (d: string) => (d ? d.split('-').reverse().join('/') : '');
    const label = startDate && endDate ? `${formatPt(startDate)} a ${formatPt(endDate)}` : 'Período Completo';
    return {
      startDate,
      endDate,
      label,
    };
  }, [startDate, endDate]);

  // Fetch patient evolutions / appointments
  const fetchEvolutionsAndGenerate = async () => {
    if (!selectedPatient) return;

    setLoadingData(true);
    setLoadingAi(true);
    setHasGenerated(false);

    try {
      // 1. Fetch appointments/evolutions
      const evolutionsRes = await api.get(`/patients/${selectedPatient.id}/evolutions?limit=100`).catch(() => null);

      // 2. Fetch form-records (evaluations/body map)
      const formParams = new URLSearchParams();
      if (dateRange.startDate) formParams.set('startDate', dateRange.startDate);
      if (dateRange.endDate) formParams.set('endDate', dateRange.endDate);
      const formQuery = formParams.toString() ? `?${formParams.toString()}` : '';

      const formRecordsRes = await api.get(`/patients/${selectedPatient.id}/form-records${formQuery}`).catch(() => null);

      const rawEvolutions = evolutionsRes?.data?.data || evolutionsRes?.data || [];
      const rawFormRecords = formRecordsRes?.data?.data || formRecordsRes?.data || [];
      const patientData = evolutionsRes?.data?.patient || evolutionsRes?.patient;

      // Automatically capture assigned professional from patient response if available
      if (patientData?.professionalName) {
        setProfessionalName(patientData.professionalName);
      }
      if (patientData?.professionalCrefito) {
        setProfessionalCrefito(patientData.professionalCrefito);
      }

      // Combine and filter within date range
      const collectedSessions: EvolutionSessionItem[] = [];

      (Array.isArray(rawEvolutions) ? rawEvolutions : []).forEach((ev: any) => {
        const evDate = ev.date || (ev.createdAt ? ev.createdAt.split('T')[0] : '');
        if (!evDate) return;

        // Date range filter
        if (dateRange.startDate && evDate < dateRange.startDate) return;
        if (dateRange.endDate && evDate > dateRange.endDate) return;

        collectedSessions.push({
          id: ev.id,
          date: evDate,
          notes: stripHtml(ev.notes || ''),
          painScale: ev.painScale ?? undefined,
          specialty: ev.specialty || 'Fisioterapia',
          professionalName: ev.professionalName || ev.user?.fullName || ev.user?.full_name,
          professionalCrefito: ev.professionalCrefito || ev.user?.crefito,
        });
      });

      (Array.isArray(rawFormRecords) ? rawFormRecords : []).forEach((fr: any) => {
        const frDate = fr.recordDate || (fr.createdAt ? fr.createdAt.split('T')[0] : '');
        if (!frDate) return;

        if (dateRange.startDate && frDate < dateRange.startDate) return;
        if (dateRange.endDate && frDate > dateRange.endDate) return;

        let painScale: number | undefined = undefined;
        if (fr.answers?.painScale !== undefined) painScale = Number(fr.answers.painScale);
        if (fr.answers?.eva !== undefined) painScale = Number(fr.answers.eva);

        collectedSessions.push({
          id: `fr_${fr.id}`,
          date: frDate,
          notes: stripHtml(fr.notes || fr.template?.title || 'Avaliação Clínica'),
          painScale,
          specialty: 'Avaliação',
          professionalName: fr.user?.fullName || fr.user?.full_name,
          professionalCrefito: fr.user?.crefito,
        });
      });

      // Sort chronologically (oldest to newest)
      collectedSessions.sort((a, b) => (a.date > b.date ? 1 : -1));

      // Remove exact duplicate timestamps
      const uniqueSessions = collectedSessions.filter(
        (s, idx, arr) => idx === 0 || s.date !== arr[idx - 1].date || s.notes !== arr[idx - 1].notes
      );

      setSessions(uniqueSessions);
      setSessionsPage(1);

      // Check if any session has professional name/crefito to fallback
      const foundSessionWithProf = uniqueSessions.find((s) => s.professionalName);
      if (foundSessionWithProf) {
        setProfessionalName((prev) => prev || foundSessionWithProf.professionalName || '');
        if (foundSessionWithProf.professionalCrefito) {
          setProfessionalCrefito((prev) => prev || foundSessionWithProf.professionalCrefito || '');
        }
      }

      // 3. Request AI Evolution Analysis with token-optimized payload
      const aiRes = await api.post(`/patients/${selectedPatient.id}/evolution-ai-report`, {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        periodLabel: dateRange.label,
        tone,
        patientName: selectedPatient.name,
        sessions: uniqueSessions.map((s) => ({
          date: s.date,
          notes: s.notes,
          painScale: s.painScale,
        })),
      });

      const aiData = aiRes?.data || aiRes;
      if (aiData) {
        setAiSummary(aiData.summary || '');
        setAiGains(Array.isArray(aiData.gains) ? aiData.gains : []);
        setAiAlerts(Array.isArray(aiData.alerts) ? aiData.alerts : []);
        setAiNextSteps(Array.isArray(aiData.nextSteps) ? aiData.nextSteps : []);
        setChartData(Array.isArray(aiData.chartData) ? aiData.chartData : []);
        setHasGenerated(true);
      }
    } catch (err) {
      console.error('Erro ao gerar relatório evolutivo:', err);
    } finally {
      setLoadingData(false);
      setLoadingAi(false);
    }
  };

  const handleCopySummary = () => {
    if (!aiSummary) return;
    navigator.clipboard.writeText(aiSummary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportPdf = () => {
    if (!selectedPatient) return;
    // Se ainda não assinou, abre o quadro de assinatura antes de gerar o PDF
    if (!signatureImage) {
      setSignatureModalOpen(true);
      return;
    }
    // Se já assinou, gera o PDF com a assinatura
    executePdfExport();
  };

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 lg:p-5 bg-slate-950/70 backdrop-blur-xs overflow-clip"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: 6 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className={`bg-white dark:bg-slate-900 rounded-none sm:rounded-2xl border-0 sm:border border-slate-200/80 dark:border-slate-800 shadow-2xl w-full max-w-[100vw] sm:max-w-5xl min-w-0 max-h-[100dvh] sm:max-h-[92dvh] ${
          hasGenerated ? 'h-full sm:h-[92dvh]' : 'h-auto'
        } flex flex-col overflow-clip my-auto`}
      >
        {/* MODAL HEADER - Sticky & Mobile First com Botão Fechar Sempre Visível */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2.5 sm:gap-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white shrink-0 sticky top-0 z-20">
          <div className="flex items-center space-x-2.5 sm:space-x-3.5 min-w-0 flex-1">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-400 shadow-inner shrink-0">
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 animate-pulse" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center space-x-1.5 sm:space-x-2">
                <h3 className="text-sm sm:text-base md:text-lg font-bold truncate">
                  Relatório de Evoluções com IA
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-extrabold bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 shrink-0">
                  Copilot
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-300 truncate mt-0.5">
                {selectedPatient ? selectedPatient.name : 'Interpretação clínica e síntese do período'}
              </p>
            </div>
          </div>

          {/* Botão Fechar */}
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center bg-white/10 hover:bg-rose-500/80 active:bg-rose-600 text-white rounded-lg border border-white/20 transition-colors cursor-pointer shrink-0 shadow-2xs group focus:ring-2 focus:ring-rose-500/30"
            title="Fechar"
            aria-label="Fechar"
          >
            <X className="w-4 h-4 transition-transform group-hover:scale-110" />
          </button>
        </div>

        {/* MODAL BODY */}
        <div className="p-4 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] overflow-y-auto overflow-x-hidden space-y-4 sm:space-y-6 flex-1 min-w-0 text-slate-800 dark:text-slate-200">
          {/* 1. SELEÇÃO DE PACIENTE & CAMPO ÚNICO DE PERÍODO ENTRE DATAS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 dark:bg-slate-950 p-3.5 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 min-w-0">
            {/* Patient Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-indigo-500" />
                <span>Paciente</span>
              </label>
              {patientsList.length > 0 && !initialPatient ? (
                <CustomSelect
                  value={selectedPatient?.id || ''}
                  onChange={(val) => {
                    const found = patientsList.find((p) => String(p.id) === String(val));
                    if (found) setSelectedPatient(found);
                  }}
                  options={patientsList.map((p) => ({
                    value: p.id,
                    label: p.name,
                    sublabel: p.phone ? `Tel: ${p.phone}` : undefined,
                    avatarLetter: p.name.charAt(0).toUpperCase(),
                  }))}
                  placeholder="Selecione um paciente..."
                  searchable={true}
                  searchPlaceholder="Buscar paciente por nome..."
                />
              ) : (
                <div className="bg-white dark:bg-slate-800 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs">
                  <p className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100 truncate">
                    {selectedPatient?.name || 'Selecione um paciente'}
                  </p>
                  {selectedPatient?.phone && (
                    <p className="text-[11px] text-slate-400 font-mono">Tel: {selectedPatient.phone}</p>
                  )}
                </div>
              )}
            </div>

            {/* Single Period Field between dates */}
            <div className="space-y-1.5 min-w-0">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                <span>Período das evoluções (entre datas)</span>
              </label>
              <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2 flex flex-col sm:flex-row sm:items-center gap-2 shadow-2xs min-w-0">
                <div className="flex-1 min-w-0 flex items-center gap-2 bg-slate-50 dark:bg-slate-900/60 px-2.5 h-9 rounded-lg border border-slate-200/70 dark:border-slate-700/80">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">De:</span>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full min-w-0 bg-transparent text-[13px] font-mono font-semibold text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer"
                  />
                </div>

                <span className="hidden sm:inline text-slate-400 font-semibold text-xs shrink-0">até</span>

                <div className="flex-1 min-w-0 flex items-center gap-2 bg-slate-50 dark:bg-slate-900/60 px-2.5 h-9 rounded-lg border border-slate-200/70 dark:border-slate-700/80">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">Até:</span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full min-w-0 bg-transparent text-[13px] font-mono font-semibold text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 2. IDENTIFICAÇÃO DA FISIOTERAPEUTA RESPONSÁVEL E CREFITO */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 bg-slate-50 dark:bg-slate-950 p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 min-w-0">
            <div className="space-y-1.5 min-w-0">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                <span>Fisioterapeuta responsável</span>
              </label>
              <input
                type="text"
                value={professionalName}
                onChange={(e) => setProfessionalName(e.target.value)}
                placeholder="Ex: Dra. Milene Salmazo"
                className="w-full h-9 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-[13px] font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 shadow-2xs"
              />
            </div>
            <div className="space-y-1.5 min-w-0">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                <span>Nº CREFITO / Registro profissional</span>
              </label>
              <input
                type="text"
                value={professionalCrefito}
                onChange={(e) => setProfessionalCrefito(e.target.value)}
                placeholder="Ex: 123456-F"
                className="w-full h-9 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-[13px] font-mono font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 shadow-2xs"
              />
            </div>
          </div>

          {/* 3. TOM DA IA E BOTÃO DE GERAÇÃO */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 p-3.5 sm:p-4 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/40 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 shrink-0">Foco do laudo:</span>
              <div className="grid grid-cols-3 sm:flex bg-white dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 text-[11px] sm:text-xs gap-1">
                <button
                  type="button"
                  onClick={() => setTone('clinical')}
                  className={`px-2 sm:px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer text-center leading-tight ${
                    tone === 'clinical' ? 'bg-indigo-600 text-white shadow-2xs' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Técnico / Prontuário
                </button>
                <button
                  type="button"
                  onClick={() => setTone('patient_friendly')}
                  className={`px-2 sm:px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer text-center leading-tight ${
                    tone === 'patient_friendly' ? 'bg-rose-600 text-white shadow-2xs' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Paciente e Família
                </button>
                <button
                  type="button"
                  onClick={() => setTone('goals')}
                  className={`px-2 sm:px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer text-center leading-tight ${
                    tone === 'goals' ? 'bg-amber-600 text-white shadow-2xs' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Metas e Condutas
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={fetchEvolutionsAndGenerate}
              disabled={loadingAi || !selectedPatient}
              className="w-full lg:w-auto inline-flex items-center justify-center space-x-2 min-h-[42px] sm:min-h-[38px] bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 disabled:opacity-45 disabled:cursor-not-allowed text-white px-5 py-2 rounded-xl font-semibold text-[13px] shadow-sm transition-all cursor-pointer shrink-0"
            >
              {loadingAi ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{hasGenerated ? 'Atualizar Análise IA' : 'Gerar Relatório com IA'}</span>
            </button>
          </div>

          {/* 3. RESULTADOS DA IA (QUANDO GERADO) */}
          {hasGenerated && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="space-y-6"
            >
              {/* INTERACTIVE EVOLUTION CHART */}
              {chartData.length > 0 && (
                <div className="bg-white dark:bg-slate-950 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-indigo-600" />
                        <span>Curva de Evolução no Período ({sessions.length} sessões)</span>
                      </h4>
                      <p className="text-xs text-slate-400">
                        Comparativo temporal entre intensidade de Dor (EVA) e Ganho Funcional Estimado (%)
                      </p>
                    </div>

                    <div className="flex items-center gap-4 text-xs font-bold">
                      <div className="flex items-center gap-1.5 text-red-600">
                        <span className="w-2.5 h-2.5 rounded-full bg-red-600"></span>
                        <span>Dor (EVA 0-10)</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-emerald-600">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>
                        <span>Score Funcional (%)</span>
                      </div>
                    </div>
                  </div>

                  {/* SVG Chart Graphic */}
                  <div className="w-full overflow-x-auto py-2">
                    <div className="min-w-[600px] h-48 relative flex items-end justify-between px-4 pb-8 pt-4 bg-slate-50/70 dark:bg-slate-900/50 rounded-xl border border-slate-200/60 dark:border-slate-800">
                      {/* Grid Background Horizontal Lines */}
                      <div className="absolute inset-x-4 top-4 bottom-8 flex flex-col justify-between pointer-events-none opacity-40">
                        <div className="border-b border-dashed border-slate-300 dark:border-slate-700 w-full"></div>
                        <div className="border-b border-dashed border-slate-300 dark:border-slate-700 w-full"></div>
                        <div className="border-b border-dashed border-slate-300 dark:border-slate-700 w-full"></div>
                      </div>

                      {/* Data Columns & Points */}
                      {chartData.map((pt, idx) => {
                        const painHeight = Math.max(8, (pt.pain / 10) * 100);
                        const funcHeight = Math.max(8, (pt.functionalScore / 100) * 100);

                        return (
                          <div key={idx} className="flex-1 flex flex-col items-center justify-end h-full z-10 group relative px-1">
                            {/* Hover Tooltip */}
                            <div className="absolute -top-12 bg-slate-900 text-white text-[11px] px-2.5 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-lg whitespace-nowrap z-20">
                              <span className="font-bold">{pt.date}:</span> EVA {pt.pain}/10 • Funcional {pt.functionalScore}%
                            </div>

                            {/* Dual Bars / Curves */}
                            <div className="flex items-end gap-1.5 w-full max-w-[40px] justify-center h-full pb-1">
                              {/* Pain Bar */}
                              <div
                                style={{ height: `${painHeight}%` }}
                                className="w-3 rounded-t-md bg-gradient-to-t from-red-600 to-rose-400 shadow-2xs group-hover:brightness-110 transition-all flex items-start justify-center pt-0.5"
                                title={`Dor: ${pt.pain}/10`}
                              >
                                <span className="text-[9px] font-black text-white leading-none">{pt.pain}</span>
                              </div>

                              {/* Functional Bar */}
                              <div
                                style={{ height: `${funcHeight}%` }}
                                className="w-3 rounded-t-md bg-gradient-to-t from-emerald-600 to-teal-400 shadow-2xs group-hover:brightness-110 transition-all flex items-start justify-center pt-0.5"
                                title={`Funcional: ${pt.functionalScore}%`}
                              >
                                <span className="text-[9px] font-black text-white leading-none">{pt.functionalScore}%</span>
                              </div>
                            </div>

                            {/* X-axis Date label */}
                            <span className="absolute bottom-1 text-[10px] font-bold text-slate-500 dark:text-slate-400">
                              {pt.date}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* AI CLINICAL SYNTHESIS CARD */}
              <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-indigo-200 dark:border-indigo-900/60 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-indigo-500" />
                    <span>Parecer da IA sobre o Período</span>
                  </span>

                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="inline-flex items-center space-x-1 text-xs font-bold text-slate-500 hover:text-indigo-600 transition-colors cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copiado!' : 'Copiar Texto'}</span>
                  </button>
                </div>

                <textarea
                  value={aiSummary}
                  onChange={(e) => setAiSummary(e.target.value)}
                  rows={4}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 text-xs sm:text-sm text-slate-800 dark:text-slate-100 font-medium leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
                  placeholder="Parecer gerado pela IA..."
                />
              </div>

              {/* GAINS, ALERTS & NEXT STEPS 3-BOX GRID */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Ganhos */}
                <div className="bg-emerald-50/60 dark:bg-emerald-950/20 p-4 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/40 space-y-2">
                  <h5 className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Ganhos e Progressos</span>
                  </h5>
                  <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                    {aiGains.map((g, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="text-emerald-600 font-bold">•</span>
                        <span>{g}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Alertas */}
                <div className="bg-amber-50/60 dark:bg-amber-950/20 p-4 rounded-2xl border border-amber-200/80 dark:border-amber-900/40 space-y-2">
                  <h5 className="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-amber-600" />
                    <span>Pontos de Atenção</span>
                  </h5>
                  <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                    {aiAlerts.map((a, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="text-amber-600 font-bold">•</span>
                        <span>{a}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Próximos Passos */}
                <div className="bg-blue-50/60 dark:bg-blue-950/20 p-4 rounded-2xl border border-blue-200/80 dark:border-blue-900/40 space-y-2">
                  <h5 className="text-xs font-bold text-blue-800 dark:text-blue-300 flex items-center gap-1.5">
                    <Activity className="w-4 h-4 text-blue-600" />
                    <span>Conduta Recomendada</span>
                  </h5>
                  <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                    {aiNextSteps.map((n, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="text-blue-600 font-bold">•</span>
                        <span>{n}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* TIMELINE OF SESSIONS TABLE (PAGINADA) */}
              <div className="bg-white dark:bg-slate-950 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs">
                <div className="px-5 py-3 bg-slate-50 dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    Sessões Analisadas ({sessions.length})
                  </span>
                  <span className="text-xs text-slate-400 font-medium">{dateRange.label}</span>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {sessions.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">
                      Nenhuma anotação de sessão encontrada para o período selecionado.
                    </div>
                  ) : (
                    paginatedSessions.map((s, idx) => (
                      <div key={s.id || idx} className="p-3.5 sm:px-5 flex items-start justify-between gap-4 text-xs hover:bg-slate-50/50 dark:hover:bg-slate-900/40 transition-colors">
                        <div className="space-y-0.5">
                          <div className="flex items-center space-x-2">
                            <span className="font-bold text-slate-900 dark:text-slate-100 font-mono">
                              {s.date.split('-').reverse().join('/')}
                            </span>
                            {s.painScale !== undefined && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300">
                                EVA {s.painScale}/10
                              </span>
                            )}
                          </div>
                          <p className="text-slate-600 dark:text-slate-300 font-medium line-clamp-2">
                            {stripHtml(s.notes) || 'Atendimento de fisioterapia realizado.'}
                          </p>
                        </div>
                        <span className="text-[10px] text-slate-400 shrink-0 font-semibold">{s.specialty}</span>
                      </div>
                    ))
                  )}
                </div>

                {/* Pagination Controls */}
                {sessions.length > SESSIONS_PER_PAGE && (
                  <div className="px-4 py-2.5 bg-slate-50/80 dark:bg-slate-900/80 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="text-[11px]">
                      Página <strong>{sessionsPage}</strong> de <strong>{totalSessionsPages}</strong> • {sessions.length} sessões no total
                    </span>

                    <div className="flex items-center space-x-1.5">
                      <button
                        type="button"
                        onClick={() => setSessionsPage((p) => Math.max(1, p - 1))}
                        disabled={sessionsPage <= 1}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-30 transition-all cursor-pointer disabled:cursor-not-allowed"
                        title="Página Anterior"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>

                      <span className="px-2 font-bold font-mono text-[11px] text-slate-700 dark:text-slate-200">
                        {sessionsPage} / {totalSessionsPages}
                      </span>

                      <button
                        type="button"
                        onClick={() => setSessionsPage((p) => Math.min(totalSessionsPages, p + 1))}
                        disabled={sessionsPage >= totalSessionsPages}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-30 transition-all cursor-pointer disabled:cursor-not-allowed"
                        title="Próxima Página"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </div>

        {/* MODAL FOOTER (exibido apenas após gerar o relatório) */}
        {hasGenerated && (
          <div className="px-4 sm:px-6 py-3.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-950/60 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-[13px] font-medium transition-colors cursor-pointer"
            >
              Fechar
            </button>

            <div className="flex items-center space-x-2.5 sm:space-x-3">
              {/* Status da Assinatura do Fisioterapeuta */}
              {signatureImage ? (
                <div className="flex items-center space-x-2 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 px-3 py-1.5 rounded-lg text-xs">
                  <div className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                  <div className="hidden sm:block text-left leading-tight">
                    <span className="text-[10px] font-semibold text-emerald-800 dark:text-emerald-300 uppercase block">Assinatura Pronta</span>
                    <span className="text-[11px] text-emerald-950 dark:text-emerald-200 truncate max-w-[140px] block font-medium">
                      {professionalName || 'Fisioterapeuta'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSignatureModalOpen(true)}
                    className="text-[11px] text-emerald-700 dark:text-emerald-400 hover:underline font-semibold pl-1 cursor-pointer"
                    title="Alterar ou desenhar nova assinatura"
                  >
                    Alterar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setSignatureModalOpen(true)}
                  className="hidden sm:inline-flex items-center space-x-1.5 h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium text-[13px] transition-colors cursor-pointer"
                >
                  <PenTool className="w-3.5 h-3.5 text-blue-500" />
                  <span>Assinar antes</span>
                </button>
              )}

              {/* Botão Principal de Exportação */}
              <button
                type="button"
                onClick={handleExportPdf}
                className="inline-flex items-center space-x-2 h-9 bg-blue-600 hover:bg-blue-700 text-white px-4 sm:px-5 rounded-lg font-medium text-[13px] shadow-2xs transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Exportar PDF Oficial (A4)</span>
              </button>
            </div>
          </div>
        )}
      </motion.div>

      {/* MODAL DE ASSINATURA DIGITAL DO FISIOTERAPEUTA */}
      <AnimatePresence>
      {signatureModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-xs overflow-clip"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-lg w-full overflow-clip flex flex-col space-y-4 p-5 sm:p-6"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold shrink-0">
                  <PenTool className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h4 className="text-sm sm:text-base font-extrabold text-slate-800 dark:text-white">
                    Assinatura do Fisioterapeuta
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Rubrique ou assine para autenticar o relatório antes de exportar
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSignatureModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Identificação do Profissional Responsável */}
            <div className="bg-slate-50 dark:bg-slate-800/80 p-3 rounded-xl border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between text-xs">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Profissional Responsável</span>
                <strong className="text-slate-800 dark:text-slate-100 text-xs sm:text-sm">{professionalName || 'Fisioterapeuta'}</strong>
              </div>
              {professionalCrefito && (
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Registro Profissional</span>
                  <span className="font-mono font-bold text-blue-600 dark:text-blue-400 text-xs">
                    {professionalCrefito.toUpperCase().startsWith('CREFITO') ? professionalCrefito : `CREFITO: ${professionalCrefito}`}
                  </span>
                </div>
              )}
            </div>

            {/* Quadro de Assinatura Interativo (Canvas) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide">
                  Desenhe sua assinatura ou rubrica abaixo *
                </label>
                <button
                  type="button"
                  onClick={clearCanvas}
                  className="text-[11px] text-slate-500 hover:text-red-600 dark:hover:text-red-400 flex items-center space-x-1 cursor-pointer font-bold"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Limpar</span>
                </button>
              </div>

              <div className="relative border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl bg-white overflow-hidden touch-none shadow-inner h-44 sm:h-48 flex items-center justify-center">
                <canvas
                  ref={canvasRef}
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={draw}
                  onTouchEnd={stopDrawing}
                  className="w-full h-full cursor-crosshair block"
                />
                {!hasDrawn && (
                  <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center text-slate-400 space-y-1 select-none">
                    <PenTool className="w-6 h-6 opacity-40 animate-bounce" />
                    <span className="text-xs font-semibold text-slate-400">Assine aqui com o mouse, caneta ou dedo</span>
                  </div>
                )}
                {/* Linha guia de assinatura */}
                <div className="absolute bottom-6 left-8 right-8 border-b border-slate-200 pointer-events-none" />
              </div>
            </div>

            {/* Checkbox de Lembrar Assinatura */}
            <label className="flex items-center space-x-2 text-xs text-slate-600 dark:text-slate-300 select-none cursor-pointer">
              <input
                type="checkbox"
                checked={rememberSignature}
                onChange={(e) => setRememberSignature(e.target.checked)}
                className="w-4 h-4 rounded text-blue-600 border-slate-300 dark:border-slate-700 cursor-pointer"
              />
              <span>Lembrar esta assinatura para futuros relatórios neste computador</span>
            </label>

            {/* Ações do Modal */}
            <div className="flex items-center justify-end space-x-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setSignatureModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!hasDrawn}
                onClick={handleSaveSignatureAndExport}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:hover:bg-blue-600 text-white text-xs font-bold shadow-md transition-all flex items-center space-x-2 cursor-pointer disabled:cursor-not-allowed"
              >
                <Check className="w-4 h-4" />
                <span>Salvar e Gerar PDF Oficial (A4)</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
    </motion.div>
  );
}
