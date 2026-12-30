'use client';

import React, { useEffect, useState } from 'react';
import { Header } from '@/components/header';
import { api } from '@/lib/api';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Calendar,
  Search,
  Filter,
  PlusCircle,
  CheckCircle2,
  Clock,
  XCircle,
  Loader2,
  Users,
  CreditCard,
  Building,
  Building2,
  ArrowUpRight,
  ArrowDownRight,
  ChevronDown,
  Trash2,
  Edit2,
  SlidersHorizontal,
  RotateCcw,
  X,
  User as UserIcon,
  ChevronLeft,
  ChevronRight,
  Wallet,
  Sparkles,
  Lock,
  Copy,
  Check,
  Briefcase,
  Layers,
  ArrowRight,
  AlertCircle,
  Stethoscope,
  Laptop,
  Landmark,
  Package,
  Zap,
  Banknote,
  FileText,
  Activity,
  ArrowDownCircle,
  ArrowUpCircle,
  CalendarDays,
  LayoutGrid,
} from 'lucide-react';
import { useToast } from '@/components/toast-context';
import { useAuth } from '@/context/auth-context';
import { CurrencyInput, formatCurrency } from '@/components/currency-input';
import { CustomSelect, SelectOption } from '@/components/custom-select';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';


interface FinancialRecord {
  id: number;
  userId: number;
  patientId: number | null;
  appointmentId: number | null;
  recipientUserId?: number | null;
  category?: string | null;
  referenceMonth?: string | null;
  title: string;
  amount: number;
  type: 'receita' | 'despesa';
  status: 'baixado' | 'pendente' | 'cancelado';
  paymentMethod: string;
  date: string;
  paidAt: string | null;
  patient?: {
    id: number;
    name: string;
    fullName?: string;
    cpf?: string;
    sessionRate?: number;
  };
  recipientUser?: {
    id: number;
    fullName?: string;
    full_name?: string;
    email: string;
    role: string;
    pixKey?: string;
    pix_key?: string;
  };
}

interface PayrollItem {
  userId: number;
  fullName: string;
  email: string;
  role: string;
  avatarUrl?: string;
  crefito?: string;
  pixKey?: string;
  bankInfo?: string;
  paymentDay?: number;
  compensationType: 'fixed' | 'per_session' | 'percentage' | 'hybrid' | 'pro_labore';
  baseSalary: number;
  sessionRate: number;
  commissionPercentage: number;
  sessionCount: number;
  grossRevenue: number;
  calculatedAmount: number;
  calculationDetails: string;
  isLaunched: boolean;
  launchStatus: 'nao_lancado' | 'pendente' | 'baixado';
  financialRecordId?: number | null;
}

