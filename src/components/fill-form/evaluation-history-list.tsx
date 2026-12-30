'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Link2,
  MessageSquare,
  Edit3,
  Trash2,
  ChevronDown,
  ChevronUp,
  Award,
  Zap,
  Camera,
  Eye,
  Save,
  Loader2,
  Check,
  Layers,
  Copy,
} from 'lucide-react';
import { CustomField, CLINICAL_PRESETS, ClinicalPreset } from '@/lib/clinical-presets';
import { ImageLightbox } from '@/components/image-lightbox';
import { api } from '@/lib/api';
import { useToast } from '@/components/toast-context';
import { FieldRenderer } from './field-renderer';
import { InteractivePainBodyMap } from '@/components/interactive-pain-body-map';
import { stripHtml } from '@/components/reports/evolution-report-modal';
import { MRCMuscleScaleSection, parseMRCTestsFromAnswers } from './mrc-muscle-scale';

export function formatTemplateTitle(title?: string): { shortTitle: string; badges: string[]; count: number } {
  if (!title) return { shortTitle: 'Avaliação Clínica', badges: [], count: 0 };
  
  const parts = title.split(' + ').map((s) => s.trim()).filter(Boolean);
  if (parts.length <= 1) {
    return { shortTitle: title, badges: parts, count: 1 };
  }
  if (parts.length === 2) {
    return { shortTitle: `${parts[0]} + ${parts[1]}`, badges: parts, count: 2 };
  }
  return {
    shortTitle: `Ficha Multidisciplinar (${parts.length} escalas)`,
    badges: parts,
    count: parts.length,
  };
}

export interface ScaleGroup {
  id: string | number;
  title: string;
  category?: string;
  fields: any[];
}

interface EvaluationHistoryListProps {
  formRecords: any[];
  patient: any;
  isAdmin: boolean;
  expandedRecordIds: number[];
  onToggleExpand: (id: number) => void;
  onStartEdit: (record: any, scale?: ScaleGroup) => void;
  onRequestDelete: (record: any) => void;
  onRecordUpdated?: (recordId: number, updatedAnswers: any) => void;
  onDuplicateRecord?: (record: any) => Promise<any> | any;
}

export const formatDateSafe = (dateString?: string) => {
  if (!dateString) return '—';
  try {
    const clean = String(dateString).split('T')[0];
    const parts = clean.split('-');
    if (parts.length === 3 && parts[0].length === 4) {
      return `${parts[2].padStart(2, '0')}/${parts[1].padStart(2, '0')}/${parts[0]}`;
    }
    const date = new Date(dateString);
    return isNaN(date.getTime()) ? dateString : date.toLocaleDateString('pt-BR');
  } catch {
    return dateString;
  }
};

export const formatDateTimeSafe = (dateStr?: string) => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    return d.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
};

export const getAnswerForField = (field: CustomField | any, answersMap: Record<string, any>, index?: number) => {
  if (!answersMap || typeof answersMap !== 'object') return undefined;

  // 1. Direct ID match
  if (field.id !== undefined && field.id !== null) {
    if (answersMap[field.id] !== undefined && answersMap[field.id] !== null && answersMap[field.id] !== '') {
      return answersMap[field.id];
    }
    const strId = String(field.id);
    if (answersMap[strId] !== undefined && answersMap[strId] !== null && answersMap[strId] !== '') {
      return answersMap[strId];
    }
  }

  // 2. Direct label match
  if (field.label) {
    if (answersMap[field.label] !== undefined && answersMap[field.label] !== null && answersMap[field.label] !== '') {
      return answersMap[field.label];
    }
    const strLabel = String(field.label);
    if (answersMap[strLabel] !== undefined && answersMap[strLabel] !== null && answersMap[strLabel] !== '') {
      return answersMap[strLabel];
    }

    // 3. Case-insensitive exact label match
    const targetLabelLower = strLabel.trim().toLowerCase();
    const foundKey = Object.keys(answersMap).find(
      (k) => k.trim().toLowerCase() === targetLabelLower
    );
    if (foundKey && answersMap[foundKey] !== undefined && answersMap[foundKey] !== null && answersMap[foundKey] !== '') {
      return answersMap[foundKey];
    }
  }

  return undefined;
};

export const parseAnswers = (rawAnswers: any): Record<string, any> => {
  if (!rawAnswers) return {};
  if (typeof rawAnswers === 'object') return rawAnswers;
  try {
    return JSON.parse(rawAnswers);
  } catch {
    return {};
  }
};

