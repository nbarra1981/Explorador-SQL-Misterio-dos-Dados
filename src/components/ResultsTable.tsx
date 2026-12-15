import React from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, ArrowRight } from 'lucide-react';
import type { SqlExecutionResponse } from '../core/sqlEngine';
import type { ValidationFeedback } from '../core/validator';

interface ResultsTableProps {
  execution: SqlExecutionResponse | null;
  validation: ValidationFeedback | null;
  hasNextLevel: boolean;
  onAdvanceNext: () => void;
  onOpenReport: () => void;
}

export const ResultsTable: React.FC<ResultsTableProps> = ({
  execution,
  validation,
  hasNextLevel,
  onAdvanceNext,
  onOpenReport,
}) => {
  if (!execution) {
    return (
      <section
        aria-label="Resultados da consulta"
        className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900"
      >
        <Info className="mx-auto h-7 w-7 text-slate-400 dark:text-slate-500" aria-hidden="true" />
        <p className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200">
          Nenhuma consulta executada neste nível
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Completa a instrução SELECT acima e prime «Executar Consulta» (ou Ctrl + Enter).
        </p>
      </section>
    );
  }

  return (
    <section aria-label="Resultados da consulta" className="space-y-4">
      {/* Execution / Validation Status Banner (dual-coded with icon + text) */}
      {!execution.ok && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-950 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-100"
        >
          <div className="flex items-start gap-3">
            {execution.blocked ? (
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-700 dark:text-red-400" aria-hidden="true" />
            ) : (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-700 dark:text-red-400" aria-hidden="true" />
            )}
            <div>
              <p className="text-sm font-semibold text-red-900 dark:text-red-200">
                {execution.blocked ? 'Bloqueado (Modo Read-Only)' : 'Erro de Sintaxe ou Execução'}
              </p>
              <p className="mt-1 text-sm text-red-800 dark:text-red-200/90">{execution.errorMessage}</p>
            </div>
          </div>
        </div>
      )}

      {execution.ok && validation && (
        <div
          role="status"
          className={`rounded-xl border p-4 ${
            validation.passed
              ? 'border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-100'
              : 'border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-100'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              {validation.passed ? (
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400"
                  aria-hidden="true"
                />
              ) : (
                <AlertTriangle
                  className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400"
                  aria-hidden="true"
                />
              )}
              <div>
                <p className="text-sm font-semibold">
                  {validation.passed ? 'Validado · ' : 'Pista Incompleta · '}
                  {validation.summary}
                </p>
                {validation.details && (
                  <p className="mt-1 text-sm opacity-90">{validation.details}</p>
                )}
              </div>
            </div>

            {validation.passed && (
              <button
                type="button"
                onClick={hasNextLevel ? onAdvanceNext : onOpenReport}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                <span>{hasNextLevel ? 'Avançar para Próximo Nível' : 'Emitir Relatório Final'}</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Formatted Data Grid */}
      {execution.ok && execution.result && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-800/70">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Tabela de Resultados
            </span>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {execution.result.values.length} linha{execution.result.values.length === 1 ? '' : 's'}
              {' · '}
              {execution.executionTimeMs.toFixed(1)} ms
            </span>
          </div>

          {execution.result.values.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-600 dark:text-slate-400">
              A consulta foi executada com sucesso, mas não devolveu registos correspondentes.
            </div>
          ) : (
            <div className="max-h-80 overflow-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="sticky top-0 bg-slate-100 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  <tr>
                    {execution.result.columns.map((col, idx) => {
                      const isNumericCol = execution.result!.values.some(
                        (r) => typeof r[idx] === 'number'
                      );
                      return (
                        <th
                          key={`${col}-${idx}`}
                          scope="col"
                          className={`border-b border-slate-200 px-4 py-2.5 font-mono whitespace-nowrap dark:border-slate-700 ${
                            isNumericCol ? 'text-right' : ''
                          }`}
                        >
                          {col}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {execution.result.values.map((row, rowIdx) => (
                    <tr key={rowIdx} className="hover:bg-slate-50 transition-colors dark:hover:bg-slate-800/50">
                      {row.map((cell, cellIdx) => {
                        const isNumericCol = execution.result!.values.some(
                          (r) => typeof r[cellIdx] === 'number'
                        );
                        return (
                          <td
                            key={cellIdx}
                            className={`px-4 py-2.5 text-slate-800 dark:text-slate-200 ${
                              isNumericCol ? 'font-mono tabular-nums text-right' : ''
                            }`}
                          >
                            {cell === null ? (
                              <span className="font-mono text-xs italic text-slate-400 dark:text-slate-500">NULL</span>
                            ) : (
                              String(cell)
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