export default function FinancialPage() {
  const { toast } = useToast();
  const { user } = useAuth();
  const searchParams = useSearchParams();

  // Active Main Tab: 'overview' | 'receitas' | 'despesas' | 'payroll'
  const [activeTab, setActiveTab] = useState<'overview' | 'receitas' | 'despesas' | 'payroll'>('overview');

  useEffect(() => {
    const tabParam = searchParams?.get('tab');
    if (tabParam && ['overview', 'receitas', 'despesas', 'payroll'].includes(tabParam)) {
      setActiveTab(tabParam as any);
    }
  }, [searchParams]);

  // Plan info
  const [userPlan, setUserPlan] = useState<string>(
    (user?.company?.plan || 'bronze').toLowerCase()
  );
  const [isPlanAllowed, setIsPlanAllowed] = useState<boolean>(
    user?.role === 'superadmin' ||
      (user?.company?.plan || '').toLowerCase() === 'silver' ||
      (user?.company?.plan || '').toLowerCase() === 'gold'
  );

  useEffect(() => {
    if (user) {
      const plan = (user.company?.plan || 'bronze').toLowerCase();
      setUserPlan(plan);
      setIsPlanAllowed(user.role === 'superadmin' || plan === 'silver' || plan === 'gold');
    }
  }, [user]);

  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [period, setPeriod] = useState<'month' | 'today' | 'week' | 'all'>('month');
  const [statusFilter, setStatusFilter] = useState<'all' | 'baixado' | 'pendente' | 'cancelado'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Pagination State
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [meta, setMeta] = useState({
    total: 0,
    perPage: 10,
    currentPage: 1,
    lastPage: 1,
  });

  const [records, setRecords] = useState<FinancialRecord[]>([]);
  const [summary, setSummary] = useState({
    totalBaixado: 0,
    totalPendente: 0,
    totalCancelado: 0,
    totalDespesas: 0,
    totalDespesasPendentes: 0,
    saldoLiquido: 0,
    sessoesBaixadasCount: 0,
    totalRecordsCount: 0,
    expensesByCategory: {} as Record<string, number>,
  });

  const [loading, setLoading] = useState(true);
  const [showNewModal, setShowNewModal] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    mode: 'estornar' | 'excluir';
    id: number;
    title: string;
    amount: number;
    type: 'receita' | 'despesa';
  } | null>(null);
  const [confirmingAction, setConfirmingAction] = useState(false);

  // Active Applied Filters
  const [filterPatientId, setFilterPatientId] = useState<string>('');
  const [filterStartDate, setFilterStartDate] = useState<string>('');
  const [filterEndDate, setFilterEndDate] = useState<string>('');
  const [filterTypeAdvanced, setFilterTypeAdvanced] = useState<'todos' | 'receita' | 'despesa'>('todos');
  const [filterPhysios, setFilterPhysios] = useState<string[]>([]);

  // Temporary Filter Modal State
  const [tempPatientId, setTempPatientId] = useState<string>('');
  const [tempStartDate, setTempStartDate] = useState<string>('');
  const [tempEndDate, setTempEndDate] = useState<string>('');
  const [tempStatus, setTempStatus] = useState<'all' | 'baixado' | 'pendente' | 'cancelado'>('all');
  const [tempCategory, setTempCategory] = useState<string>('all');
  const [tempType, setTempType] = useState<'todos' | 'receita' | 'despesa'>('todos');
  const [tempPhysios, setTempPhysios] = useState<string[]>([]);

  // Patient & Team lists for modal
  const [patientsList, setPatientsList] = useState<any[]>([]);
  const [teamList, setTeamList] = useState<any[]>([]);
  const [loadingDropdowns, setLoadingDropdowns] = useState(false);

  // Form State for new transaction
  const [newTitle, setNewTitle] = useState('');
  const [newAmount, setNewAmount] = useState<number>(150);
  const [newType, setNewType] = useState<'receita' | 'despesa'>('receita');
  const [newCategory, setNewCategory] = useState<string>('outros');
  const [newRecipientUserId, setNewRecipientUserId] = useState<string>('');
  const [newStatus, setNewStatus] = useState<'baixado' | 'pendente'>('baixado');
  const [newPaymentMethod, setNewPaymentMethod] = useState('pix');
  const [newDate, setNewDate] = useState(new Date().toISOString().split('T')[0]);
  const [newPatientId, setNewPatientId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  // Payroll State
  const [payrollYear, setPayrollYear] = useState(new Date().getFullYear());
  const [payrollMonth, setPayrollMonth] = useState(new Date().getMonth() + 1);
  const [payrollData, setPayrollData] = useState<{
    summary: {
      totalPayrollAmount: number;
      totalPaidAmount: number;
      totalPendingAmount: number;
      totalMembers: number;
      totalSessionsAttended: number;
    };
    items: PayrollItem[];
  } | null>(null);
  const [loadingPayroll, setLoadingPayroll] = useState(false);
  const [generatingPayroll, setGeneratingPayroll] = useState(false);
  const [copiedPixId, setCopiedPixId] = useState<number | null>(null);

  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const fetchDropdowns = async () => {
    if (loadingDropdowns) return;
    setLoadingDropdowns(true);
    try {
      const [patRes, teamRes] = await Promise.all([
        api.get('/patients').catch(() => []),
        api.get('/team').catch(() => []),
      ]);
      setPatientsList(Array.isArray(patRes) ? patRes : (patRes as any)?.data || []);
      setTeamList(Array.isArray(teamRes) ? teamRes : (teamRes as any)?.data || []);
    } catch {
      // ignore
    } finally {
      setLoadingDropdowns(false);
    }
  };

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('page', String(page));
      params.append('limit', String(perPage));

      if (filterTypeAdvanced !== 'todos') {
        params.append('type', filterTypeAdvanced);
      } else if (activeTab === 'receitas') {
        params.append('type', 'receita');
      } else if (activeTab === 'despesas') {
        params.append('type', 'despesa');
      }

      if (categoryFilter && categoryFilter !== 'all') {
        params.append('category', categoryFilter);
      }

      if (statusFilter !== 'all') {
        params.append('status', statusFilter);
      }

      if (filterPatientId) {
        params.append('patientId', filterPatientId);
      }

      if (filterStartDate) {
        params.append('startDate', filterStartDate);
      }
      if (filterEndDate) {
        params.append('endDate', filterEndDate);
      }

      if (!filterStartDate && !filterEndDate) {
        params.append('period', period);
        if (period === 'month') {
          params.append('year', String(currentDate.getFullYear()));
          params.append('month', String(currentDate.getMonth() + 1));
        }
      }

      if (searchQuery.trim()) {
        params.append('search', searchQuery.trim());
      }

      // Advanced: employee / physio filter
      if (filterPhysios.length > 0) {
        filterPhysios.forEach((uid) => params.append('userId', uid));
      }

      const res: any = await api.get(`/financial-records?${params.toString()}`);
      if (res?.records) {
        setRecords(res.records);
        setSummary(res.summary);
        if (res.meta) {
          const rawTotal = Number(res.meta.total ?? res.summary?.totalRecordsCount ?? res.records.length ?? 0);
          const rawPerPage = Number(res.meta.perPage ?? res.meta.per_page ?? perPage);
          const rawLastPage = Math.max(
            1,
            Number(res.meta.lastPage ?? res.meta.last_page ?? Math.ceil(rawTotal / Math.max(1, rawPerPage)))
          );
          const rawCurrentPage = Math.min(
            rawLastPage,
            Math.max(1, Number(res.meta.currentPage ?? res.meta.current_page ?? page))
          );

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
        if (res.plan) {
          setUserPlan(res.plan.toLowerCase());
        }
        if (res.planAllowsExpenses !== undefined) {
          setIsPlanAllowed(user?.role === 'superadmin' || !!res.planAllowsExpenses);
        }
      } else if (Array.isArray(res)) {
        setRecords(res);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Erro ao carregar registros financeiros.');
    } finally {
      setLoading(false);
    }
  };

  const fetchPayrollPreview = async () => {
    if (!isPlanAllowed) return;
    setLoadingPayroll(true);
    try {
      const res: any = await api.get(
        `/financial-records/payroll/preview?year=${payrollYear}&month=${payrollMonth}`
      );
      setPayrollData(res);
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Erro ao calcular folha de pagamento.');
    } finally {
      setLoadingPayroll(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'payroll') {
      fetchPayrollPreview();
    } else {
      fetchRecords();
    }
  }, [
    activeTab,
    page,
    perPage,
    period,
    statusFilter,
    categoryFilter,
    currentDate,
    filterPatientId,
    filterStartDate,
    filterEndDate,
    filterTypeAdvanced,
    filterPhysios,
    payrollYear,
    payrollMonth,
  ]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchRecords();
  };

  const handlePrevMonth = () => {
    if (activeTab === 'payroll') {
      if (payrollMonth === 1) {
        setPayrollMonth(12);
        setPayrollYear((prev) => prev - 1);
      } else {
        setPayrollMonth((prev) => prev - 1);
      }
    } else {
      setCurrentDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
      setPage(1);
    }
  };

  const handleNextMonth = () => {
    if (activeTab === 'payroll') {
      if (payrollMonth === 12) {
        setPayrollMonth(1);
        setPayrollYear((prev) => prev + 1);
      } else {
        setPayrollMonth((prev) => prev + 1);
      }
    } else {
      setCurrentDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
      setPage(1);
    }
  };

  const handleCurrentMonth = () => {
    const now = new Date();
    if (activeTab === 'payroll') {
      setPayrollYear(now.getFullYear());
      setPayrollMonth(now.getMonth() + 1);
    } else {
      setCurrentDate(now);
      setPeriod('month');
      setPage(1);
    }
  };

  const handleDarBaixa = async (recordId: number) => {
    try {
      await api.put(`/financial-records/${recordId}`, { status: 'baixado' });
      toast.success('Baixa registrada com sucesso!');
      fetchRecords();
      if (activeTab === 'payroll') fetchPayrollPreview();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Erro ao dar baixa no lançamento.');
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    setConfirmingAction(true);
    try {
      if (confirmAction.mode === 'estornar') {
        await api.put(`/financial-records/${confirmAction.id}`, { status: 'pendente' });
        toast.success('Baixa estornada! O lançamento voltou para Pendente.');
      } else {
        await api.delete(`/financial-records/${confirmAction.id}`);
        toast.success('Lançamento excluído com sucesso.');
      }
      setConfirmAction(null);
      fetchRecords();
      if (activeTab === 'payroll') fetchPayrollPreview();
    } catch (err: any) {
      toast.error(
        err.response?.data?.error ||
          (confirmAction.mode === 'estornar'
            ? 'Erro ao estornar baixa do lançamento.'
            : 'Erro ao excluir lançamento.')
      );
    } finally {
      setConfirmingAction(false);
    }
  };

  const handleOpenNewModal = (type: 'receita' | 'despesa' = 'receita') => {
    if (type === 'despesa' && !isPlanAllowed) {
      toast.warning('O gerenciamento de Saídas e Despesas é exclusivo para os Planos Prata e Ouro.');
      return;
    }
    setNewType(type);
    setNewTitle('');
    setNewAmount(type === 'despesa' ? 200 : 150);
    setNewCategory(type === 'despesa' ? 'insumos' : 'outros');
    setNewRecipientUserId('');
    setNewPatientId('');
    setNewStatus('baixado');
    setNewPaymentMethod('pix');
    setNewDate(new Date().toISOString().split('T')[0]);
    fetchDropdowns();
    setShowNewModal(true);
  };

  const handleCreateRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || newAmount <= 0) {
      toast.error('Informe o título e um valor válido.');
      return;
    }

    setSubmitting(true);
    try {
      const payload: any = {
        title: newTitle.trim(),
        amount: newAmount,
        type: newType,
        status: newStatus,
        paymentMethod: newPaymentMethod,
        date: newDate,
      };

      if (newType === 'receita' && newPatientId) {
        payload.patientId = Number(newPatientId);
      }

      if (newType === 'despesa') {
        payload.category = newCategory;
        if (newRecipientUserId) {
          payload.recipientUserId = Number(newRecipientUserId);
        }
      }

      await api.post('/financial-records', payload);
      toast.success(newType === 'receita' ? 'Receita lançada com sucesso!' : 'Despesa registrada com sucesso!');
      setShowNewModal(false);
      fetchRecords();
      if (activeTab === 'payroll') fetchPayrollPreview();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Erro ao salvar lançamento.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGenerateAllPayroll = async () => {
    if (!payrollData || payrollData.items.length === 0) return;

    const itemsToLaunch = payrollData.items
      .filter((item) => item.calculatedAmount > 0 && !item.isLaunched)
      .map((item) => ({
        userId: item.userId,
        amount: item.calculatedAmount,
        title: `Salário / Repasse - ${item.fullName} (${monthNames[payrollMonth - 1]}/${payrollYear})`,
        paymentMethod: 'pix',
        status: 'pendente',
      }));

    if (itemsToLaunch.length === 0) {
      toast.info('Todos os profissionais com saldo a repassar já possuem lançamentos gerados no financeiro.');
      return;
    }

    if (
      !confirm(
        `Deseja gerar os lançamentos de saída no financeiro para ${itemsToLaunch.length} profissional(is) no total de ${formatCurrency(
          itemsToLaunch.reduce((acc, curr) => acc + curr.amount, 0)
        )}?`
      )
    ) {
      return;
    }

    setGeneratingPayroll(true);
    try {
      const res: any = await api.post('/financial-records/payroll/generate', {
        year: payrollYear,
        month: payrollMonth,
        items: itemsToLaunch,
      });
      toast.success(res?.message || 'Lançamentos de folha gerados com sucesso!');
      fetchPayrollPreview();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Erro ao gerar fechamento de folha.');
    } finally {
      setGeneratingPayroll(false);
    }
  };

  const handleCopyPix = (pix: string, id: number) => {
    if (!pix) return;
    navigator.clipboard.writeText(pix);
    setCopiedPixId(id);
    toast.success('Chave PIX copiada para a área de transferência!');
    setTimeout(() => setCopiedPixId(null), 2500);
  };

  const getCategoryBadge = (cat?: string | null) => {
    switch (cat) {
      case 'salario':
        return <span className="bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 px-2 py-0.5 rounded-md text-[10px] font-semibold">💼 Salário/Repasse</span>;
      case 'aluguel':
        return <span className="bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded-md text-[10px] font-semibold">🏢 Aluguel e Contas</span>;
      case 'insumos':
        return <span className="bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 px-2 py-0.5 rounded-md text-[10px] font-semibold">🩺 Insumos/Materiais</span>;
      case 'marketing':
        return <span className="bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 px-2 py-0.5 rounded-md text-[10px] font-semibold">💻 Marketing/Software</span>;
      case 'impostos':
        return <span className="bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 px-2 py-0.5 rounded-md text-[10px] font-semibold">🏛️ Impostos</span>;
      default:
        return <span className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 px-2 py-0.5 rounded-md text-[10px] font-semibold">📦 Despesa Geral</span>;
    }
  };

  const getStatusBadge = (st: string) => {
    switch (st) {
      case 'baixado':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
            <span>Baixado</span>
          </span>
        );
      case 'pendente':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400" />
            <span>Pendente</span>
          </span>
        );
      case 'cancelado':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
            <XCircle className="w-3 h-3 text-rose-600 dark:text-rose-400" />
            <span>Cancelado</span>
          </span>
        );
      default:
        return null;
    }
  };

  const filterStatusOptions: SelectOption[] = [
    { value: 'all', label: 'Status: Todos' },
    { value: 'baixado', label: 'Baixados (Pagos)', icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> },
    { value: 'pendente', label: 'Pendentes', icon: <Clock className="w-3.5 h-3.5 text-amber-500" /> },
    { value: 'cancelado', label: 'Cancelados', icon: <XCircle className="w-3.5 h-3.5 text-rose-500" /> },
  ];

  const filterCategoryOptions: SelectOption[] = [
    { value: 'all', label: 'Categoria: Todas' },
    { value: 'salario', label: 'Salários e Repasses', icon: <Briefcase className="w-3.5 h-3.5 text-indigo-500" /> },
    { value: 'aluguel', label: 'Aluguel e Contas', icon: <Building2 className="w-3.5 h-3.5 text-sky-500" /> },
    { value: 'insumos', label: 'Insumos e Materiais', icon: <Stethoscope className="w-3.5 h-3.5 text-emerald-500" /> },
    { value: 'marketing', label: 'Marketing e Software', icon: <Laptop className="w-3.5 h-3.5 text-purple-500" /> },
    { value: 'impostos', label: 'Impostos e Taxas', icon: <Landmark className="w-3.5 h-3.5 text-amber-500" /> },
    { value: 'outros', label: 'Outras Despesas', icon: <Package className="w-3.5 h-3.5 text-slate-500" /> },
  ];

  const modalCategoryOptions: SelectOption[] = [
    { value: 'salario', label: 'Salários e Repasses', sublabel: 'Equipe clínica e pró-labore', icon: <Briefcase className="w-4 h-4 text-indigo-600" /> },
    { value: 'aluguel', label: 'Aluguel e Contas Básicas', sublabel: 'Condomínio, energia, internet e água', icon: <Building2 className="w-4 h-4 text-sky-600" /> },
    { value: 'insumos', label: 'Insumos e Materiais Clínicos', sublabel: 'Descartáveis, luvas, agulhas e cremes', icon: <Stethoscope className="w-4 h-4 text-emerald-600" /> },
    { value: 'marketing', label: 'Marketing e Softwares', sublabel: 'Anúncios, licenças e plataformas', icon: <Laptop className="w-4 h-4 text-purple-600" /> },
    { value: 'impostos', label: 'Impostos, Taxas e DAS', sublabel: 'Tributos municipais/federais e taxas', icon: <Landmark className="w-4 h-4 text-amber-600" /> },
    { value: 'outros', label: 'Outras Despesas Operacionais', sublabel: 'Gastos operacionais diversos', icon: <Package className="w-4 h-4 text-slate-500" /> },
  ];

  const modalRecipientOptions: SelectOption[] = [
    { value: '', label: 'Nenhum / Fornecedor Externo', sublabel: 'Despesa geral da clínica', icon: <Building2 className="w-4 h-4 text-slate-400" /> },
    ...teamList.map((m) => ({
      value: String(m.id),
      label: m.fullName || m.name,
      sublabel: m.role === 'clinic_admin' ? 'Administrador da Clínica' : m.role === 'secretary' ? 'Secretária' : 'Fisioterapeuta',
      icon: <UserIcon className="w-4 h-4 text-blue-600" />,
    })),
  ];

  const modalPatientOptions: SelectOption[] = [
    { value: '', label: 'Nenhum Paciente / Entrada Avulsa', sublabel: 'Sem vínculo com cadastro de paciente', icon: <UserIcon className="w-4 h-4 text-slate-400" /> },
    ...patientsList.map((p) => ({
      value: String(p.id),
      label: p.name || p.fullName,
      sublabel: `Sessão padrão: ${formatCurrency(p.sessionRate || p.session_rate || 0)}`,
      icon: <UserIcon className="w-4 h-4 text-emerald-600" />,
    })),
  ];

  const modalPaymentMethodOptions: SelectOption[] = [
    { value: 'pix', label: 'PIX', sublabel: 'Transferência instantânea via chave', icon: <Zap className="w-4 h-4 text-teal-600" /> },
    { value: 'cartao_credito', label: 'Cartão de Crédito', sublabel: 'À vista ou parcelado na maquininha', icon: <CreditCard className="w-4 h-4 text-blue-600" /> },
    { value: 'cartao_debito', label: 'Cartão de Débito', sublabel: 'Débito em conta corrente', icon: <CreditCard className="w-4 h-4 text-sky-600" /> },
    { value: 'dinheiro', label: 'Dinheiro (Espécie)', sublabel: 'Pagamento físico no caixa', icon: <Banknote className="w-4 h-4 text-emerald-600" /> },
    { value: 'transferencia', label: 'Transferência Bancária / TED', sublabel: 'Depósito em conta corrente', icon: <Building2 className="w-4 h-4 text-slate-600" /> },
    { value: 'boleto', label: 'Boleto Bancário', sublabel: 'Cobrança bancária emitida', icon: <FileText className="w-4 h-4 text-amber-600" /> },
  ];

  const modalStatusOptions: SelectOption[] = [
    { value: 'baixado', label: 'Baixado (Pago / Confirmado)', sublabel: 'Valor já liquidado no caixa', badge: 'Confirmado', icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" /> },
    { value: 'pendente', label: 'Pendente (Aguardando)', sublabel: 'Aguardando pagamento ou compensação', badge: 'Pendente', icon: <Clock className="w-4 h-4 text-amber-500" /> },
  ];

  const perPageOptions: SelectOption[] = [
    { value: '5', label: '5 por página' },
    { value: '10', label: '10 por página' },
    { value: '20', label: '20 por página' },
    { value: '50', label: '50 por página' },
  ];

  const getPaginationPages = (current: number, totalPages: number): (number | 'ellipsis')[] => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: (number | 'ellipsis')[] = [1];
    if (current > 3) pages.push('ellipsis');
    const start = Math.max(2, current - 1);
    const end = Math.min(totalPages - 1, current + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (current < totalPages - 2) pages.push('ellipsis');
    pages.push(totalPages);
    return pages;
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-slate-50 dark:bg-slate-950 overflow-y-auto">
      <Header
        title="Financeiro e Fluxo de Caixa"
        subtitle="Controle de receitas, saídas e fechamento de folha de pagamento"
      />
      <main className="flex-1 p-4 sm:p-6 md:p-8 pb-20 space-y-5 w-full">
        {/* Top Bar: Navigation Tabs + Plan Badge + Action Buttons */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200/90 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {[
              { id: 'overview', label: 'Visão Geral e Fluxo', icon: Layers, show: true },
              { id: 'receitas', label: 'Entradas (Receitas)', icon: TrendingUp, show: true },
              { id: 'despesas', label: 'Saídas (Despesas)', icon: TrendingDown, show: isPlanAllowed },
              { id: 'payroll', label: 'Folha e Repasses', icon: Wallet, show: isPlanAllowed },
            ]
              .filter((tab) => tab.show)
              .map((tab) => {
                const Icon = tab.icon;
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id as any);
                      setPage(1);
                    }}
                    className={`inline-flex items-center gap-2 h-9 px-3.5 rounded-lg text-[13px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                      isSelected
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isSelected ? 'text-white' : 'text-slate-400 dark:text-slate-400'}`} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end lg:self-auto">
            <span
              className={`hidden sm:inline-flex items-center text-[10px] font-semibold px-2.5 py-1 rounded-full border uppercase tracking-wider ${
                userPlan === 'gold'
                  ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800'
                  : userPlan === 'silver'
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                  : 'bg-orange-50 dark:bg-orange-950/60 text-orange-800 dark:text-orange-300 border-orange-200 dark:border-orange-800'
              }`}
            >
              Plano {userPlan.toUpperCase()}
            </span>

            <button
              type="button"
              onClick={() => handleOpenNewModal('receita')}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] font-medium shadow-2xs transition-colors cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Nova receita</span>
            </button>

            {isPlanAllowed && (
              <button
                type="button"
                onClick={() => handleOpenNewModal('despesa')}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[13px] font-medium shadow-2xs transition-colors cursor-pointer"
              >
                <TrendingDown className="w-4 h-4" />
                <span>Nova despesa</span>
              </button>
            )}
          </div>
        </div>

        {/* Plan Upgrade Banner (if Bronze tries to view Despesas or Payroll) */}
        {!isPlanAllowed && (activeTab === 'despesas' || activeTab === 'payroll') ? (
          <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden border border-indigo-800/40">
            <div className="absolute right-0 top-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="max-w-2xl space-y-4 relative z-10">
              <div className="inline-flex items-center space-x-2 bg-amber-400/20 text-amber-300 border border-amber-400/30 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Exclusivo para Planos Prata e Ouro</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                Controle Completo de Saídas, Despesas e Folha de Pagamento
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Faça o upgrade da sua clínica para os planos **Prata** ou **Ouro** e desbloqueie o gerenciamento de contas a pagar, comissões automáticas por sessão de atendimento, fechamento de folha de secretárias e fisioterapeutas em 1 clique e gráficos de lucratividade.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="flex items-center space-x-2 text-xs text-slate-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Lançamento e categorização de despesas</span>
                </div>
                <div className="flex items-center space-x-2 text-xs text-slate-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Cálculo automático de repasses e comissões</span>
                </div>
                <div className="flex items-center space-x-2 text-xs text-slate-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Fechamento de folha mensal com 1 clique</span>
                </div>
                <div className="flex items-center space-x-2 text-xs text-slate-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Cálculo de Saldo Líquido Real</span>
                </div>
              </div>

              <div className="pt-4 flex items-center space-x-3">
                <button
                  onClick={() => alert('Entre em contato com o suporte para realizar o upgrade do seu plano.')}
                  className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black px-6 py-3 rounded-xl text-xs sm:text-sm shadow-lg shadow-amber-500/20 transition-all flex items-center space-x-2 cursor-pointer"
                >
                  <span>Fazer Upgrade para o Plano Prata / Ouro</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ) : activeTab === 'payroll' ? (
          /* ========================================================================= */
          /* FOLHA DE PAGAMENTO & REPASSES (PAYROLL) VIEW                              */
          /* ========================================================================= */
          <div className="space-y-6">
            {/* Month Selector & Controls */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center space-x-3">
                <div className="w-11 h-11 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold shadow-xs shrink-0">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 dark:text-slate-100 text-base">
                    Apuração da Folha: {monthNames[payrollMonth - 1]} / {payrollYear}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Cálculo automático de salários e comissões baseado nos atendimentos realizados
                  </p>
                </div>
              </div>

              <div className="flex items-center flex-wrap gap-2">
                <div className="flex items-center space-x-1 bg-slate-50 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
                  <button
                    onClick={handlePrevMonth}
                    className="p-1.5 text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-700 hover:shadow-xs rounded-lg transition-all cursor-pointer"
                    title="Mês Anterior"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={handleCurrentMonth}
                    className="px-3 py-1 text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 hover:shadow-xs rounded-lg transition-all cursor-pointer"
                  >
                    {monthNames[payrollMonth - 1]} {payrollYear}
                  </button>
                  <button
                    onClick={handleNextMonth}
                    className="p-1.5 text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-700 hover:shadow-xs rounded-lg transition-all cursor-pointer"
                    title="Próximo Mês"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <button
                  onClick={handleGenerateAllPayroll}
                  disabled={generatingPayroll || !payrollData || payrollData.items.length === 0}
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow-md shadow-blue-500/20 transition-all flex items-center space-x-2 cursor-pointer"
                >
                  {generatingPayroll ? (
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-white" />
                  )}
                  <span>Fechar Folha e Lançar no Financeiro</span>
                </button>
              </div>
            </div>

            {/* Payroll Summary Cards */}
            {payrollData && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-1">
                  <span className="text-[11px] font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider block">
                    Total Folha Prevista
                  </span>
                  <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100">
                    {formatCurrency(payrollData.summary.totalPayrollAmount)}
                  </p>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                    {payrollData.summary.totalMembers} profissional(is) cadastrados
                  </span>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-1">
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block">
                    Repasses Já Baixados (Pagos)
                  </span>
                  <p className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(payrollData.summary.totalPaidAmount)}
                  </p>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                    Lançamentos confirmados no caixa
                  </span>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-1">
                  <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider block">
                    Repasses Pendentes
                  </span>
                  <p className="text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400">
                    {formatCurrency(payrollData.summary.totalPendingAmount)}
                  </p>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                    Aguardando liquidação/fechamento
                  </span>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-1">
                  <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider block">
                    Atendimentos Realizados
                  </span>
                  <p className="text-xl sm:text-2xl font-black text-blue-600 dark:text-blue-400">
                    {payrollData.summary.totalSessionsAttended} sessões
                  </p>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                    Concluídas no mês de apuração
                  </span>
                </div>
              </div>
            )}

            {/* Payroll Team Table */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
              {loadingPayroll ? (
                <div className="py-20 flex flex-col items-center justify-center space-y-3 text-slate-400">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                  <p className="text-xs font-semibold">Calculando folha e apurando atendimentos...</p>
                </div>
              ) : !payrollData || payrollData.items.length === 0 ? (
                <div className="py-16 text-center text-slate-400 space-y-2">
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Nenhum profissional encontrado na equipe.</p>
                  <Link href="/team" className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline">
                    Ir para Gestão de Equipe
                  </Link>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/70 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                        <th className="py-4 px-6">Profissional</th>
                        <th className="py-4 px-4">Regra Salarial</th>
                        <th className="py-4 px-4">Sessões / Faturamento</th>
                        <th className="py-4 px-4">Valor Calculado</th>
                        <th className="py-4 px-4">Chave PIX</th>
                        <th className="py-4 px-4">Status</th>
                        <th className="py-4 px-6 text-right">Ação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs text-slate-700 dark:text-slate-300">
                      {payrollData.items.map((item) => {
                        const initial = (item.fullName || 'P').charAt(0).toUpperCase();
                        const pDay = item.paymentDay || 5;
                        const today = new Date();
                        const currentYear = today.getFullYear();
                        const currentMonth = today.getMonth() + 1;
                        const currentDay = today.getDate();

                        const isOverdue =
                          item.launchStatus !== 'baixado' &&
                          (payrollYear < currentYear ||
                            (payrollYear === currentYear && payrollMonth < currentMonth) ||
                            (payrollYear === currentYear && payrollMonth === currentMonth && currentDay > pDay));

                        return (
                          <tr key={item.userId} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                            {/* Member */}
                            <td className="py-4 px-6">
                              <div className="flex items-center space-x-3">
                                <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                                  {initial}
                                </div>
                                <div>
                                  <h4 className="font-extrabold text-slate-900 dark:text-slate-100 text-xs sm:text-sm">
                                    {item.fullName}
                                  </h4>
                                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                                    {item.role === 'clinic_admin'
                                      ? 'Administrador(a)'
                                      : item.role === 'secretary'
                                      ? 'Secretária(o)'
                                      : 'Fisioterapeuta'}
                                  </span>
                                </div>
                              </div>
                            </td>

                            {/* Compensation Rule */}
                            <td className="py-4 px-4">
                              <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                                {item.compensationType === 'fixed'
                                  ? 'Salário Fixo Mensal'
                                  : item.compensationType === 'pro_labore'
                                  ? 'Pró-labore Mensal'
                                  : item.compensationType === 'per_session'
                                  ? `R$ ${item.sessionRate.toFixed(2)} por sessão`
                                  : item.compensationType === 'percentage'
                                  ? `${item.commissionPercentage}% por sessão`
                                  : 'Misto (Fixo + Sessões)'}
                              </span>
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium block">
                                {item.calculationDetails} • Pagamento Dia {pDay}
                              </span>
                            </td>

                            {/* Sessions & Revenue */}
                            <td className="py-4 px-4">
                              <div className="space-y-0.5">
                                <span className="font-bold text-slate-900 dark:text-slate-100 block">
                                  {item.sessionCount} sessão(ões)
                                </span>
                                {item.grossRevenue > 0 && (
                                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-medium">
                                    Bruto: {formatCurrency(item.grossRevenue)}
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Calculated Net Amount */}
                            <td className="py-4 px-4">
                              <span className="text-sm font-black text-slate-900 dark:text-slate-100 block">
                                {formatCurrency(item.calculatedAmount)}
                              </span>
                            </td>

                            {/* PIX Key */}
                            <td className="py-4 px-4">
                              {item.pixKey ? (
                                <button
                                  type="button"
                                  onClick={() => handleCopyPix(item.pixKey!, item.userId)}
                                  className="inline-flex items-center space-x-1.5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 px-2.5 py-1 rounded-lg text-slate-700 dark:text-slate-200 text-[11px] font-mono transition-colors cursor-pointer"
                                  title="Clique para copiar a chave PIX"
                                >
                                  {copiedPixId === item.userId ? (
                                    <>
                                      <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                                      <span className="text-emerald-700 dark:text-emerald-400 font-bold">Copiado!</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3 h-3 text-slate-400" />
                                      <span className="truncate max-w-[120px]">{item.pixKey}</span>
                                    </>
                                  )}
                                </button>
                              ) : (
                                <span className="text-slate-400 dark:text-slate-400 italic text-[11px]">Sem chave PIX</span>
                              )}
                            </td>

                            {/* Status */}
                            <td className="py-4 px-4">
                              {item.launchStatus === 'baixado' ? (
                                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                                  <span>Pago / Baixado</span>
                                </span>
                              ) : isOverdue ? (
                                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-50 text-rose-800 border border-rose-300 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800 shadow-2xs animate-pulse">
                                  <AlertCircle className="w-3 h-3 text-rose-600 dark:text-rose-400" />
                                  <span>Atrasado (Dia {pDay})</span>
                                </span>
                              ) : item.launchStatus === 'pendente' ? (
                                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-50 text-amber-800 border border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800">
                                  <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                                  <span>Lançado (Pendente)</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                                  <span>Não Lançado</span>
                                </span>
                              )}
                            </td>

                            {/* Action */}
                            <td className="py-4 px-6 text-right">
                              {item.launchStatus === 'baixado' && item.financialRecordId ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmAction({
                                      mode: 'estornar',
                                      id: item.financialRecordId!,
                                      title: `Salário / Repasse - ${item.fullName}`,
                                      amount: item.calculatedAmount,
                                      type: 'despesa',
                                    })
                                  }
                                  className="inline-flex items-center space-x-1 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                                  title="Estornar pagamento (voltar para Pendente)"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                  <span>Estornar</span>
                                </button>
                              ) : item.launchStatus === 'pendente' && item.financialRecordId ? (
                                <button
                                  type="button"
                                  onClick={() => handleDarBaixa(item.financialRecordId!)}
                                  className="inline-flex items-center space-x-1 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Dar Baixa</span>
                                </button>
                              ) : item.launchStatus === 'nao_lancado' && item.calculatedAmount > 0 ? (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      await api.post('/financial-records/payroll/generate', {
                                        year: payrollYear,
                                        month: payrollMonth,
                                        items: [
                                          {
                                            userId: item.userId,
                                            amount: item.calculatedAmount,
                                            title: `Salário / Repasse - ${item.fullName} (${monthNames[payrollMonth - 1]}/${payrollYear})`,
                                            paymentMethod: 'pix',
                                            status: 'pendente',
                                          },
                                        ],
                                      });
                                      toast.success(`Lançamento de ${item.fullName} gerado!`);
                                      fetchPayrollPreview();
                                    } catch (err: any) {
                                      toast.error(err.response?.data?.error || 'Erro ao gerar lançamento.');
                                    }
                                  }}
                                  className="inline-flex items-center space-x-1 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer"
                                >
                                  <PlusCircle className="w-3.5 h-3.5" />
                                  <span>Lançar Saída</span>
                                </button>
                              ) : null}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* ========================================================================= */
          /* OVERVIEW / RECEITAS / DESPESAS LIST VIEW                                  */
          /* ========================================================================= */
          <>
            {/* Metric Summary Cards */}
            {isPlanAllowed ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Saldo Líquido */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      Saldo Líquido
                    </span>
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${summary.saldoLiquido >= 0 ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400' : 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'}`}>
                      <DollarSign className="w-4 h-4" />
                    </div>
                  </div>
                  <p className={`text-2xl font-extrabold tabular-nums ${summary.saldoLiquido >= 0 ? 'text-slate-900 dark:text-slate-100' : 'text-rose-600 dark:text-rose-400'}`}>
                    {formatCurrency(summary.saldoLiquido)}
                  </p>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    Receitas baixadas (-) despesas
                  </span>
                </div>

                {/* Total Receitas Baixadas */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                      Receitas Recebidas
                    </span>
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                      <TrendingUp className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(summary.totalBaixado)}
                  </p>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    {summary.sessoesBaixadasCount} atendimento(s) pagos
                  </span>
                </div>

                {/* Total Despesas Baixadas */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 uppercase tracking-wider">
                      Despesas Pagas
                    </span>
                    <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                      <TrendingDown className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-extrabold tabular-nums text-rose-600 dark:text-rose-400">
                    {formatCurrency(summary.totalDespesas)}
                  </p>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    Custos operacionais e salários
                  </span>
                </div>

                {/* Receitas Pendentes */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                      Receitas a Receber
                    </span>
                    <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                      <Clock className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-extrabold tabular-nums text-amber-600 dark:text-amber-400">
                    {formatCurrency(summary.totalPendente)}
                  </p>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    Aguardando confirmação de baixa
                  </span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Total Receitas Baixadas */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                      Receitas Recebidas
                    </span>
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                      <TrendingUp className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(summary.totalBaixado)}
                  </p>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    {summary.sessoesBaixadasCount} atendimento(s) pagos
                  </span>
                </div>

                {/* Receitas Pendentes */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                      Receitas a Receber
                    </span>
                    <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                      <Clock className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-extrabold tabular-nums text-amber-600 dark:text-amber-400">
                    {formatCurrency(summary.totalPendente)}
                  </p>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    Aguardando confirmação de baixa
                  </span>
                </div>

                {/* Faturamento Previsto Total */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-blue-600 dark:text-cyan-400 uppercase tracking-wider">
                      Total Previsto
                    </span>
                    <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-cyan-400 flex items-center justify-center">
                      <DollarSign className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-extrabold tabular-nums text-blue-600 dark:text-cyan-400">
                    {formatCurrency(summary.totalBaixado + summary.totalPendente)}
                  </p>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    Recebidas + a receber no período
                  </span>
                </div>
              </div>
            )}

            {/* Filter & Period Bar */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-4 border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center flex-wrap gap-2">
                {/* Period Selector Buttons */}
                <div className="flex items-center space-x-1 bg-slate-50 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
                  <button
                    onClick={() => {
                      setPeriod('month');
                      setFilterStartDate('');
                      setFilterEndDate('');
                      setPage(1);
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      period === 'month' && !filterStartDate
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    Mensal
                  </button>
                  <button
                    onClick={() => {
                      setPeriod('today');
                      setFilterStartDate('');
                      setFilterEndDate('');
                      setPage(1);
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      period === 'today'
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    Hoje
                  </button>
                  <button
                    onClick={() => {
                      setPeriod('week');
                      setFilterStartDate('');
                      setFilterEndDate('');
                      setPage(1);
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      period === 'week'
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    Semana
                  </button>
                  <button
                    onClick={() => {
                      setPeriod('all');
                      setFilterStartDate('');
                      setFilterEndDate('');
                      setPage(1);
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      period === 'all'
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    Todos
                  </button>
                </div>

                {period === 'month' && !filterStartDate && (
                  <div className="flex items-center space-x-1 bg-slate-50 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
                    <button
                      onClick={handlePrevMonth}
                      className="p-1 text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      onClick={handleCurrentMonth}
                      className="px-2.5 py-0.5 text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                    >
                      {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
                    </button>
                    <button
                      onClick={handleNextMonth}
                      className="p-1 text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Status Filter Dropdown */}
                <div className="w-44">
                  <CustomSelect
                    size="sm"
                    value={statusFilter}
                    onChange={(val) => {
                      setStatusFilter(String(val) as any);
                      setPage(1);
                    }}
                    options={filterStatusOptions}
                  />
                </div>

                {/* Category Filter Dropdown (if viewing despesas or all) */}
                {activeTab === 'despesas' && (
                  <div className="w-48">
                    <CustomSelect
                      size="sm"
                      value={categoryFilter}
                      onChange={(val) => {
                        setCategoryFilter(String(val));
                        setPage(1);
                      }}
                      options={filterCategoryOptions}
                    />
                  </div>
                )}

                {/* Advanced Filter Button */}
                <button
                  type="button"
                  onClick={() => {
                    setTempStartDate(filterStartDate);
                    setTempEndDate(filterEndDate);
                    setTempStatus(statusFilter);
                    setTempCategory(categoryFilter);
                    setTempType(filterTypeAdvanced);
                    setTempPhysios([...filterPhysios]);
                    fetchDropdowns();
                    setShowFilterModal(true);
                  }}
                  className={`relative inline-flex items-center justify-center space-x-2 px-3.5 py-1.5 rounded-xl font-semibold text-xs transition-all shrink-0 border cursor-pointer ${
                    (filterStartDate || filterEndDate || filterTypeAdvanced !== 'todos' || filterPhysios.length > 0)
                      ? 'bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-800 dark:hover:text-slate-100'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Filtros</span>
                  {(() => {
                    const cnt = [
                      filterStartDate || filterEndDate,
                      filterTypeAdvanced !== 'todos',
                      filterPhysios.length > 0,
                    ].filter(Boolean).length;
                    return cnt > 0 ? (
                      <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-blue-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-sm animate-pulse">
                        {cnt}
                      </span>
                    ) : null;
                  })()}
                </button>
              </div>

              {/* Search Bar */}
              <form onSubmit={handleSearchSubmit} className="relative min-w-[240px]">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar paciente, título..."
                  className="w-full h-9 bg-slate-50/80 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-700/80 rounded-lg pl-9 pr-3 py-1.5 text-[13px] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all"
                />
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              </form>
            </div>

            {/* Active Advanced Filters Pills Bar */}
            {(filterStartDate || filterEndDate || filterTypeAdvanced !== 'todos' || filterPhysios.length > 0) && (
              <div className="flex items-center gap-2 flex-wrap px-1">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Filtros:</span>
                {(filterStartDate || filterEndDate) && (
                  <span className="inline-flex items-center gap-1.5 bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 text-[11px] font-bold px-2.5 py-1 rounded-full border border-blue-200 dark:border-blue-700">
                    <CalendarDays className="w-3 h-3" />
                    {filterStartDate ? filterStartDate.split('-').reverse().join('/') : '...'}
                    {' → '}
                    {filterEndDate ? filterEndDate.split('-').reverse().join('/') : '...'}
                    <button type="button" onClick={() => { setFilterStartDate(''); setFilterEndDate(''); setPage(1); }} className="ml-0.5 hover:text-blue-900 dark:hover:text-blue-100 cursor-pointer">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {filterTypeAdvanced !== 'todos' && (
                  <span className="inline-flex items-center gap-1.5 bg-amber-50 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 text-[11px] font-bold px-2.5 py-1 rounded-full border border-amber-200 dark:border-amber-700">
                    {filterTypeAdvanced === 'receita' ? <ArrowDownCircle className="w-3 h-3" /> : <ArrowUpCircle className="w-3 h-3" />}
                    {filterTypeAdvanced === 'receita' ? 'Entrada (Receita)' : 'Saída (Despesa)'}
                    <button type="button" onClick={() => { setFilterTypeAdvanced('todos'); setPage(1); }} className="ml-0.5 hover:text-amber-900 dark:hover:text-amber-100 cursor-pointer">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {filterPhysios.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-700">
                    <UserIcon className="w-3 h-3" />
                    {filterPhysios.length} funcionário(s)
                    <button type="button" onClick={() => { setFilterPhysios([]); setPage(1); }} className="ml-0.5 hover:text-emerald-900 dark:hover:text-emerald-100 cursor-pointer">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setFilterStartDate('');
                    setFilterEndDate('');
                    setFilterTypeAdvanced('todos');
                    setFilterPhysios([]);
                    setStatusFilter('all');
                    setCategoryFilter('all');
                    setPage(1);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40 px-2 py-1 rounded-full transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Limpar todos
                </button>
              </div>
            )}

            {/* Transactions Table / List */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs">
              {loading ? (
                <div className="py-20 flex flex-col items-center justify-center space-y-3 text-slate-400">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                  <p className="text-xs font-semibold">Carregando lançamentos...</p>
                </div>
              ) : records.length === 0 ? (
                <div className="py-16 text-center text-slate-400 space-y-2">
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Nenhum lançamento financeiro encontrado.</p>
                  <p className="text-xs text-slate-400">
                    Altere os filtros ou adicione uma nova {isPlanAllowed ? 'receita/despesa' : 'receita'}.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-t-2xl">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/70 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                        <th className="py-4 px-6">Data</th>
                        <th className="py-4 px-4">Descrição / Origem</th>
                        <th className="py-4 px-4">Tipo e Categoria</th>
                        <th className="py-4 px-4">Forma de Pagamento</th>
                        <th className="py-4 px-4">Valor</th>
                        <th className="py-4 px-4">Status</th>
                        <th className="py-4 px-6 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs text-slate-700 dark:text-slate-300">
                      {records.map((r) => {
                        const isReceita = r.type === 'receita';
                        const patientName = r.patient?.fullName || r.patient?.name;
                        const recipientName = r.recipientUser?.fullName || (r.recipientUser as any)?.full_name;

                        return (
                          <tr key={r.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                            {/* Date */}
                            <td className="py-4 px-6 font-mono font-semibold text-slate-600 dark:text-slate-300 text-xs">
                              {r.date ? new Date(r.date + 'T12:00:00').toLocaleDateString('pt-BR') : '-'}
                            </td>

                            {/* Description */}
                            <td className="py-4 px-4">
                              <div className="space-y-0.5">
                                <h4 className="font-extrabold text-slate-900 dark:text-slate-100 text-xs sm:text-sm">
                                  {r.title}
                                </h4>
                                {patientName && (
                                  <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                    <UserIcon className="w-3 h-3" />
                                    Paciente: {patientName}
                                  </span>
                                )}
                                {recipientName && (
                                  <span className="text-[11px] text-indigo-600 dark:text-indigo-400 flex items-center gap-1 font-semibold">
                                    <Wallet className="w-3 h-3" />
                                    Destinatário: {recipientName}
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Type & Category */}
                            <td className="py-4 px-4">
                              <div className="space-y-1">
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                                    isReceita
                                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                                      : 'bg-red-50 dark:bg-rose-950/50 text-red-700 dark:text-rose-400 border border-red-200 dark:border-rose-800'
                                  }`}
                                >
                                  {isReceita ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                                  {isReceita ? 'Entrada (Receita)' : 'Saída (Despesa)'}
                                </span>
                                {r.category && !isReceita && <div>{getCategoryBadge(r.category)}</div>}
                              </div>
                            </td>

                            {/* Payment Method */}
                            <td className="py-4 px-4 uppercase font-mono text-[11px] text-slate-500 dark:text-slate-400 font-bold">
                              {r.paymentMethod || 'PIX'}
                            </td>

                            {/* Amount */}
                            <td className="py-4 px-4">
                              <span
                                className={`text-sm font-bold font-mono tabular-nums ${
                                  isReceita ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                                }`}
                              >
                                {isReceita ? '+' : '-'} {formatCurrency(r.amount)}
                              </span>
                            </td>

                            {/* Status */}
                            <td className="py-4 px-4">
                              {getStatusBadge(r.status)}
                            </td>

                            {/* Actions */}
                            <td className="py-4 px-6 text-right">
                              <div className="flex items-center justify-end space-x-1.5">
                                {r.status !== 'baixado' && r.status !== 'cancelado' && (
                                  <button
                                    type="button"
                                    onClick={() => handleDarBaixa(r.id)}
                                    className="inline-flex items-center space-x-1 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                                    title="Confirmar baixa deste lançamento"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Baixar</span>
                                  </button>
                                )}

                                {r.status === 'baixado' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirmAction({
                                        mode: 'estornar',
                                        id: r.id,
                                        title: r.title,
                                        amount: r.amount,
                                        type: r.type,
                                      })
                                    }
                                    className="inline-flex items-center space-x-1 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                                    title="Estornar baixa e voltar para Pendente"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                    <span>Estornar</span>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmAction({
                                      mode: 'excluir',
                                      id: r.id,
                                      title: r.title,
                                      amount: r.amount,
                                      type: r.type,
                                    })
                                  }
                                  className="p-1.5 text-slate-400 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                                  title="Excluir lançamento"
                                  aria-label="Excluir lançamento"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination Bar */}
              {!loading && meta.total > 0 && (() => {
                const startItem = (meta.currentPage - 1) * meta.perPage + 1;
                const endItem = Math.min(meta.currentPage * meta.perPage, meta.total);
                const pageNumbers = getPaginationPages(meta.currentPage, meta.lastPage);

                return (
                  <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 rounded-b-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="tabular-nums">
                        Mostrando{' '}
                        <strong className="font-mono text-slate-900 dark:text-slate-100">
                          {startItem}–{endItem}
                        </strong>{' '}
                        de{' '}
                        <strong className="font-mono text-slate-900 dark:text-slate-100">
                          {meta.total}
                        </strong>{' '}
                        {meta.total === 1 ? 'lançamento' : 'lançamentos'}
                      </span>

                      <div className="w-36">
                        <CustomSelect
                          size="sm"
                          placement="top"
                          value={String(perPage)}
                          onChange={(val) => {
                            const nextLimit = Number(val) || 10;
                            setPerPage(nextLimit);
                            setPage(1);
                          }}
                          options={perPageOptions}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                        disabled={meta.currentPage <= 1}
                        className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium transition-colors cursor-pointer"
                        aria-label="Página anterior"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Anterior</span>
                      </button>

                      <div className="flex items-center gap-1">
                        {pageNumbers.map((item, idx) =>
                          item === 'ellipsis' ? (
                            <span
                              key={`ellipsis-${idx}`}
                              className="px-1.5 text-slate-400 dark:text-slate-500 select-none"
                            >
                              …
                            </span>
                          ) : (
                            <button
                              key={item}
                              type="button"
                              onClick={() => setPage(item)}
                              aria-current={item === meta.currentPage ? 'page' : undefined}
                              className={`min-w-8 h-8 px-2 rounded-lg text-xs font-mono font-semibold tabular-nums transition-colors cursor-pointer ${
                                item === meta.currentPage
                                  ? 'bg-blue-600 text-white shadow-2xs border border-blue-600'
                                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              {item}
                            </button>
                          )
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setPage((prev) => Math.min(meta.lastPage, prev + 1))}
                        disabled={meta.currentPage >= meta.lastPage}
                        className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium transition-colors cursor-pointer"
                        aria-label="Próxima página"
                      >
                        <span className="hidden sm:inline">Próxima</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          </>
        )}
      </main>

      {/* Modal: Novo Lançamento Financeiro */}
      <AnimatePresence>
        {showNewModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-lg w-full overflow-clip"
            >
              <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white shadow-xs ${newType === 'receita' ? 'bg-emerald-600' : 'bg-red-600'}`}>
                    {newType === 'receita' ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 dark:text-slate-100 text-base">
                      {newType === 'receita' ? 'Novo Lançamento de Receita' : 'Novo Lançamento de Despesa'}
                    </h3>
                    <p className="text-xs text-slate-400">
                      {newType === 'receita' ? 'Registre uma entrada no caixa' : 'Registre uma saída ou custo operacional'}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setShowNewModal(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateRecord} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
                {/* Type Selector Toggle (Prata / Ouro) */}
                {isPlanAllowed && (
                  <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-950 rounded-2xl border border-slate-200/60 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setNewType('receita')}
                      className={`py-2 text-xs font-extrabold rounded-xl transition-all cursor-pointer flex items-center justify-center space-x-1.5 ${
                        newType === 'receita'
                          ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      <TrendingUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Receita (+ Entrada)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setNewType('despesa')}
                      className={`py-2 text-xs font-extrabold rounded-xl transition-all cursor-pointer flex items-center justify-center space-x-1.5 ${
                        newType === 'despesa'
                          ? 'bg-white dark:bg-slate-800 text-red-700 dark:text-red-400 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      <TrendingDown className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                      <span>Despesa (- Saída)</span>
                    </button>
                  </div>
                )}

                {/* Description */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    Descrição / Título *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={
                      newType === 'receita'
                        ? 'Ex: Sessão de Fisioterapia, Avaliação Inicial...'
                        : 'Ex: Aluguel da Clínica, Materiais Descartáveis, Salário...'
                    }
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 outline-hidden"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Valor (R$) *</label>
                    <CurrencyInput
                      value={newAmount}
                      onChange={(val) => setNewAmount(val)}
                      placeholder="R$ 150,00"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Data do Lançamento *</label>
                    <input
                      type="date"
                      required
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 outline-hidden"
                    />
                  </div>
                </div>

                {/* If Despesa, Category & Recipient */}
                {newType === 'despesa' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 bg-slate-50/80 dark:bg-slate-800/50 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-700">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                        Categoria da Despesa
                      </label>
                      <CustomSelect
                        size="md"
                        value={newCategory}
                        onChange={(val) => setNewCategory(String(val))}
                        options={modalCategoryOptions}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                        Profissional / Destinatário (Opcional)
                      </label>
                      <CustomSelect
                        size="md"
                        value={newRecipientUserId}
                        onChange={(val) => setNewRecipientUserId(String(val))}
                        options={modalRecipientOptions}
                        placeholder="Nenhum / Fornecedor Externo"
                      />
                    </div>
                  </div>
                )}

                {/* If Receita, Patient Link */}
                {newType === 'receita' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                      Paciente Associado (Opcional)
                    </label>
                    <CustomSelect
                      size="md"
                      value={newPatientId}
                      onChange={(val) => {
                        setNewPatientId(String(val));
                        const p = patientsList.find((item) => String(item.id) === String(val));
                        if (p && (p.sessionRate || p.session_rate)) {
                          setNewAmount(Number(p.sessionRate || p.session_rate));
                        }
                      }}
                      options={modalPatientOptions}
                      placeholder="Nenhum Paciente / Entrada Avulsa"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Forma de Pagamento</label>
                    <CustomSelect
                      size="md"
                      value={newPaymentMethod}
                      onChange={(val) => setNewPaymentMethod(String(val))}
                      options={modalPaymentMethodOptions}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">Status da Baixa</label>
                    <CustomSelect
                      size="md"
                      value={newStatus}
                      onChange={(val) => setNewStatus(String(val) as any)}
                      options={modalStatusOptions}
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => setShowNewModal(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !newTitle.trim() || !(Number(newAmount) > 0) || !newDate}
                    title={!newTitle.trim() || !(Number(newAmount) > 0) || !newDate ? 'Preencha descrição, valor maior que zero e data' : undefined}
                    className={`text-white text-xs sm:text-sm font-bold px-6 py-2.5 rounded-xl shadow-md transition-all flex items-center space-x-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      newType === 'receita'
                        ? 'bg-emerald-600 hover:bg-emerald-700'
                        : 'bg-red-600 hover:bg-red-700'
                    }`}
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{submitting ? 'Salvando...' : 'Salvar'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========== MODAL DE FILTRO AVANÇADO FINANCEIRO ========== */}
      <AnimatePresence>
        {showFilterModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
              onClick={() => setShowFilterModal(false)}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.93, y: 15 }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              className="relative z-10 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
            >
              {/* Modal Header */}
              <div className="sticky top-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm z-10 px-5 pt-5 pb-3 border-b border-slate-100 dark:border-slate-800 rounded-t-3xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md">
                      <SlidersHorizontal className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">Filtros Avançados</h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Refine seus lançamentos financeiros</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowFilterModal(false)}
                    className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="p-5 space-y-5">
                {/* 1. Date Range Filter */}
                <div className="space-y-2.5">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                    <CalendarDays className="w-4 h-4 text-blue-500" />
                    Período
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-slate-500 dark:text-slate-400 font-medium mb-1">Data Início</label>
                      <input
                        type="date"
                        value={tempStartDate}
                        onChange={(e) => setTempStartDate(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-800 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 dark:text-slate-400 font-medium mb-1">Data Fim</label>
                      <input
                        type="date"
                        value={tempEndDate}
                        onChange={(e) => setTempEndDate(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-800 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                      />
                    </div>
                  </div>
                </div>

                {/* Divider */}
                <div className="border-t border-dashed border-slate-200 dark:border-slate-700" />

                {/* 2. Status Multi-Select */}
                <div className="space-y-2.5">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                    <Activity className="w-4 h-4 text-purple-500" />
                    Status
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { value: 'all' as const, label: 'Todos', color: 'bg-slate-400' },
                      { value: 'baixado' as const, label: 'Baixado (Pago)', color: 'bg-emerald-500' },
                      { value: 'pendente' as const, label: 'Pendente', color: 'bg-amber-500' },
                      { value: 'cancelado' as const, label: 'Cancelado', color: 'bg-red-500' },
                    ].map((opt) => {
                      const isActive = tempStatus === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setTempStatus(opt.value)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                            isActive
                              ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-600 shadow-sm scale-[1.02]'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700'
                          }`}
                        >
                          <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-white' : opt.color}`} />
                          {opt.label}
                          {isActive && <Check className="w-3 h-3" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Divider */}
                <div className="border-t border-dashed border-slate-200 dark:border-slate-700" />

                {/* 3. Category Filter */}
                <div className="space-y-2.5">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                    <Layers className="w-4 h-4 text-indigo-500" />
                    Categoria
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { value: 'all', label: 'Todas', icon: LayoutGrid },
                      { value: 'salario', label: 'Salários', icon: Briefcase },
                      { value: 'aluguel', label: 'Aluguel', icon: Building2 },
                      { value: 'insumos', label: 'Insumos', icon: Stethoscope },
                      { value: 'marketing', label: 'Marketing', icon: Laptop },
                      { value: 'impostos', label: 'Impostos', icon: Landmark },
                      { value: 'outros', label: 'Outros', icon: Package },
                    ].map((opt) => {
                      const Icon = opt.icon;
                      const isActive = tempCategory === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setTempCategory(opt.value)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                            isActive
                              ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm scale-[1.02]'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40'
                          }`}
                        >
                          <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                          {opt.label}
                          {isActive && <Check className="w-3 h-3" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Divider */}
                <div className="border-t border-dashed border-slate-200 dark:border-slate-700" />

                {/* 4. Employees / Physios */}
                <div className="space-y-2.5">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                    <UserIcon className="w-4 h-4 text-emerald-500" />
                    Funcionários
                  </label>
                  {teamList.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {teamList.map((member) => {
                        const name = member.fullName || member.name || `#${member.id}`;
                        const isActive = tempPhysios.includes(String(member.id));
                        const initials = name.split(' ').slice(0, 2).map((n: string) => n.charAt(0).toUpperCase()).join('');
                        return (
                          <button
                            key={member.id}
                            type="button"
                            onClick={() => {
                              setTempPhysios((prev) =>
                                prev.includes(String(member.id))
                                  ? prev.filter((p) => p !== String(member.id))
                                  : [...prev, String(member.id)]
                              );
                            }}
                            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                              isActive
                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm scale-[1.02]'
                                : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                            }`}
                          >
                            <span className={`w-5 h-5 rounded-full text-[9px] font-black flex items-center justify-center ${
                              isActive ? 'bg-white/20 text-white' : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                            }`}>
                              {initials}
                            </span>
                            <span className="truncate max-w-[120px]">{name.split(' ').slice(0, 2).join(' ')}</span>
                            {isActive && <Check className="w-3 h-3" />}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic">Carregando equipe...</p>
                  )}
                </div>

                {/* Divider */}
                <div className="border-t border-dashed border-slate-200 dark:border-slate-700" />

                {/* 5. Type (Entrada / Saída) */}
                <div className="space-y-2.5">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                    <Filter className="w-4 h-4 text-amber-500" />
                    Tipo
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { value: 'todos' as const, label: 'Todos', icon: LayoutGrid, desc: 'Sem filtro' },
                      { value: 'receita' as const, label: 'Entrada', icon: ArrowDownCircle, desc: 'Receitas' },
                      { value: 'despesa' as const, label: 'Saída', icon: ArrowUpCircle, desc: 'Despesas' },
                    ].map((opt) => {
                      const Icon = opt.icon;
                      const isActive = tempType === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setTempType(opt.value)}
                          className={`flex flex-col items-center gap-1.5 p-3 rounded-2xl border-2 text-xs font-bold transition-all cursor-pointer ${
                            isActive
                              ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-400 dark:border-amber-500 shadow-sm'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700'
                          }`}
                        >
                          <Icon className={`w-5 h-5 ${isActive ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'}`} />
                          <span>{opt.label}</span>
                          <span className={`text-[9px] font-medium ${isActive ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'}`}>{opt.desc}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="sticky bottom-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-t border-slate-100 dark:border-slate-800 px-5 py-4 rounded-b-3xl">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setTempStartDate('');
                      setTempEndDate('');
                      setTempStatus('all');
                      setTempCategory('all');
                      setTempType('todos');
                      setTempPhysios([]);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-500 hover:text-red-700 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 px-3 py-2 rounded-xl transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Limpar Filtros
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFilterStartDate(tempStartDate);
                      setFilterEndDate(tempEndDate);
                      setStatusFilter(tempStatus);
                      setCategoryFilter(tempCategory);
                      setFilterTypeAdvanced(tempType);
                      setFilterPhysios(tempPhysios);
                      setPage(1);
                      setShowFilterModal(false);
                    }}
                    className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold px-5 py-2.5 rounded-xl shadow-sm transition-all hover:scale-[1.02] active:scale-95 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    Aplicar Filtros
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Modal: Confirmação de Estorno / Exclusão */}
      <AnimatePresence>
        {confirmAction && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-clip">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xl max-w-md w-full overflow-clip flex flex-col"
            >
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      confirmAction.mode === 'estornar'
                        ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/80'
                        : 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/80'
                    }`}
                  >
                    {confirmAction.mode === 'estornar' ? (
                      <RotateCcw className="w-4 h-4" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {confirmAction.mode === 'estornar' ? 'Estornar baixa financeira?' : 'Excluir lançamento financeiro?'}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {confirmAction.mode === 'estornar'
                        ? 'O status voltará para Pendente'
                        : 'Esta ação não pode ser desfeita'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={confirmingAction}
                  onClick={() => setConfirmAction(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-45"
                  aria-label="Fechar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-3.5 text-[13px] text-slate-600 dark:text-slate-300">
                <div className="bg-slate-50/80 dark:bg-slate-950/90 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {confirmAction.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {confirmAction.type === 'receita' ? 'Entrada (Receita)' : 'Saída (Despesa)'}
                    </p>
                  </div>
                  <span
                    className={`text-sm font-bold font-mono tabular-nums shrink-0 ${
                      confirmAction.type === 'receita'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {confirmAction.type === 'receita' ? '+' : '-'} {formatCurrency(confirmAction.amount)}
                  </span>
                </div>

                {confirmAction.mode === 'estornar' ? (
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    Ao confirmar, a data de pagamento será removida, o lançamento voltará para{' '}
                    <strong className="text-amber-700 dark:text-amber-300">Pendente</strong> e os totais do caixa serão
                    recalculados. O registro do atendimento na agenda permanece preservado.
                  </p>
                ) : (
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    O lançamento será removido permanentemente do fluxo de caixa. Se o objetivo for apenas reabrir o
                    pagamento, prefira usar <strong className="text-slate-900 dark:text-slate-100">Estornar</strong>.
                  </p>
                )}
              </div>

              <div className="px-5 py-3.5 bg-slate-50/70 dark:bg-slate-950/50 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2 shrink-0">
                <button
                  type="button"
                  disabled={confirmingAction}
                  onClick={() => setConfirmAction(null)}
                  className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-[13px] font-medium transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={confirmingAction}
                  onClick={handleConfirmAction}
                  className={`h-9 px-4 rounded-lg text-white text-[13px] font-medium inline-flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    confirmAction.mode === 'estornar'
                      ? 'bg-amber-600 hover:bg-amber-700'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {confirmingAction ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : confirmAction.mode === 'estornar' ? (
                    <RotateCcw className="w-3.5 h-3.5" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5" />
                  )}
                  <span>{confirmAction.mode === 'estornar' ? 'Confirmar estorno' : 'Excluir lançamento'}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