export const detectScaleForField = (field: any): { scaleTitle: string; category: string } => {
  if (field.group && typeof field.group === 'string' && field.group.trim().length > 0) {
    const g = field.group.trim();
    for (const [cat, presets] of Object.entries(CLINICAL_PRESETS)) {
      if ((presets as ClinicalPreset[]).some((p) => p.label === g || p.title === g)) {
        return { scaleTitle: g, category: cat };
      }
    }
    return { scaleTitle: g, category: 'Avaliação Clínica' };
  }

  const label = (field.label || '').toLowerCase();

  // 1. NEUROLÓGICA
  if (
    label.includes('abertura ocular') ||
    label.includes('resposta verbal') ||
    label.includes('resposta motora') ||
    label.includes('glasgow') ||
    label.includes('ocular') ||
    label.includes('verbal')
  ) {
    return { scaleTitle: 'Escala de Coma de Glasgow', category: 'Neurológica' };
  }

  if (
    label.includes('espasticidade') ||
    label.includes('ashworth') ||
    label.includes('segmento avaliado') ||
    label.includes('membro avaliado')
  ) {
    return { scaleTitle: 'Escala de Ashworth Modificada', category: 'Neurológica' };
  }

  if (
    label.includes('rolar para o lado') ||
    label.includes('sentar-se a partir de deitado') ||
    label.includes('equilíbrio na posição sentada') ||
    label.includes('equilibrio na posicao sentada') ||
    label.includes('tct')
  ) {
    return { scaleTitle: 'Módulo do Controle de Tronco (TCT)', category: 'Neurológica' };
  }

  if (
    label.includes('prep 2') ||
    label.includes('prep2') ||
    label.includes('escore safe') ||
    label.includes('preditor pós avc') ||
    label.includes('preditor pos avc') ||
    (label.includes('abdução do ombro') && label.includes('mrc')) ||
    (label.includes('extensão dos dedos') && label.includes('mrc'))
  ) {
    return { scaleTitle: 'PREP 2 - Preditor Pós-AVC', category: 'Neurológica' };
  }

  // 2. CARDIORRESPIRATÓRIA
  if (
    label.includes('mmrc') ||
    (label.includes('dispneia') && (label.includes('grau 0') || label.includes('grau 1') || label.includes('mrc')))
  ) {
    return { scaleTitle: 'Escala de Dispneia - mMRC', category: 'Cardiorrespiratória' };
  }

  if (label.includes('nyha') || label.includes('classe funcional') || label.includes('insuficiência cardíaca')) {
    return { scaleTitle: 'Classificação Funcional - NYHA', category: 'Cardiorrespiratória' };
  }

  if (
    label.includes('pimáx') ||
    label.includes('pimax') ||
    label.includes('pemáx') ||
    label.includes('pemax') ||
    label.includes('manovacuometria')
  ) {
    return { scaleTitle: 'Manovacuometria (PImáx/PEmáx)', category: 'Cardiorrespiratória' };
  }

  if (
    label.includes('peak flow') ||
    label.includes('pfe') ||
    label.includes('pft') ||
    label.includes('fluxo de tosse') ||
    label.includes('pico de fluxo')
  ) {
    return { scaleTitle: 'Peak Flow (PFE) e Pico de Fluxo de Tosse (PFT)', category: 'Cardiorrespiratória' };
  }

  if (
    label.includes('spo2') ||
    label.includes('fc basal') ||
    label.includes('tc6') ||
    label.includes('caminhada de 6') ||
    label.includes('distância total percorrida') ||
    label.includes('distancia total percorrida')
  ) {
    return { scaleTitle: 'Teste TC6 (6 Minutos)', category: 'Cardiorrespiratória' };
  }

  // 3. EQUILÍBRIO
  if (
    label.includes('tempo de execução (tug)') ||
    label.includes('tempo de execucao') ||
    label.includes('risco de quedas') ||
    label.includes('dispositivo de marcha') ||
    label.includes('utilização de o2') ||
    label.includes('utilizacao de o2') ||
    label.includes('quantidade de o2') ||
    label.includes('tug')
  ) {
    return { scaleTitle: 'Teste TUG (Timed Up and Go)', category: 'Equilíbrio' };
  }

  if (
    label.includes('berg') ||
    label.includes('apoio unipodal') ||
    label.includes('olhos fechados') ||
    label.includes('degrau') ||
    label.includes('tandem') ||
    /^\d+\.\s*(posição|permanecer|transfer|alcançar|pegar|virar|girar|posicionar)/i.test(label)
  ) {
    return { scaleTitle: 'Escala de Berg (BBS)', category: 'Equilíbrio' };
  }

  // 4. QUALIDADE DE VIDA E AUTONOMIA
  if (
    label.includes('higiene') ||
    label.includes('banho') ||
    label.includes('alimentação') ||
    label.includes('alimentacao') ||
    label.includes('toalete') ||
    label.includes('vaso sanitário') ||
    label.includes('vaso sanitario') ||
    label.includes('escadas') ||
    label.includes('vestuário') ||
    label.includes('vestuario') ||
    label.includes('esfincteriano') ||
    label.includes('bexiga') ||
    label.includes('intestino') ||
    label.includes('deambulação') ||
    label.includes('deambulacao') ||
    label.includes('transferências') ||
    label.includes('transferencias') ||
    label.includes('barthel')
  ) {
    return { scaleTitle: 'Índice de Barthel', category: 'Qualidade de Vida e Autonomia' };
  }

  if (
    label.includes('sf-36') ||
    label.includes('sf36') ||
    label.includes('saúde é') ||
    label.includes('há um ano atrás') ||
    label.includes('atividades rigorosas')
  ) {
    return { scaleTitle: 'Qualidade de Vida (SF-36)', category: 'Qualidade de Vida e Autonomia' };
  }

  if (
    label.includes('psqi') ||
    label.includes('sono') ||
    label.includes('deitar') ||
    label.includes('adormecer') ||
    label.includes('acordou no meio')
  ) {
    return { scaleTitle: 'Qualidade do Sono (PSQI)', category: 'Qualidade de Vida e Autonomia' };
  }

  // 5. DOR
  if (
    label.includes('body map') ||
    label.includes('regiões anatômicas') ||
    label.includes('característica da dor') ||
    label.includes('irradiação da dor') ||
    label.includes('fatores de piora')
  ) {
    return { scaleTitle: 'Pontos e Mapeamento de Dor (Body Map)', category: 'Dor' };
  }

  if (
    label.includes('eva') ||
    label.includes('intensidade da dor') ||
    label.includes('local principal da dor') ||
    label.includes('frequência / pior')
  ) {
    return { scaleTitle: 'Escala Visual Analógica (EVA)', category: 'Dor' };
  }

  // 6. FORÇA MUSCULAR
  if (
    label.includes('preensão') ||
    label.includes('preensao') ||
    label.includes('dinamometria') ||
    label.includes('dinamom') ||
    label.includes('fpm') ||
    label.includes('fpp') ||
    label.includes('mão dominante') ||
    label.includes('mao dominante')
  ) {
    return { scaleTitle: 'Força de Preensão Palmar (Dinamometria FPM)', category: 'Força Muscular' };
  }

  if (
    label.includes('flexão do braço') ||
    label.includes('extensão do braço') ||
    label.includes('abdução de ombro') ||
    label.includes('iliopsoas') ||
    label.includes('isquiotibiais') ||
    label.includes('quadríceps') ||
    label.includes('músculo específico') ||
    label.includes('musculo especifico') ||
    label.includes('força muscular') ||
    label.includes('mrc')
  ) {
    return { scaleTitle: 'Escala de Força Muscular (MRC)', category: 'Força Muscular' };
  }

  // 7. POSTURAL
  if (
    label.includes('desvios posturais') ||
    label.includes('conduta postural') ||
    label.includes('triângulo de tales') ||
    label.includes('triangulo de tales') ||
    label.includes('postural')
  ) {
    return { scaleTitle: 'Avaliação Postural Global', category: 'Postural' };
  }

  // 8. COMPOSIÇÃO CORPORAL / BIOIMPEDÂNCIA
  if (
    label.includes('bioimpedância') ||
    label.includes('bioimpedancia') ||
    label.includes('gordura corporal') ||
    label.includes('massa muscular') ||
    label.includes('água corporal') ||
    label.includes('gordura visceral') ||
    label.includes('taxa metabólica') ||
    label.includes('idade metabólica') ||
    label.includes('imc')
  ) {
    return { scaleTitle: 'Avaliação por Bioimpedância', category: 'Composição Corporal / Bioimpedância' };
  }

  if (
    label.includes('foto anterior') ||
    label.includes('foto posterior') ||
    label.includes('foto lateral') ||
    label.includes('registro fotográfico') ||
    label.includes('fotografico')
  ) {
    return {
      scaleTitle: 'Registro Fotográfico (Fotos Anterior, Posterior e Laterais)',
      category: 'Composição Corporal / Bioimpedância',
    };
  }

  // 9. GONIOMETRIA
  if (
    label.includes('flexão') ||
    label.includes('extensão') ||
    label.includes('abdução') ||
    label.includes('adução') ||
    label.includes('pronação') ||
    label.includes('supinação') ||
    label.includes('goniometria')
  ) {
    return { scaleTitle: 'Goniometria Articular', category: 'Goniometria' };
  }

  return { scaleTitle: 'Avaliação Geral', category: 'Geral' };
};

export const extractScaleGroups = (template: any): ScaleGroup[] => {
  if (!template) return [];
  const scaleGroups: ScaleGroup[] = [];
  const rawModules =
    template.modules && Array.isArray(template.modules) && template.modules.length > 0 ? template.modules : [template];

  if (rawModules.length > 1) {
    rawModules.forEach((mod: any, mIdx: number) => {
      const rawFields = mod.fields || [];
      if (!Array.isArray(rawFields) || rawFields.length === 0) return;
      const parsedFields = rawFields.map((f: any) => {
        let parsedOpts = f.options;
        if (typeof parsedOpts === 'string') {
          try {
            parsedOpts = JSON.parse(parsedOpts);
          } catch {
            parsedOpts = [];
          }
        }
        return { ...f, options: parsedOpts || [] };
      });

      scaleGroups.push({
        id: mod.id || mIdx,
        title: mod.name || template.title || 'Escala Clínica',
        category: mod.category || template.category || 'Avaliação Clínica',
        fields: parsedFields,
      });
    });
    return scaleGroups;
  }

  const singleMod = rawModules[0] || template;
  const rawFields = singleMod.fields || template.fields || [];
  if (!Array.isArray(rawFields) || rawFields.length === 0) return [];

  const parsedFields = rawFields.map((f: any) => {
    let parsedOpts = f.options;
    if (typeof parsedOpts === 'string') {
      try {
        parsedOpts = JSON.parse(parsedOpts);
      } catch {
        parsedOpts = [];
      }
    }
    return { ...f, options: parsedOpts || [] };
  });

  const groupedMap: Map<string, { category: string; fields: any[] }> = new Map();

  parsedFields.forEach((field: any) => {
    const { scaleTitle, category } = detectScaleForField(field);
    if (!groupedMap.has(scaleTitle)) {
      groupedMap.set(scaleTitle, { category, fields: [] });
    }
    groupedMap.get(scaleTitle)!.fields.push(field);
  });

  if (groupedMap.size === 1 && groupedMap.has('Avaliação Geral')) {
    scaleGroups.push({
      id: singleMod.id || 0,
      title: singleMod.name || template.title || 'Escala Clínica',
      category: singleMod.category || template.category || 'Avaliação Clínica',
      fields: parsedFields,
    });
  } else {
    let gIdx = 0;
    groupedMap.forEach((info, scaleTitle) => {
      scaleGroups.push({
        id: `${singleMod.id || 0}_${gIdx++}`,
        title: scaleTitle,
        category: info.category,
        fields: info.fields,
      });
    });
  }

  return scaleGroups;
};

export interface ScaleBadge {
  label: string;
  score: string;
  badgeClass: string;
}

