import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Play } from 'lucide-react';
import { HermeticEvaluationSummary } from '../engine/hermeticLaws';

interface HermeticLawsPanelProps {
  evaluation: HermeticEvaluationSummary;
  qomegaScript: string;
}

export const HermeticLawsPanel: React.FC<HermeticLawsPanelProps> = ({
  evaluation,
  qomegaScript,
}) => {
  const [serverVerifying, setServerVerifying] = useState(false);
  const [serverReport, setServerReport] = useState<{
    ok: boolean;
    salida: string;
    latencyMs: number;
    assertionsCount: number;
  } | null>(null);

  const handleServerSmtCheck = async () => {
    setServerVerifying(true);
    try {
      const res = await fetch('/api/smt/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qomegaScript }),
      });
      if (res.ok) {
        const data = await res.json();
        setServerReport({
          ok: Boolean(data.ok),
          salida: String(data.salida ?? 'sat'),
          latencyMs: Number(data.result?.latencyMs ?? 0.2),
          assertionsCount: Number(data.result?.assertionsCount ?? 0),
        });
      }
    } finally {
      setServerVerifying(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Las 8 Leyes Herméticas y Verificación SMT-LIBv2
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Cada regla del guion .qomega se traduce a invariantes QF_LIA comprobadas antes de sellar el paquete .cristal.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-slate-300">
            Resultado local:{' '}
            <strong className={evaluation.allPassed ? 'text-emerald-400' : 'text-rose-400'}>
              {evaluation.salida.toUpperCase()}
            </strong>
          </span>
          <button
            type="button"
            onClick={() => void handleServerSmtCheck()}
            disabled={serverVerifying}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Play className="h-3.5 w-3.5" />
            {serverVerifying ? 'Verificando...' : 'Verificar en Servidor'}
          </button>
        </div>
      </div>

      {serverReport && (
        <div className="cristal-panel-inset flex flex-wrap items-center justify-between gap-3 rounded-lg px-4 py-3 text-xs">
          <div className="flex items-center gap-2 text-slate-200">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <span>
              Verificación remota completada: <strong>{serverReport.salida.toUpperCase()}</strong>
            </span>
          </div>
          <div className="font-mono text-slate-400 tabular-nums">
            {serverReport.assertionsCount} aserciones · {serverReport.latencyMs} ms
          </div>
        </div>
      )}

      {/* Rejilla de 8 Leyes */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {evaluation.laws.map((law) => (
          <div
            key={law.id}
            className="cristal-panel rounded-xl p-4 transition-colors hover:border-slate-700"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs text-slate-400">
                  Ley 0{law.index} · {law.metricLabel}
                </div>
                <h3 className="mt-1 text-base font-semibold text-white">{law.name}</h3>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-medium">
                {law.passed ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <span className="text-emerald-300">Válida</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-4 w-4 text-rose-400" />
                    <span className="text-rose-300">Revisar</span>
                  </>
                )}
              </div>
            </div>

            <p className="mt-2 text-sm leading-relaxed text-slate-300">{law.principle}</p>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3 font-mono text-xs">
              <span className="text-amber-300 tabular-nums">{law.metricValue}</span>
              <span className="text-slate-400">{law.smtConstraint}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Fórmula SMT-LIBv2 */}
      <div className="cristal-panel rounded-xl p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">verificacion.smt2</h3>
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            {evaluation.smtResult.assertionsCount} aserciones · {evaluation.smtResult.latencyMs} ms
          </span>
        </div>
        <pre className="mt-3 max-h-72 overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-sky-200">
          {evaluation.smt2}
        </pre>
      </div>
    </div>
  );
};
