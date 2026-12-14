import React from 'react';
import { CheckCircle2, AlertTriangle, X } from 'lucide-react';
import { Z3VerificationReport } from '../engine/deterministic';

interface Z3AuditModalProps {
  isOpen: boolean;
  onClose: () => void;
  recipeId: string;
  report: Z3VerificationReport;
}

export const Z3AuditModal: React.FC<Z3AuditModalProps> = ({
  isOpen,
  onClose,
  recipeId,
  report,
}) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="z3-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="cristal-panel flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            {report.valid ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-rose-400" />
            )}
            <div>
              <h2 id="z3-modal-title" className="text-base font-semibold text-white">
                Auditoría Formal SMT-LIBv2 ({report.status})
              </h2>
              <p className="text-xs text-slate-400">
                Contrato de 8 Leyes · Receta {recipeId}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar auditoría"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {report.errors.length > 0 && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200">
              {report.errors.map((err, i) => (
                <div key={i}>• {err}</div>
              ))}
            </div>
          )}

          <div>
            <div className="mb-1.5 text-xs font-semibold text-slate-300">
              Programa SMT-LIBv2 verificado
            </div>
            <pre className="max-h-64 overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-xs leading-relaxed text-slate-300">
              {report.smt2}
            </pre>
          </div>

          {report.nativeResult.model && Object.keys(report.nativeResult.model).length > 0 && (
            <div>
              <div className="mb-1.5 text-xs font-semibold text-slate-300">
                Modelo satisfecho (DPLL-T Nativo)
              </div>
              <pre className="overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-emerald-300">
                {JSON.stringify(report.nativeResult.model, null, 2)}
              </pre>
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-slate-800 bg-slate-900/50 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-medium text-white hover:bg-slate-700"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