export const calculateScaleBadge = (
  scale: ScaleGroup,
  recAnswers: Record<string, any>
): ScaleBadge | null => {
  const scaleTitle = (scale.title || '').toLowerCase();
  const fields = scale.fields || [];

  const getAnswerPoints = (val: any): number => {
    if (val === undefined || val === null || val === '') return 0;
    if (typeof val === 'number') return val;
    const str = String(val).trim();
    const match = str.match(/^(\d+(\.\d+)?)/);
    if (match) {
      return parseFloat(match[1]);
    }
    return 0;
  };

  // 1. Glasgow (3 a 15 pts)
  if (
    scaleTitle.includes('glasgow') ||
    fields.some((f) => {
      const l = (f.label || '').toLowerCase();
      return l.includes('ocular') || l.includes('verbal') || l.includes('motora');
    })
  ) {
    let total = 0;
    let answered = 0;
    fields.forEach((f, idx) => {
      const ans = getAnswerForField(f, recAnswers, idx);
      if (ans !== undefined && ans !== null && ans !== '') {
        const pts = getAnswerPoints(ans);
        if (pts > 0) {
          total += pts;
          answered++;
        }
      }
    });
    if (answered > 0) {
      return {
        label: 'GLASGOW',
        score: `${total} / 15 pts`,
        badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
      };
    }
  }

  // 2. Barthel (0 a 100 pts)
  if (
    scaleTitle.includes('barthel') ||
    fields.some((f) => {
      const l = (f.label || '').toLowerCase();
      return l.includes('higiene') || l.includes('banho') || l.includes('deambulação') || l.includes('transferências');
    })
  ) {
    let total = 0;
    let answered = 0;
    fields.forEach((f, idx) => {
      const ans = getAnswerForField(f, recAnswers, idx);
      if (ans !== undefined && ans !== null && ans !== '') {
        total += getAnswerPoints(ans);
        answered++;
      }
    });
    if (answered > 0) {
      return {
        label: 'BARTHEL',
        score: `${total} / 100 pts`,
        badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      };
    }
  }

  // NIHSS - National Institutes of Health Stroke Scale (0 a 42 pts)
  if (
    scaleTitle.includes('nihss') ||
    scaleTitle.includes('nih') ||
    fields.some((f) => {
      const l = (f.label || '').toLowerCase();
      return l.includes('nível de consciência') || l.includes('paralisia facial') || l.includes('ataxia');
    })
  ) {
    let total = 0;
    let answered = 0;
    fields.forEach((f, idx) => {
      const ans = getAnswerForField(f, recAnswers, idx);
      if (ans !== undefined && ans !== null && ans !== '') {
        const str = String(ans).trim();
        if (!str.toUpperCase().startsWith('NT')) {
          total += getAnswerPoints(ans);
        }
        answered++;
      }
    });
    if (answered > 0) {
      const severity =
        total === 0
          ? 'Normal'
          : total <= 4
          ? 'Leve'
          : total <= 15
          ? 'Moderado'
          : total <= 20
          ? 'Mod-Grave'
          : 'Grave';

      const badgeColor =
        total === 0
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : total <= 4
          ? 'bg-blue-50 text-blue-700 border-blue-200'
          : total <= 15
          ? 'bg-amber-50 text-amber-700 border-amber-200'
          : total <= 20
          ? 'bg-orange-50 text-orange-700 border-orange-200'
          : 'bg-red-50 text-red-700 border-red-200';

      return {
        label: `NIHSS (${severity})`,
        score: `${total} / 42 pts`,
        badgeClass: badgeColor,
      };
    }
  }

  // 3. Tronco TCT (0 a 100 pts)
  if (
    scaleTitle.includes('tronco') ||
    scaleTitle.includes('tct') ||
    fields.some((f) => (f.label || '').toLowerCase().includes('rolar para o lado'))
  ) {
    let total = 0;
    let answered = 0;
    fields.forEach((f, idx) => {
      const ans = getAnswerForField(f, recAnswers, idx);
      if (ans !== undefined && ans !== null && ans !== '') {
        const str = String(ans).trim();
        if (str.startsWith('25')) total += 25;
        else if (str.startsWith('12')) total += 12;
        else if (str.startsWith('0')) total += 0;
        else total += getAnswerPoints(ans);
        answered++;
      }
    });
    if (answered > 0) {
      return {
        label: 'TRONCO TCT',
        score: `${total} / 100 pts`,
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };
    }
  }

  // 4. Berg (0 a 56 pts)
  if (
    scaleTitle.includes('berg') ||
    fields.some((f) => (f.label || '').toLowerCase().includes('permanecer em pé sem apoio'))
  ) {
    let total = 0;
    let answered = 0;
    fields.forEach((f, idx) => {
      const ans = getAnswerForField(f, recAnswers, idx);
      if (ans !== undefined && ans !== null && ans !== '') {
        total += getAnswerPoints(ans);
        answered++;
      }
    });
    if (answered > 0) {
      return {
        label: 'BERG',
        score: `${total} / 56 pts`,
        badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
      };
    }
  }

  // 5. Ashworth (Espasticidade)
  if (
    scaleTitle.includes('ashworth') ||
    scaleTitle.includes('espasticidade') ||
    fields.some((f) => (f.label || '').toLowerCase().includes('espasticidade'))
  ) {
    const grauField = fields.find((f) => {
      const l = (f.label || '').toLowerCase();
      return l.includes('grau') || l.includes('espasticidade');
    });
    if (grauField) {
      const ans = getAnswerForField(grauField, recAnswers);
      if (ans !== undefined && ans !== null && ans !== '') {
        const grauStr = String(ans).split(' - ')[0].replace(/^grau\s*/i, '').trim();
        return {
          label: 'ASHWORTH',
          score: `Grau ${grauStr}`,
          badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
        };
      }
    }
  }

  // 6. TUG (Tempo de execução)
  if (
    scaleTitle.includes('tug') ||
    scaleTitle.includes('timed up') ||
    fields.some((f) => (f.label || '').toLowerCase().includes('tempo de execução'))
  ) {
    const timeField = fields.find((f) => {
      const l = (f.label || '').toLowerCase();
      return l.includes('tempo de execução') || l.includes('tempo de execucao') || l.includes('tug');
    });
    if (timeField) {
      const ans = getAnswerForField(timeField, recAnswers);
      if (ans !== undefined && ans !== null && ans !== '') {
        const num = parseFloat(String(ans).replace(',', '.'));
        if (!isNaN(num)) {
          return {
            label: 'TUG',
            score: `${num} seg`,
            badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
          };
        }
      }
    }
  }

  // 7. EVA (0 a 10)
  if (
    scaleTitle.includes('eva') ||
    scaleTitle.includes('escala visual') ||
    scaleTitle.includes('dor') ||
    scaleTitle.includes('pain') ||
    fields.some((f) => (f.label || '').toLowerCase().includes('eva') || (f.label || '').toLowerCase().includes('intensidade da dor') || f.fieldType === 'scale_0_10') ||
    recAnswers.painScale !== undefined ||
    recAnswers.pain_scale !== undefined
  ) {
    let rawAns = recAnswers.painScale ?? recAnswers.pain_scale;
    if (rawAns === undefined || rawAns === null || rawAns === '') {
      const evaField =
        fields.find((f) => {
          const l = (f.label || '').toLowerCase();
          return l.includes('intensidade') || l.includes('escala eva') || (l.includes('eva') && !l.includes('reavalia'));
        }) ||
        fields.find((f) => f.fieldType === 'scale_0_10') ||
        fields.find((f) => {
          const l = (f.label || '').toLowerCase();
          return l.includes('dor') && !l.includes('tipo') && !l.includes('caracter') && !l.includes('irradia') && !l.includes('ponto') && !l.includes('body');
        });

      if (evaField) {
        rawAns = getAnswerForField(evaField, recAnswers);
      }
    }

    if (rawAns !== undefined && rawAns !== null && rawAns !== '') {
      const cleanVal = String(rawAns).replace(/[^\d.]/g, '');
      const num = cleanVal !== '' ? parseFloat(cleanVal) : NaN;
      if (!isNaN(num) && num >= 0 && num <= 10) {
        return {
          label: 'EVA',
          score: `${num} / 10`,
          badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
        };
      }
    }
  }

  // 8. mMRC (0 a 4)
  if (scaleTitle.includes('mmrc') || scaleTitle.includes('dispneia')) {
    const mmrcField = fields.find((f) => (f.label || '').toLowerCase().includes('dispneia') || (f.label || '').toLowerCase().includes('mmrc'));
    if (mmrcField) {
      const ans = getAnswerForField(mmrcField, recAnswers);
      if (ans !== undefined && ans !== null && ans !== '') {
        const str = String(ans).split(' - ')[0].trim();
        return {
          label: 'mMRC',
          score: str.includes('Grau') ? str : `Grau ${str}`,
          badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
        };
      }
    }
  }

  // 9. NYHA
  if (scaleTitle.includes('nyha') || scaleTitle.includes('classe funcional')) {
    const nyhaField = fields.find((f) => (f.label || '').toLowerCase().includes('nyha') || (f.label || '').toLowerCase().includes('classe'));
    if (nyhaField) {
      const ans = getAnswerForField(nyhaField, recAnswers);
      if (ans !== undefined && ans !== null && ans !== '') {
        const str = String(ans).split(' - ')[0].trim();
        return {
          label: 'NYHA',
          score: str,
          badgeClass: 'bg-red-50 text-red-700 border-red-200',
        };
      }
    }
  }

  // 10. Manovacuometria
  if (scaleTitle.includes('manovacuometria') || scaleTitle.includes('pimáx') || scaleTitle.includes('pimax')) {
    const piField = fields.find((f) => (f.label || '').toLowerCase().includes('pimáx medida') || (f.label || '').toLowerCase().includes('pimax'));
    const peField = fields.find((f) => (f.label || '').toLowerCase().includes('pemáx medida') || (f.label || '').toLowerCase().includes('pemax'));
    const piVal = piField ? getAnswerForField(piField, recAnswers) : null;
    const peVal = peField ? getAnswerForField(peField, recAnswers) : null;
    if (piVal || peVal) {
      return {
        label: 'MANOVACUO',
        score: `PI: ${piVal || '—'} | PE: ${peVal || '—'} cmH2O`,
        badgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
      };
    }
  }

  // 11. TC6
  if (scaleTitle.includes('tc6') || scaleTitle.includes('6 minutos')) {
    const distField = fields.find((f) => (f.label || '').toLowerCase().includes('distância') || (f.label || '').toLowerCase().includes('distancia'));
    if (distField) {
      const ans = getAnswerForField(distField, recAnswers);
      if (ans !== undefined && ans !== null && ans !== '') {
        return {
          label: 'TC6',
          score: `${ans} m`,
          badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
        };
      }
    }
  }

  // 12. Força Muscular MRC
  if (scaleTitle.includes('força muscular') || (scaleTitle.includes('mrc') && !scaleTitle.includes('dispneia'))) {
    const mrcTests = parseMRCTestsFromAnswers(recAnswers);
    if (mrcTests.length > 0) {
      let total = 0;
      let count = 0;
      mrcTests.forEach((t) => {
        if (t.score) {
          total += getAnswerPoints(t.score);
          count++;
        }
      });
      if (count > 0) {
        return {
          label: 'MRC FORÇA',
          score: `${total} / ${count * 5} pts (${count} testes)`,
          badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        };
      }
    }

    const mrcFields = fields.filter((f) => {
      const l = (f.label || '').toLowerCase();
      return !l.includes('específico') && !l.includes('especifico') && !l.includes('obs');
    });
    let total = 0;
    let count = 0;
    mrcFields.forEach((f, idx) => {
      const ans = getAnswerForField(f, recAnswers, idx);
      if (ans !== undefined && ans !== null && ans !== '') {
        total += getAnswerPoints(ans);
        count++;
      }
    });
    if (count > 0) {
      return {
        label: 'MRC FORÇA',
        score: `${total} / ${count * 5} pts`,
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };
    }
  }

  // 13. Bioimpedância
  if (scaleTitle.includes('bioimpedância') || scaleTitle.includes('bioimpedancia')) {
    const pesoField = fields.find((f) => (f.label || '').toLowerCase().includes('peso'));
    const fatField = fields.find((f) => (f.label || '').toLowerCase().includes('% de gordura'));
    const pesoVal = pesoField ? getAnswerForField(pesoField, recAnswers) : null;
    const fatVal = fatField ? getAnswerForField(fatField, recAnswers) : null;
    if (pesoVal || fatVal) {
      return {
        label: 'BIOIMPEDÂNCIA',
        score: `${pesoVal ? `${pesoVal}kg` : ''}${pesoVal && fatVal ? ' | ' : ''}${fatVal ? `${fatVal}% gord.` : ''}`,
        badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
      };
    }
  }

  return null;
};

