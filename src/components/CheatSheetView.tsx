import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { SQL_CHEAT_SHEET } from '../core/pedagogicalContent';

export const CheatSheetView: React.FC = () => {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleCopy = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(idx);
      setTimeout(() => setCopiedIndex(null), 1800);
    } catch {
      // Ignore clipboard failure in restricted contexts
    }
  };

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6">
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Referência Rápida · UFCD 02830 · MySQL 8.0
        </p>
        <h1 className="font-display mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
          Guia de Referência MySQL (Cheat Sheet)
        </h1>
        <p className="mt-1 max-w-[70ch] text-sm text-slate-600 dark:text-slate-300">
          Consulta a ordem lógica das cláusulas e exemplos aplicados à investigação sempre que
          precisares de confirmar a sintaxe.
        </p>
      </div>

      {/* Logical Execution Order Banner */}
      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
          Ordem de Escrita vs. Ordem Lógica de Processamento
        </h2>
        <p className="mt-2 font-mono text-xs leading-relaxed text-slate-700 dark:text-slate-300">
          Escrita: SELECT <span aria-hidden="true">→</span> FROM <span aria-hidden="true">→</span>{' '}
          JOIN <span aria-hidden="true">→</span> WHERE <span aria-hidden="true">→</span> GROUP BY{' '}
          <span aria-hidden="true">→</span> HAVING <span aria-hidden="true">→</span> ORDER BY
        </p>
        <p className="mt-1 font-mono text-xs leading-relaxed text-sky-800 dark:text-sky-300">
          Execução: FROM / JOIN <span aria-hidden="true">→</span> WHERE{' '}
          <span aria-hidden="true">→</span> GROUP BY <span aria-hidden="true">→</span> HAVING{' '}
          <span aria-hidden="true">→</span> SELECT <span aria-hidden="true">→</span> DISTINCT{' '}
          <span aria-hidden="true">→</span> ORDER BY
        </p>
      </section>

      <section aria-label="Cláusulas SQL essenciais" className="mt-6 space-y-4">
        {SQL_CHEAT_SHEET.map((item, idx) => (
          <article
            key={item.clausula}
            className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  {item.clausula}
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{item.nota}</p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(item.exemplo, idx)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedIndex === idx ? (
                  <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                )}
                <span>{copiedIndex === idx ? 'Copiado' : 'Copiar Exemplo'}</span>
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/70">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Sintaxe Geral</p>
                <pre className="mt-1 overflow-x-auto font-mono text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
                  {item.sintaxe}
                </pre>
              </div>
              <div className="rounded-lg bg-slate-900 p-3 dark:border dark:border-slate-800 dark:bg-slate-950">
                <p className="text-[11px] font-semibold text-slate-400">Exemplo na investigação</p>
                <pre className="mt-1 overflow-x-auto font-mono text-xs text-sky-200 whitespace-pre-wrap">
                  {item.exemplo}
                </pre>
              </div>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
};
