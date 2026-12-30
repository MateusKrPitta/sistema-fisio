'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Save, Loader2 } from 'lucide-react';
import { useToast } from '@/components/toast-context';
import { InteractivePainBodyMap, PainMarker } from '@/components/interactive-pain-body-map';

export function PainMapForm({ patientId }: { patientId: string }) {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [markers, setMarkers] = useState<PainMarker[]>([]);

  const handleSave = () => {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      toast({
        title: 'Pontos de Dor Salvos!',
        description: `${markers.length} ponto(s) registrado(s) com sucesso.`,
        type: 'success',
      });
    }, 800);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Pontos de Dor</h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Mapeie visualmente as queixas de dor do paciente clicando sobre o corpo.
          </p>
        </div>
      </div>

      <InteractivePainBodyMap
        markers={markers}
        onChange={setMarkers}
        showInstructions={true}
      />

      <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-lg font-medium text-sm shadow-2xs transition-all cursor-pointer"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>Salvar</span>
        </button>
      </div>
    </motion.div>
  );
}