export function EvaluationHistoryList({
  formRecords,
  patient,
  isAdmin,
  expandedRecordIds,
  onToggleExpand,
  onStartEdit,
  onRequestDelete,
  onRecordUpdated,
  onDuplicateRecord,
}: EvaluationHistoryListProps) {
  const { toast } = useToast();
  const [lightboxImages, setLightboxImages] = useState<string[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [collapsedScales, setCollapsedScales] = useState<Record<string, boolean>>({});
  const [loadedDetails, setLoadedDetails] = useState<Record<number, any>>({});
  const [loadingDetailsIds, setLoadingDetailsIds] = useState<number[]>([]);
  const [duplicatingRecordId, setDuplicatingRecordId] = useState<number | null>(null);

  // Inline scale editing state
  const [editingScaleKey, setEditingScaleKey] = useState<string | null>(null);
  const [editingAnswers, setEditingAnswers] = useState<Record<string, any>>({});
  const [savingScale, setSavingScale] = useState(false);

  const fetchRecordDetails = async (recordId: number) => {
    try {
      const res = await api
        .get(`/patients/${patient?.id}/form-records/${recordId}`)
        .catch(() => api.get(`/form-records/${recordId}`));
      const data = res?.data || res;
      if (data && data.id) {
        setLoadedDetails((prev) => ({ ...prev, [recordId]: data }));
        if (data.answers) {
          onRecordUpdated?.(recordId, data.answers);
        }
        return data;
      }
    } catch (err) {
      console.error('Erro ao carregar detalhes completos da avaliação:', err);
    }
    return null;
  };

  const handleToggleAccordion = async (record: any) => {
    const isCurrentlyExpanded = expandedRecordIds.includes(record.id);
    onToggleExpand(record.id);

    // If opening and details are not yet loaded:
    const hasDetails = record.detailsLoaded || (record.answers && record.template?.modules?.length > 0) || loadedDetails[record.id];
    if (!isCurrentlyExpanded && !hasDetails) {
      setLoadingDetailsIds((prev) => [...prev, record.id]);
      try {
        await fetchRecordDetails(record.id);
      } finally {
        setLoadingDetailsIds((prev) => prev.filter((id) => id !== record.id));
      }
    }
  };

  const handleEditWholeRecord = async (record: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const effectiveRecord = loadedDetails[record.id] || record;
    if (!effectiveRecord.answers || !effectiveRecord.detailsLoaded) {
      setLoadingDetailsIds((prev) => [...prev, record.id]);
      try {
        const fullData = await fetchRecordDetails(record.id);
        if (fullData) {
          onStartEdit(fullData);
          return;
        }
      } finally {
        setLoadingDetailsIds((prev) => prev.filter((id) => id !== record.id));
      }
    }
    onStartEdit(effectiveRecord);
  };

  const handleDuplicate = async (record: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (duplicatingRecordId) return;

    setDuplicatingRecordId(record.id);
    try {
      const effectiveRecord = loadedDetails[record.id] || record;
      let fullData = effectiveRecord;
      if (!effectiveRecord.answers || !effectiveRecord.detailsLoaded) {
        const fetched = await fetchRecordDetails(record.id);
        if (fetched) fullData = fetched;
      }
      if (onDuplicateRecord) {
        const created = await onDuplicateRecord(fullData);
        if (created && created.id) {
          await fetchRecordDetails(created.id);
        }
      }
    } catch (err: any) {
      console.error('Erro ao duplicar avaliação:', err);
    } finally {
      setDuplicatingRecordId(null);
    }
  };

  const toggleScaleCollapse = (key: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setCollapsedScales((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleStartEditScale = (record: any, scale: ScaleGroup, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const scaleKey = `${record.id}_${scale.id}`;
    setEditingScaleKey(scaleKey);
    const effectiveRecord = loadedDetails[record.id] || record;
    const currentAnswers = parseAnswers(effectiveRecord.answers);
    const parsedMrc = parseMRCTestsFromAnswers(currentAnswers);
    if (parsedMrc.length > 0 && !currentAnswers.mrc_tests) {
      currentAnswers.mrc_tests = parsedMrc;
    }
    setEditingAnswers({ ...currentAnswers });

    // Ensure scale sub-accordion is expanded
    setCollapsedScales((prev) => ({
      ...prev,
      [scaleKey]: false,
    }));
  };

  const handleCancelEditScale = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingScaleKey(null);
    setEditingAnswers({});
  };

  const handleSaveScale = async (record: any, scale: ScaleGroup, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();

    const isMRCScale =
      (scale.title || '').toLowerCase().includes('força muscular') ||
      ((scale.title || '').toLowerCase().includes('mrc') && !(scale.title || '').toLowerCase().includes('dispne'));

    if (isMRCScale) {
      const mrcTests = parseMRCTestsFromAnswers(editingAnswers);
      for (let i = 0; i < mrcTests.length; i++) {
        const t = mrcTests[i];
        const num = i + 1;
        const movName =
          t.movement === 'Outro Músculo / Movimento Específico' ? t.customMovement?.trim() : t.movement;
        if (!movName) {
          toast({
            title: 'Campo Obrigatório',
            description: `Selecione o Nome do Movimento no Teste #${num} de Força Muscular.`,
            type: 'warning',
          });
          return;
        }
        if (!t.side) {
          toast({
            title: 'Campo Obrigatório',
            description: `Selecione o Lado (Direito ou Esquerdo) no Teste #${num} de Força Muscular.`,
            type: 'warning',
          });
          return;
        }
        if (!t.observation) {
          toast({
            title: 'Campo Obrigatório',
            description: `Selecione a Observação (Sim ou Não) no Teste #${num} de Força Muscular.`,
            type: 'warning',
          });
          return;
        }
        if (!t.score) {
          toast({
            title: 'Campo Obrigatório',
            description: `Selecione o Grau de Força (0 a 5) no Teste #${num} de Força Muscular.`,
            type: 'warning',
          });
          return;
        }
      }
    }

    setSavingScale(true);

    try {
      const effectiveRecord = loadedDetails[record.id] || record;
      const updatedAnswers = { ...parseAnswers(effectiveRecord.answers), ...editingAnswers };

      // Update via API
      await api.put(`/patients/${patient.id}/form-records/${record.id}`, {
        answers: updatedAnswers,
      });

      // Update local record answers
      effectiveRecord.answers = updatedAnswers;
      setLoadedDetails((prev) => ({
        ...prev,
        [record.id]: {
          ...(prev[record.id] || record),
          answers: updatedAnswers,
        },
      }));

      toast({
        title: 'Escala Atualizada!',
        description: `As alterações da escala "${scale.title}" foram salvas com sucesso.`,
        type: 'success',
      });

      setEditingScaleKey(null);
      setEditingAnswers({});
      onRecordUpdated?.(record.id, updatedAnswers);
    } catch (err: any) {
      toast({
        title: 'Erro ao salvar escala',
        description: err?.response?.data?.error || 'Não foi possível salvar as alterações da escala.',
        type: 'error',
      });
    } finally {
      setSavingScale(false);
    }
  };

  const getSignUrl = (token?: string) => {
    if (!token) return '';
    if (typeof window !== 'undefined') {
      return `${window.location.origin}/assinar/${token}`;
    }
    return `/assinar/${token}`;
  };

  const handleCopySignLink = (e: React.MouseEvent, token?: string) => {
    e.stopPropagation();
    if (!token) return;
    const url = getSignUrl(token);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
    }
  };

  const handleSendWhatsApp = (e: React.MouseEvent, token?: string, patientName?: string, phone?: string) => {
    e.stopPropagation();
    if (!token) return;
    const url = getSignUrl(token);
    const cleanPhone = (phone || '').replace(/\D/g, '');
    const pName = patientName || patient?.fullName || patient?.name || 'Paciente';
    const msg = encodeURIComponent(
      `Olá ${pName}! Segue o link para você visualizar e assinar digitalmente sua avaliação fisioterapêutica:\n\n${url}\n\nPor favor, acesse o link para conferir o resumo e registrar sua assinatura.`
    );
    const waUrl =
      cleanPhone.length >= 10 ? `https://wa.me/55${cleanPhone}?text=${msg}` : `https://api.whatsapp.com/send?text=${msg}`;
    window.open(waUrl, '_blank');
  };

  return (
    <div className="space-y-4">
      {formRecords.map((record, index) => {
        const isExpanded = expandedRecordIds.includes(record.id);
        const isLoadingThisRecord = loadingDetailsIds.includes(record.id);
        const effectiveRecord = loadedDetails[record.id] || record;
        const isSigned = (effectiveRecord.signatureStatus || effectiveRecord.signature_status) === 'assinado';
        const sigToken = effectiveRecord.signatureToken || effectiveRecord.signature_token;
        const rDate = effectiveRecord.recordDate || effectiveRecord.record_date || effectiveRecord.createdAt;
        const formattedDate = formatDateSafe(rDate);
        const recordScales = extractScaleGroups(effectiveRecord.template);
        const recAnswers = parseAnswers(effectiveRecord.answers);

        let recordImages: string[] = [];
        if (Array.isArray(effectiveRecord.images)) {
          recordImages = effectiveRecord.images;
        } else if (typeof effectiveRecord.images === 'string') {
          try {
            const parsed = JSON.parse(effectiveRecord.images);
            if (Array.isArray(parsed)) recordImages = parsed;
          } catch {
            if (effectiveRecord.images.startsWith('data:') || effectiveRecord.images.startsWith('http')) {
              recordImages = [effectiveRecord.images];
            }
          }
        }
        if (recordImages.length === 0 && recAnswers?.images && Array.isArray(recAnswers.images)) {
          recordImages = recAnswers.images;
        }
        if (recordImages.length === 0 && recAnswers?.photoData && typeof recAnswers.photoData === 'string') {
          recordImages = [recAnswers.photoData];
        }

        const imagesCount = effectiveRecord.imagesCount ?? recordImages.length;

        return (
          <div
            key={record.id}
            className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-sm overflow-hidden transition-all hover:border-slate-300 dark:hover:border-slate-700"
          >
            {/* Header Accordion */}
            <div
              onClick={() => handleToggleAccordion(record)}
              className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors select-none"
            >
              <div className="flex items-center space-x-3.5">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-black text-sm shadow-xs shrink-0">
                  #{formRecords.length - index}
                </div>

                <div className="space-y-1 min-w-0">
                  <div className="flex items-center flex-wrap gap-2">
                    <h4 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-slate-100">
                      {formRecords.length - index === 1
                        ? '1ª Avaliação Inicial'
                        : `${formRecords.length - index}ª Reavaliação`}
                    </h4>
                    <span className="text-xs text-slate-400 font-mono flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {formattedDate}
                    </span>
                  </div>

                  <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span
                      className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        isSigned
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
                          : 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800'
                      }`}
                    >
                      {isSigned ? <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> : <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400" />}
                      <span>{isSigned ? 'Assinatura Registrada' : 'Assinatura Pendente'}</span>
                    </span>

                    {imagesCount > 0 && (
                      <>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-blue-600">
                          <Camera className="w-3 h-3" />
                          {imagesCount} foto(s)
                        </span>
                      </>
                    )}
                    {record.template?.title && (() => {
                      const { shortTitle, badges, count } = formatTemplateTitle(record.template.title);
                      if (count <= 1) {
                        return (
                          <>
                            <span>•</span>
                            <span className="font-semibold text-slate-700 dark:text-slate-300">{shortTitle}</span>
                          </>
                        );
                      }
                      return (
                        <>
                          <span>•</span>
                          <span
                            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold border border-indigo-200/80 dark:border-indigo-800 text-[11px]"
                            title={`Módulos aplicados:\n• ${badges.join('\n• ')}`}
                          >
                            <Layers className="w-3 h-3 text-indigo-500 shrink-0" />
                            <span>{count} escalas / módulos</span>
                          </span>
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {/* Actions & Chevron */}
              <div className="flex items-center space-x-2 shrink-0 self-end md:self-auto">
                {/* Share Link Buttons */}
                {sigToken && (
                  <div className="flex items-center space-x-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={(e) => handleCopySignLink(e, sigToken)}
                      className="p-2 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-2xs"
                      title="Copiar link para o paciente assinar"
                    >
                      <Link2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) =>
                        handleSendWhatsApp(e, sigToken, patient?.fullName || patient?.name, patient?.phone)
                      }
                      className="p-2 text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 rounded-xl transition-colors cursor-pointer border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/40 shadow-2xs"
                      title="Enviar link de assinatura via WhatsApp"
                    >
                      <MessageSquare className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {onDuplicateRecord && (
                  <button
                    type="button"
                    onClick={(e) => handleDuplicate(record, e)}
                    disabled={duplicatingRecordId === record.id}
                    className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                    title="Duplicar Avaliação"
                    aria-label="Duplicar Avaliação"
                  >
                    {duplicatingRecordId === record.id ? (
                      <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={(e) => handleEditWholeRecord(record, e)}
                  disabled={isLoadingThisRecord}
                  className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                  title="Editar Toda a Avaliação"
                  aria-label="Editar Toda a Avaliação"
                >
                  {isLoadingThisRecord ? (
                    <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
                  ) : (
                    <Edit3 className="w-4 h-4" />
                  )}
                </button>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRequestDelete(record);
                    }}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                    title="Excluir Avaliação"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}

                <div className="p-2 text-slate-400">
                  {isExpanded && isLoadingThisRecord ? (
                    <Loader2 className="w-5 h-5 text-blue-600 dark:text-cyan-400 animate-spin" />
                  ) : (
                    <ChevronDown
                      className={`w-5 h-5 transition-transform duration-200 ${
                        isExpanded ? 'rotate-180 text-blue-600 dark:text-cyan-400' : ''
                      }`}
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Accordion Body */}
            <AnimatePresence initial={false}>
              {isExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                  className="overflow-hidden"
                >
                  <div className="px-4 pb-5 sm:px-6 sm:pb-6 space-y-5 border-t border-slate-100 dark:border-slate-800 pt-5 bg-slate-50/40 dark:bg-slate-950/40">
                  {isLoadingThisRecord && !effectiveRecord.answers ? (
                    <div className="p-10 flex flex-col items-center justify-center space-y-3 text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                      <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Carregando detalhes clínicos e escalas da avaliação...</span>
                      <span className="text-[11px] text-slate-400">Buscando dados sob demanda para máxima performance</span>
                    </div>
                  ) : (
                    <>
                      {/* Status Banner */}
                  <div
                    className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                      isSigned
                        ? 'bg-emerald-50/60 dark:bg-emerald-950/40 border-emerald-200/80 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-200'
                        : 'bg-amber-50/60 dark:bg-amber-950/40 border-amber-200/80 dark:border-amber-800/60 text-amber-900 dark:text-amber-200'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      {isSigned ? (
                        <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                          <CheckCircle2 className="w-4 h-4" />
                        </div>
                      ) : (
                        <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                          <Clock className="w-4 h-4" />
                        </div>
                      )}
                      <div>
                        <h5 className="font-extrabold text-xs sm:text-sm">
                          {isSigned ? 'Avaliação Assinada pelo Paciente' : 'Aguardando Assinatura do Paciente'}
                        </h5>
                        <p className="text-[11px] opacity-80">
                          {isSigned
                            ? `Documento validado com assinatura em ${formatDateTimeSafe(
                                record.signedAt || record.signed_at
                              )}`
                            : 'Envie o link para o paciente visualizar a prévia da avaliação e assinar digitalmente.'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* If signed, signature image */}
                  {isSigned && (record.signatureImage || record.signature_image) && (
                    <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Assinatura Digital Gravada:
                      </span>
                      <div className="bg-white p-3 rounded-xl border border-slate-200/80 flex items-center justify-start">
                        <img
                          src={record.signatureImage || record.signature_image}
                          alt="Assinatura do Paciente"
                          className="max-h-24 object-contain"
                        />
                      </div>
                    </div>
                  )}

                  {/* Attached Photos / Evidences */}
                  {recordImages.length > 0 && (
                    <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                        <div className="flex items-center space-x-2">
                          <div className="w-2.5 h-2.5 rounded-full bg-blue-600"></div>
                          <h5 className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
                            <Camera className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                            Fotos e Evidências ({recordImages.length})
                          </h5>
                        </div>
                        <span className="text-[10px] text-slate-400 font-medium">
                          Clique na foto para ampliar
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                        {recordImages.map((imgUrl, imgIdx) => (
                          <div
                            key={imgIdx}
                            onClick={() => {
                              setLightboxImages(recordImages);
                              setLightboxIndex(imgIdx);
                            }}
                            className="group relative aspect-4/3 rounded-xl overflow-hidden bg-slate-950/5 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer hover:shadow-md hover:border-blue-400 transition-all"
                          >
                            <img
                              src={imgUrl}
                              alt={`Evidência ${imgIdx + 1}`}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              loading="lazy"
                            />
                            <div className="absolute inset-0 bg-slate-950/0 group-hover:bg-slate-950/30 flex items-center justify-center transition-colors">
                              <span className="opacity-0 group-hover:opacity-100 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs text-slate-900 dark:text-slate-100 px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 shadow-sm transition-opacity">
                                <Eye className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                                Ampliar
                              </span>
                            </div>
                            <span className="absolute bottom-1 left-1 bg-black/60 text-white text-[9px] font-bold px-1.5 py-0.5 rounded backdrop-blur-xs">
                              #{imgIdx + 1}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {record.notes && (
                    <div className="bg-blue-50/60 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 rounded-2xl p-4 text-xs">
                      <span className="font-bold text-blue-950 dark:text-blue-300 block mb-1">Observações do Fisioterapeuta:</span>
                      <p className="text-slate-700 dark:text-slate-200 whitespace-pre-wrap">{stripHtml(record.notes)}</p>
                    </div>
                  )}

                  {/* Individual Scale Sub-Accordions */}
                  {recordScales.length > 0 ? (
                    <div className="space-y-3.5">
                      {recordScales.map((scale, scIdx) => {
                        const scaleKey = `${record.id}_${scale.id || scIdx}`;
                        const isScaleCollapsed = !!collapsedScales[scaleKey];
                        const isEditingThisScale = editingScaleKey === scaleKey;
                        const activeAnswersForScale = isEditingThisScale ? editingAnswers : recAnswers;
                        const scaleBadge = calculateScaleBadge(scale, activeAnswersForScale);

                        return (
                          <div
                            key={scaleKey}
                            className={`bg-white dark:bg-slate-900 rounded-2xl border transition-all ${
                              isEditingThisScale
                                ? 'border-blue-500 shadow-md ring-2 ring-blue-500/20 overflow-visible'
                                : 'border-slate-200/90 dark:border-slate-800 shadow-2xs hover:border-slate-300 dark:hover:border-slate-700 overflow-hidden'
                            }`}
                          >
                            {/* Scale Sub-Accordion Header */}
                            <div
                              onClick={(e) => toggleScaleCollapse(scaleKey, e)}
                              className={`p-4 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 cursor-pointer transition-colors select-none ${
                                isEditingThisScale ? 'bg-blue-50/40 dark:bg-blue-950/30 rounded-t-2xl' : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/50'
                              }`}
                            >
                              <div className="flex items-center space-x-3">
                                <div
                                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                    isEditingThisScale ? 'bg-blue-600 animate-pulse' : 'bg-blue-600'
                                  }`}
                                ></div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <h5 className="text-xs sm:text-sm font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wide">
                                      {scale.title}
                                    </h5>
                                    {isEditingThisScale && (
                                      <span className="bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
                                        Modo Edição
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[11px] text-slate-400 font-medium">
                                    {(() => {
                                      const ansCount = scale.fields.filter((f: any) => {
                                        const ans = getAnswerForField(f, activeAnswersForScale);
                                        return ans !== undefined && ans !== null && ans !== '';
                                      }).length;
                                      return `${ansCount} de ${scale.fields.length} item(ns) preenchido(s)`;
                                    })()}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center space-x-1.5 shrink-0">
                                {scaleBadge && (
                                  <div
                                    className={`px-3 py-1 rounded-xl border text-right font-black text-xs ${scaleBadge.badgeClass}`}
                                  >
                                    <span className="text-[9px] uppercase font-bold block opacity-75">
                                      {scaleBadge.label}
                                    </span>
                                    <span>{scaleBadge.score}</span>
                                  </div>
                                )}

                                {!isEditingThisScale ? (
                                  <button
                                    type="button"
                                    onClick={(e) => handleStartEditScale(record, scale, e)}
                                    className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer border border-transparent hover:border-blue-200 dark:hover:border-slate-700"
                                    title={`Editar ${scale.title}`}
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </button>
                                ) : null}

                                <div className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg">
                                  {isScaleCollapsed ? (
                                    <ChevronDown className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                                  ) : (
                                    <ChevronUp className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Scale Sub-Accordion Body - sem height:auto animado para evitar clipping/glitches em tablets */}
                            {!isScaleCollapsed && (
                              <div className="border-t border-slate-100 dark:border-slate-800 p-4 sm:p-5 bg-slate-50/40 dark:bg-slate-950/40 space-y-4">
                                  {(() => {
                                    const isMRCScale =
                                      (scale.title || '').toLowerCase().includes('força muscular') ||
                                      ((scale.title || '').toLowerCase().includes('mrc') &&
                                        !(scale.title || '').toLowerCase().includes('dispne'));

                                    if (isEditingThisScale) {
                                      if (isMRCScale) {
                                        return (
                                          <div className="space-y-4">
                                            <div className="bg-blue-50/80 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-blue-950 dark:text-blue-200">
                                              <span className="font-bold flex items-center gap-1.5">
                                                <Edit3 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                                                Editando respostas de: {scale.title}
                                              </span>
                                              <span className="text-[11px] text-blue-700 dark:text-blue-300">
                                                Altere os valores e clique em Salvar abaixo.
                                              </span>
                                            </div>

                                            <MRCMuscleScaleSection
                                              answers={editingAnswers}
                                              onChange={setEditingAnswers}
                                              scaleTitle={scale.title}
                                              readOnly={false}
                                            />

                                            {/* Bottom Toolbar inside this scale */}
                                            <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-200 dark:border-slate-700">
                                              <button
                                                type="button"
                                                onClick={handleCancelEditScale}
                                                disabled={savingScale}
                                                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
                                              >
                                                Cancelar
                                              </button>
                                              <button
                                                type="button"
                                                onClick={(e) => handleSaveScale(record, scale, e)}
                                                disabled={savingScale}
                                                className="inline-flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-5 py-2 rounded-xl shadow-sm transition-all cursor-pointer disabled:opacity-50"
                                              >
                                                {savingScale ? (
                                                  <>
                                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                    <span>Salvando...</span>
                                                  </>
                                                ) : (
                                                  <>
                                                    <Save className="w-3.5 h-3.5" />
                                                    <span>Salvar</span>
                                                  </>
                                                )}
                                              </button>
                                            </div>
                                          </div>
                                        );
                                      }

                                      return (
                                        <div className="space-y-4">
                                          <div className="bg-blue-50/80 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-blue-950 dark:text-blue-200">
                                            <span className="font-bold flex items-center gap-1.5">
                                              <Edit3 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                                              Editando respostas de: {scale.title}
                                            </span>
                                            <span className="text-[11px] text-blue-700 dark:text-blue-300">
                                              Altere os valores e clique em Salvar abaixo.
                                            </span>
                                          </div>

                                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                            {scale.fields
                                              .filter((f: CustomField) => {
                                                const labelLower = (f.label || '').toLowerCase();
                                                if (labelLower.includes('quantidade de o2')) {
                                                  const hasO2BoolField = scale.fields.some((other: CustomField) => {
                                                    const otherLabel = (other.label || '').toLowerCase();
                                                    return (
                                                      (otherLabel.includes('o2') ||
                                                        otherLabel.includes('oxigênio') ||
                                                        otherLabel.includes('oxigenio')) &&
                                                      !otherLabel.includes('quantidade')
                                                    );
                                                  });
                                                  return !hasO2BoolField;
                                                }
                                                return true;
                                              })
                                              .map((f: CustomField, fIdx: number) => {
                                                const fieldKey = String(f.id || f.label || fIdx);
                                                const currentVal =
                                                  editingAnswers[fieldKey] ??
                                                  editingAnswers[String(f.label)] ??
                                                  getAnswerForField(f, editingAnswers, fIdx) ??
                                                  '';

                                                const isFullWidth =
                                                  f.fieldType === 'long_text' ||
                                                  f.fieldType === 'body_map' ||
                                                  f.fieldType === 'scale_0_10' ||
                                                  (f.label &&
                                                    (f.label.toLowerCase().includes('observaç') ||
                                                      f.label.toLowerCase().includes('conclus')));

                                                return (
                                                  <div
                                                    key={fieldKey}
                                                    className={isFullWidth ? 'col-span-1 lg:col-span-2' : 'col-span-1'}
                                                  >
                                                    <FieldRenderer
                                                      field={f}
                                                      value={currentVal}
                                                      onChange={(val) => {
                                                        setEditingAnswers((prev) => {
                                                          const updated = { ...prev };
                                                          if (f.id) updated[String(f.id)] = val;
                                                          if (f.label) updated[String(f.label)] = val;
                                                          return updated;
                                                        });
                                                      }}
                                                      index={fIdx}
                                                      allAnswers={editingAnswers}
                                                      onAnswerChange={(key, val) => {
                                                        setEditingAnswers((prev) => ({ ...prev, [key]: val }));
                                                      }}
                                                    />
                                                  </div>
                                                );
                                              })}
                                          </div>

                                          {/* Bottom Toolbar inside this scale */}
                                          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-200 dark:border-slate-700">
                                            <button
                                              type="button"
                                              onClick={handleCancelEditScale}
                                              disabled={savingScale}
                                              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
                                            >
                                              Cancelar
                                            </button>
                                            <button
                                              type="button"
                                              onClick={(e) => handleSaveScale(record, scale, e)}
                                              disabled={savingScale}
                                              className="inline-flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-5 py-2 rounded-xl shadow-sm transition-all cursor-pointer disabled:opacity-50"
                                            >
                                              {savingScale ? (
                                                <>
                                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                  <span>Salvando...</span>
                                                </>
                                              ) : (
                                                <>
                                                  <Save className="w-3.5 h-3.5" />
                                                  <span>Salvar</span>
                                                </>
                                              )}
                                            </button>
                                          </div>
                                        </div>
                                      );
                                    }
                                    // VIEW MODE
                                    if (isMRCScale) {
                                      const mrcTests = parseMRCTestsFromAnswers(recAnswers);
                                      const generalNotes =
                                        recAnswers['Observações / Assimetrias de Força Muscular'] ??
                                        recAnswers['observacoes_forca'] ??
                                        '';

                                      return (
                                        <div className="space-y-4">
                                          {mrcTests.length === 0 ? (
                                            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl text-center text-xs text-slate-400">
                                              Nenhum movimento avaliado registrado nesta escala.
                                            </div>
                                          ) : (
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                              {mrcTests.map((t, tIdx) => {
                                                const isRightSide = t.side === 'Direito';
                                                const isLeftSide = t.side === 'Esquerdo';
                                                const movName =
                                                  t.movement === 'Outro Músculo / Movimento Específico' && t.customMovement
                                                    ? t.customMovement
                                                    : t.movement || `Movimento #${tIdx + 1}`;

                                                const cardBorder = isRightSide
                                                  ? 'bg-blue-50/25 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800/60 shadow-2xs'
                                                  : isLeftSide
                                                  ? 'bg-purple-50/25 dark:bg-purple-950/30 border-purple-200 dark:border-purple-800/60 shadow-2xs'
                                                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 shadow-2xs';

                                                return (
                                                  <div
                                                    key={t.id || tIdx}
                                                    className={`p-4 rounded-xl border text-xs flex flex-col justify-between space-y-3 ${cardBorder}`}
                                                  >
                                                    <div className="flex items-start justify-between gap-2">
                                                      <div className="space-y-0.5">
                                                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                                                          Movimento #{tIdx + 1}
                                                        </span>
                                                        <h6 className="font-extrabold text-slate-800 dark:text-slate-100 text-xs sm:text-sm">
                                                          {movName}
                                                        </h6>
                                                      </div>

                                                      <div className="flex items-center space-x-1.5 shrink-0">
                                                        {isRightSide && (
                                                          <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                                                            Direito (D)
                                                          </span>
                                                        )}
                                                        {isLeftSide && (
                                                          <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                                                            Esquerdo (E)
                                                          </span>
                                                        )}
                                                      </div>
                                                    </div>

                                                    {/* Score & Observation */}
                                                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                                                      <div className="flex items-center justify-between">
                                                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wide">
                                                          Grau de Força:
                                                        </span>
                                                        <span
                                                          className={`font-black text-xs px-2.5 py-0.5 rounded-lg ${
                                                            isLeftSide
                                                              ? 'bg-purple-100 dark:bg-purple-950/60 text-purple-900 dark:text-purple-200 border border-purple-200 dark:border-purple-800'
                                                              : 'bg-blue-100 dark:bg-blue-950/60 text-blue-900 dark:text-blue-200 border border-blue-200 dark:border-blue-800'
                                                          }`}
                                                        >
                                                          {t.score ? t.score : 'Não pontuado'}
                                                        </span>
                                                      </div>

                                                      <div className="flex items-center justify-between">
                                                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wide">
                                                          Observação:
                                                        </span>
                                                        <span
                                                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${
                                                            t.observation === 'Sim'
                                                              ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-800'
                                                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                                                          }`}
                                                        >
                                                          {t.observation === 'Sim' ? 'Sim' : 'Não'}
                                                        </span>
                                                      </div>

                                                      {t.observation === 'Sim' && t.observationText && (
                                                        <div className="p-2 bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 rounded-lg text-[11px] text-amber-950 dark:text-amber-200 font-medium">
                                                          <strong>Obs:</strong> {t.observationText}
                                                        </div>
                                                      )}
                                                    </div>
                                                  </div>
                                                );
                                              })}
                                            </div>
                                          )}

                                          {generalNotes && (
                                            <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs space-y-1">
                                              <span className="font-bold text-slate-700 dark:text-slate-200 block">
                                                Observações Gerais de Força Muscular:
                                              </span>
                                              <p className="text-slate-600 dark:text-slate-300 whitespace-pre-wrap">{generalNotes}</p>
                                            </div>
                                          )}
                                        </div>
                                      );
                                    }

                                    return (
                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                        {scale.fields.map((f: any, fIdx: number) => {
                                          const keyById = String(f.id || f.label || fIdx);
                                          const ansVal = getAnswerForField(f, recAnswers, fIdx);
                                          const hasAns = ansVal !== undefined && ansVal !== null && ansVal !== '';

                                          const labelLower = (f.label || '').toLowerCase();
                                          const isRightSide =
                                            labelLower.includes('direito') ||
                                            labelLower.includes(' dir.') ||
                                            labelLower.endsWith(' - d') ||
                                            labelLower.includes('(direito)');
                                          const isLeftSide =
                                            labelLower.includes('esquerdo') ||
                                            labelLower.includes(' esq.') ||
                                            labelLower.endsWith(' - e') ||
                                            labelLower.includes('(esquerdo)');

                                          const isFullWidth =
                                            f.fieldType === 'long_text' ||
                                            f.fieldType === 'body_map' ||
                                            f.fieldType === 'scale_0_10' ||
                                            (f.label &&
                                              (f.label.toLowerCase().includes('observaç') ||
                                                f.label.toLowerCase().includes('conclus')));

                                          const cardBg = hasAns
                                            ? isRightSide
                                              ? 'bg-blue-50/25 dark:bg-blue-950/30 border-blue-200/90 dark:border-blue-800/60 shadow-2xs'
                                              : isLeftSide
                                              ? 'bg-purple-50/25 dark:bg-purple-950/30 border-purple-200/90 dark:border-purple-800/60 shadow-2xs'
                                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 shadow-2xs'
                                            : 'bg-slate-50/50 dark:bg-slate-800/30 border-dashed border-slate-200 dark:border-slate-700 opacity-60';

                                          return (
                                            <div
                                              key={keyById}
                                              className={`${
                                                isFullWidth ? 'col-span-1 md:col-span-2' : 'col-span-1'
                                              } p-4 rounded-xl border text-xs flex flex-col justify-between space-y-2 ${cardBg}`}
                                            >
                                              <div className="flex items-start justify-between gap-2">
                                                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 leading-snug">
                                                  {f.label}
                                                </span>
                                                {isRightSide && (
                                                  <span className="shrink-0 px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                                                    Direito (D)
                                                  </span>
                                                )}
                                                {isLeftSide && (
                                                  <span className="shrink-0 px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                                                    Esquerdo (E)
                                                  </span>
                                                )}
                                              </div>
                                              <div className="font-black text-slate-900 dark:text-slate-100 text-sm">
                                                {hasAns ? (
                                                  Array.isArray(ansVal) ? (
                                                    <div className="flex flex-wrap gap-1.5">
                                                      {ansVal.map((vItem: string) => (
                                                        <span
                                                          key={vItem}
                                                          className="bg-blue-600 text-white font-bold text-xs px-2.5 py-0.5 rounded-lg"
                                                        >
                                                          ✓ {vItem}
                                                        </span>
                                                      ))}
                                                    </div>
                                                  ) : (
                                                    <span
                                                      className={
                                                        isLeftSide
                                                          ? 'text-purple-950 dark:text-purple-200 bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 px-3 py-1 rounded-xl inline-block'
                                                          : 'text-blue-950 dark:text-blue-200 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 px-3 py-1 rounded-xl inline-block'
                                                      }
                                                    >
                                                      {`${ansVal} ${f.unit || ''}`}
                                                    </span>
                                                  )
                                                ) : (
                                                  <span className="text-slate-400 italic font-normal">Não preenchido</span>
                                                )}
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    );
                                  })()}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    /* Fallback for Standard Evaluations or records without template modules */
                    <div className="space-y-4">
                      {/* 1. Pain Map Standard Record */}
                      {(recAnswers.evaluationType === 'pain_map' || Array.isArray(recAnswers.markers)) && (
                        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                            <div className="flex items-center space-x-2">
                              <div className="w-2.5 h-2.5 rounded-full bg-red-600"></div>
                              <h5 className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider">
                                Mapeamento Anatômico e Pontos de Dor (Body Map)
                              </h5>
                            </div>
                            {recAnswers.painScale !== undefined && (
                              <span className="text-xs font-black text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 px-3 py-1 rounded-xl">
                                Intensidade EVA: {recAnswers.painScale}/10
                              </span>
                            )}
                          </div>

                          <InteractivePainBodyMap
                            markers={recAnswers.markers || []}
                            readOnly={true}
                            showInstructions={false}
                          />

                          {recAnswers.painCharacteristics && (
                            <div className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-700 text-xs">
                              <span className="font-bold text-slate-700 dark:text-slate-200 block mb-1">Características e Irradiação:</span>
                              <p className="text-slate-600 dark:text-slate-300">{recAnswers.painCharacteristics}</p>
                            </div>
                          )}
                        </div>
                      )}

                      {/* 2. Anamnese Standard Record */}
                      {(recAnswers.qp || recAnswers.hda || recAnswers.hmp) && (
                        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-3">
                          <h5 className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 pb-2">
                            Anamnese Clínica
                          </h5>
                          {recAnswers.qp && (
                            <div className="text-xs bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200/70 dark:border-slate-700">
                              <span className="font-bold text-slate-700 dark:text-slate-200 block mb-0.5">Queixa Principal (QP):</span>
                              <p className="text-slate-600 dark:text-slate-300">{recAnswers.qp}</p>
                            </div>
                          )}
                          {recAnswers.hda && (
                            <div className="text-xs bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200/70 dark:border-slate-700">
                              <span className="font-bold text-slate-700 dark:text-slate-200 block mb-0.5">História da Doença Atual (HDA):</span>
                              <p className="text-slate-600 dark:text-slate-300">{recAnswers.hda}</p>
                            </div>
                          )}
                          {recAnswers.hmp && (
                            <div className="text-xs bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200/70 dark:border-slate-700">
                              <span className="font-bold text-slate-700 dark:text-slate-200 block mb-0.5">História Médica Pregressa (HMP):</span>
                              <p className="text-slate-600 dark:text-slate-300">{recAnswers.hmp}</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                    </>
                  )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}

      {/* Lightbox for History Photos */}
      <ImageLightbox
        images={lightboxImages}
        currentIndex={lightboxIndex}
        onNavigate={setLightboxIndex}
        onClose={() => setLightboxIndex(null)}
      />
    </div>
  );
}
