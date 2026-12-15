import React, { useState } from 'react';
import { CheckCircle2, HelpCircle, Lock, CircleDot, ChevronRight } from 'lucide-react';
import type { Challenge } from '../core/challenges';
import { SCHEMA_METADATA } from '../core/databaseSchema';
import type { SqlExecutionResponse } from '../core/sqlEngine';
import type { ValidationFeedback } from '../core/validator';
import { SqlEditor } from './SqlEditor';
import { ResultsTable } from './ResultsTable';

interface WorkbenchViewProps {
  challenges: Challenge[];
  currentLevelIndex: number;
  completedIds: number[];
  hintsRevealedByLevel: Record<number, number>;
  sqlByLevel: Record<number, string>;
  execution: SqlExecutionResponse | null;
  validation: ValidationFeedback | null;
  dbReady: boolean;
  isExecuting: boolean;
  onSelectLevel: (index: number) => void;
  onChangeSql: (sql: string) => void;
  onExecute: () => void;
  onResetStarter: () => void;
  onClearSql: () => void;
  onRevealHint: (levelId: number) => void;
  onOpenReport: () => void;
}

export const WorkbenchView: React.FC<WorkbenchViewProps> = ({
  challenges,
  currentLevelIndex,
  completedIds,
  hintsRevealedByLevel,
  sqlByLevel,
  execution,
  validation,
  dbReady,
  isExecuting,
  onSelectLevel,
  onChangeSql,
  onExecute,
  onResetStarter,
  onClearSql,
  onRevealHint,
  onOpenReport,
}) => {
  const [schemaExpanded, setSchemaExpanded] = useState(true);
  const challenge = challenges[currentLevelIndex];
  const currentSql = sqlByLevel[challenge.id] ?? challenge.starterSql;
  const revealedCount = hintsRevealedByLevel[challenge.id] ?? 0;

  // A level is unlocked if it's Level 1, already completed, or the previous level is completed
  const isLevelUnlocked = (idx: number) => {
    if (idx === 0) return true;
    const prevId = challenges[idx - 1].id;
    return completedIds.includes(prevId) || completedIds.includes(challenges[idx].id);
  };

  const insertSnippet = (snippet: string) => {
    const trimmed = currentSql.trimEnd();
    const spacer = trimmed.endsWith(' ') || trimmed.endsWith('\n') || trimmed === '' ? '' : ' ';
    onChangeSql(currentSql + spacer + snippet);
  };

  const progressPct = Math.round((completedIds.length / challenges.length) * 100);

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
      {/* Level Progress Rail */}
      <section
        aria-label="Progresso dos níveis"
        className="mb-6 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            Progresso da Investigação ·{' '}
            <span className="font-mono tabular-nums">
              {completedIds.length}/{challenges.length}
            </span>{' '}
            níveis concluídos ({progressPct}%)
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {dbReady ? 'Base de dados MySQL local pronta (Read-Only)' : 'A inicializar motor MySQL...'}
          </p>
        </div>

        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full bg-sky-700 transition-all duration-300 dark:bg-sky-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {challenges.map((lvl, idx) => {
            const done = completedIds.includes(lvl.id);
            const active = idx === currentLevelIndex;
            const unlocked = isLevelUnlocked(idx);

            return (
              <button
                key={lvl.id}
                type="button"
                disabled={!unlocked}
                onClick={() => onSelectLevel(idx)}
                aria-current={active ? 'step' : undefined}
                className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-sky-700 bg-sky-50 text-sky-900 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-200'
                    : done
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900 hover:bg-emerald-50 cursor-pointer dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:bg-emerald-950/60'
                      : unlocked
                        ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                        : 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-600'
                }`}
              >
                <span className="truncate">Nível {lvl.id}</span>
                {done ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-label="Concluído" />
                ) : unlocked ? (
                  <CircleDot className="h-4 w-4 shrink-0 text-sky-700 dark:text-sky-400" aria-label="Disponível" />
                ) : (
                  <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-600" aria-label="Bloqueado" />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Two-Column Investigation Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Challenge Narrative, Scaffolding Hints & Quick Schema */}
        <aside className="space-y-5 lg:col-span-5">
          <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {challenge.subtitulo} <span aria-hidden="true">·</span>{' '}
              {challenge.conceitos.join(' / ')}
            </p>
            <h1 className="font-display mt-1.5 text-xl font-bold text-slate-900 dark:text-slate-100">
              {challenge.titulo}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{challenge.narrativa}</p>

            <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">Objetivo da Consulta</p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{challenge.objetivo}</p>
              <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
                Colunas esperadas:{' '}
                <code className="font-mono font-medium text-slate-800 dark:text-sky-300">
                  {challenge.colunasPedidas.join(', ')}
                </code>
              </p>
            </div>

            {/* Progressive 3-Tier Scaffolding Hints */}
            <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Pistas Pedagógicas ({revealedCount}/3)
                </span>
                {revealedCount < 3 && (
                  <button
                    type="button"
                    onClick={() => onRevealHint(challenge.id)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                  >
                    <HelpCircle className="h-3.5 w-3.5 shrink-0 text-sky-700 dark:text-sky-400" aria-hidden="true" />
                    <span>Pedir Dica {revealedCount + 1}</span>
                  </button>
                )}
              </div>

              {revealedCount > 0 && (
                <div className="mt-3 divide-y divide-sky-100 rounded-lg bg-sky-50/60 px-3.5 py-1 text-xs leading-relaxed text-slate-800 dark:divide-sky-900/60 dark:bg-sky-950/40 dark:text-slate-200">
                  {challenge.dicas.slice(0, revealedCount).map((hint) => (
                    <div key={hint.nivel} className="py-2.5">
                      <p className="font-semibold text-sky-900 dark:text-sky-300">{hint.rotulo}</p>
                      <p className="mt-1">{hint.texto}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Compact Interactive Schema Helper */}
          <section className="rounded-xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setSchemaExpanded((v) => !v)}
              aria-expanded={schemaExpanded}
              className="flex w-full items-center justify-between bg-slate-50 px-5 py-3 text-left text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              <span>Referência Rápida de Tabelas (clica para inserir)</span>
              <ChevronRight
                className={`h-4 w-4 text-slate-500 dark:text-slate-400 transition-transform ${
                  schemaExpanded ? 'rotate-90' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {schemaExpanded && (
              <div className="divide-y divide-slate-100 px-5 py-2 dark:divide-slate-800">
                {SCHEMA_METADATA.map((table) => (
                  <div key={table.name} className="py-2.5">
                    <button
                      type="button"
                      onClick={() => insertSnippet(table.name)}
                      className="font-mono text-xs font-semibold text-sky-800 hover:underline dark:text-sky-400 cursor-pointer"
                    >
                      {table.name}
                    </button>
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                      {table.columns.map((col) => (
                        <button
                          key={col.name}
                          type="button"
                          onClick={() => insertSnippet(col.name)}
                          title={`${col.type} — ${col.description}`}
                          className="font-mono text-[11px] text-slate-600 hover:text-sky-700 dark:text-slate-400 dark:hover:text-sky-300 cursor-pointer"
                        >
                          {col.name}
                          {col.isPrimaryKey ? ' (PK)' : col.isForeignKey ? ' (FK)' : ''}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </aside>

        {/* Right Column: SQL Editor & Results Table */}
        <div className="space-y-5 lg:col-span-7">
          <SqlEditor
            value={currentSql}
            onChange={onChangeSql}
            onExecute={onExecute}
            onResetStarter={onResetStarter}
            onClear={onClearSql}
            isExecuting={isExecuting}
            dbReady={dbReady}
          />

          <ResultsTable
            execution={execution}
            validation={validation}
            hasNextLevel={currentLevelIndex < challenges.length - 1}
            onAdvanceNext={() => onSelectLevel(currentLevelIndex + 1)}
            onOpenReport={onOpenReport}
          />
        </div>
      </div>
    </main>
  );
};
