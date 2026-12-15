import React, { useState } from 'react';
import { CheckCircle2, Download, Lock, Printer, RotateCcw } from 'lucide-react';
import { CHALLENGES } from '../core/challenges';
import { triggerSmartPrint } from '../core/printHelper';

interface FinalReportViewProps {
  completedIds: number[];
  queriesExecutedCount: number;
  hintsUsedCount: number;
  onBackToWorkbench: () => void;
  onResetProgress: () => void;
}

export const FinalReportView: React.FC<FinalReportViewProps> = ({
  completedIds,
  queriesExecutedCount,
  hintsUsedCount,
  onBackToWorkbench,
  onResetProgress,
}) => {
  const [printNotice, setPrintNotice] = useState<string | null>(null);
  const allCompleted = completedIds.length === CHALLENGES.length;

  const handleDownloadMarkdown = () => {
    const lines = [
      '# Relatório Final da Investigação — O Mistério do Núcleo-X9',
      '',
      '- **Unidade Curricular:** UFCD 02830 – Desenvolver uma base de dados com linguagem SQL',
      `- **Níveis Validados:** ${completedIds.length} / ${CHALLENGES.length}`,
      `- **Consultas Executadas:** ${queriesExecutedCount}`,
      `- **Pistas Pedagógicas Consultadas:** ${hintsUsedCount}`,
      '',
      '## Conclusão Forense',
      allCompleted
        ? '- **Culpado Identificado:** Vasco Peixoto (Técnico de Manutenção, Instalações)'
        : '- **Estado:** Investigação ainda em curso.',
      allCompleted
        ? '- **Síntese das Evidências:** Acesso à Oficina de Soldadura às 02:10 (fio de cobre para bypass), seguido de 4 registos anómalos na Sala Segura entre 02:22 e 02:44, coincidindo exatamente com o alarme silencioso das 02:29.'
        : '',
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'relatorio-explorador-sql.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!allCompleted) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <section className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <Lock className="mx-auto h-9 w-9 text-slate-400 dark:text-slate-500" aria-hidden="true" />
          <h1 className="font-display mt-3 text-2xl font-bold text-slate-900 dark:text-slate-100">
            Relatório Final ainda bloqueado
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Concluíste{' '}
            <strong className="font-mono font-semibold text-slate-900 dark:text-slate-100">
              {completedIds.length} de {CHALLENGES.length}
            </strong>{' '}
            níveis da investigação. Valida todos os desafios SQL para desbloquear o confronto final
            e emitir o relatório completo.
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onBackToWorkbench}
              className="rounded-lg bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500 cursor-pointer"
            >
              Regressar à Investigação
            </button>
            {completedIds.length > 0 && (
              <button
                type="button"
                onClick={onResetProgress}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Reiniciar Progresso</span>
              </button>
            )}
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
          <div>
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              Caso Encerrado · UFCD 02830 · 5/5 Pistas Validadas
            </p>
            <h1 className="font-display mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100 sm:text-3xl">
              Relatório Final da Investigação
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Dossier de conclusão forense relativo ao desaparecimento do protótipo Núcleo-X9.
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap cursor-pointer"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Exportar (.md)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPrintNotice(null);
                triggerSmartPrint(() => {
                  handleDownloadMarkdown();
                  setPrintNotice(
                    'O painel integrado bloqueia a impressão direta do navegador. Exportámos automaticamente o ficheiro .md do relatório.'
                  );
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500 whitespace-nowrap cursor-pointer"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>Imprimir</span>
            </button>
          </div>
        </div>

        {printNotice && (
          <div
            role="status"
            className="no-print mt-4 flex items-start justify-between gap-3 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-950 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-100"
          >
            <span>{printNotice}</span>
            <button
              type="button"
              onClick={() => setPrintNotice(null)}
              className="font-semibold text-sky-800 hover:underline dark:text-sky-300 shrink-0 cursor-pointer"
            >
              Fechar
            </button>
          </div>
        )}

        {/* Culprit Determination */}
        <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 dark:border-emerald-800/70 dark:bg-emerald-950/40">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
            <div>
              <p className="text-xs font-semibold text-emerald-900 dark:text-emerald-300">
                Responsável Identificado por Cruzamento Relacional
              </p>
              <p className="font-display mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
                Vasco Peixoto · Técnico de Manutenção (Instalações)
              </p>
              <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                Os registos demonstram que Vasco Peixoto passou pela Oficina de Soldadura às 02:10
                (onde foi encontrado fio de cobre compatível com bypass do sensor) e realizou
                quatro eventos seguidos na Sala Segura entre as 02:22 e as 02:44, incluindo a
                entrada das 02:29 que coincide com o alarme silencioso sem código de auditoria.
              </p>
            </div>
          </div>
        </div>

        {/* Session Factual Summary */}
        <div className="mt-6 grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Níveis Validados</p>
            <p className="font-mono mt-1 text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {completedIds.length} / {CHALLENGES.length}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Consultas Executadas</p>
            <p className="font-mono mt-1 text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {queriesExecutedCount}
            </p>
          </div>
          <div className="p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Pistas Consultadas</p>
            <p className="font-mono mt-1 text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {hintsUsedCount}
            </p>
          </div>
        </div>

        {/* Evidence Chain */}
        <div className="mt-6">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            Cadeia de Dedução SQL Concluída
          </h2>
          <ol className="mt-3 divide-y divide-slate-200 border-t border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {CHALLENGES.map((c) => (
              <li key={c.id} className="py-3">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {c.titulo} <span className="font-normal text-slate-500 dark:text-slate-400">· {c.subtitulo}</span>
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{c.explicacaoSolucao}</p>
              </li>
            ))}
          </ol>
        </div>

        <div className="no-print mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-5 dark:border-slate-800">
          <button
            type="button"
            onClick={onBackToWorkbench}
            className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400 cursor-pointer"
          >
            Voltar ao Editor SQL
          </button>
          <button
            type="button"
            onClick={onResetProgress}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reiniciar Investigação</span>
          </button>
        </div>
      </section>
    </main>
  );
};
