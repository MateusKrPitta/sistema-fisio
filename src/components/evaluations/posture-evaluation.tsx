'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Save, Loader2, UserCheck, Check } from 'lucide-react';
import { useToast } from '@/components/toast-context';
import { PhotoAttachmentManager } from '@/components/photo-attachment-manager';

const POSTURAL_SECTIONS = [
  {
    title: 'Visão Anterior (De Frente)',
    items: [
      'Inclinação cervical (D/E)',
      'Rotação cervical (D/E)',
      'Desalinhamento / Elevação dos Ombros',
      'Triângulo de Tales Assimétrico',
      'Desalinhamento de Cristas Ilíacas (Quadril)',
      'Geno Valgo',
      'Genu Varo',
      'Pé Pronado',
      'Pé Supinado',
      'Pé Abduto / Aduto',
    ]
  },
  {
    title: 'Visão Posterior (De Costas)',
    items: [
      'Escoliose / Desvio lateral da coluna',
      'Escápula Alada / Protusa',
      'Assimetria de pregas glúteas',
      'Tendão calcâneo valgo/varo',
    ]
  },
  {
    title: 'Visão Lateral (Perfil)',
    items: [
      'Projeção anterior da cabeça',
      'Hipercifose Torácica',
      'Hiperlordose Lombar',
      'Retificação Lombar',
      'Retroversão Pélvica',
      'Anteversão Pélvica',
      'Genu Recurvatum',
      'Genu Flexo',
    ]
  }
];

export function PostureEvaluation({ patientId, recordDate, onSuccess }: { patientId: string; recordDate?: string; onSuccess?: () => void }) {
  const { toast } = useToast();
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [checkedItems, setCheckedItems] = useState<string[]>([]);
  const [postureNotes, setPostureNotes] = useState<string>('');
  const [images, setImages] = useState<string[]>([]);

  const handleToggle = (item: string) => {
    setCheckedItems(prev => 
      prev.includes(item) ? prev.filter(i => i !== item) : [...prev, item]
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const answers = {
        evaluationType: 'posture',
        deviations: checkedItems,
        totalDeviations: checkedItems.length,
        notes: postureNotes,
        hasPhoto: images.length > 0,
        photoData: images[0] || null,
      };

      const payload = {
        templateId: null,
        recordDate: recordDate || new Date().toISOString().split('T')[0],
        answers,
        notes: `Avaliação Postural: ${checkedItems.length} alteração(ões) postural(is) identificada(s)`,
        images,
      };

      await api.post(`/patients/${patientId}/form-records`, payload);

      toast({
        title: 'Avaliação Postural Salva!',
        description: `${checkedItems.length} desvios posturais registrados no prontuário.`,
        type: 'success'
      });
      if (onSuccess) {
        onSuccess();
      } else {
        router.push(`/patients/${patientId}/reports`);
      }
    } catch (err: any) {
      toast({
        title: 'Erro ao Salvar',
        description: err.response?.data?.error || 'Falha ao salvar a avaliação postural.',
        type: 'error'
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-5 sm:p-6 space-y-6">
        <div className="flex items-center space-x-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-400 flex items-center justify-center font-bold shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">Avaliação Postural e Fotometria</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Mapeamento biomecânico e registro de desvios e alinhamentos corporais</p>
          </div>
        </div>

        {/* Postural Deviations Checklist */}
        <div className="space-y-6">
          {POSTURAL_SECTIONS.map((sec, sIdx) => (
            <div key={sIdx} className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/70 p-2.5 rounded-lg border border-slate-200/80 dark:border-slate-700">
                {sec.title}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {sec.items.map((item, idx) => {
                  const isChecked = checkedItems.includes(item);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleToggle(item)}
                      className={`flex items-center space-x-3 p-3 rounded-xl border text-left text-xs font-medium transition-all ${
                        isChecked 
                          ? 'bg-purple-50/80 dark:bg-purple-950/50 border-purple-300 dark:border-purple-600 text-purple-900 dark:text-purple-200 shadow-xs' 
                          : 'bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0 ${
                        isChecked ? 'bg-purple-600 border-purple-600 text-white' : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                      }`}>
                        {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                      <span className="truncate">{item}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Photo / Camera Capture Section */}
        <PhotoAttachmentManager
          images={images}
          onChange={setImages}
          title="Registro Fotográfico / Fotometria Postural"
          subtitle="Anexe fotos dos planos anterior, posterior, perfis e simetria postural (suporte a múltiplas fotos)"
        />

        {/* Notes */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
            Observações e Conduta Terapêutica Postural:
          </label>
          <textarea
            value={postureNotes}
            onChange={(e) => setPostureNotes(e.target.value)}
            placeholder="Ex: Trabalho de fortalecimento de cadeia posterior e alinhamento escapular..."
            rows={3}
            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-70 text-white px-8 py-3 rounded-xl font-bold text-sm shadow-sm transition-all cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? 'Salvando...' : 'Salvar'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
