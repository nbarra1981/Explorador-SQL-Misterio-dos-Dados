import React, { useMemo, useRef } from 'react';
import { Play, RotateCcw, Eraser } from 'lucide-react';
import { tokenizeSql, type SqlTokenType } from '../core/sqlHighlighter';

interface SqlEditorProps {
  value: string;
  onChange: (value: string) => void;
  onExecute: () => void;
  onResetStarter: () => void;
  onClear: () => void;
  isExecuting: boolean;
  dbReady: boolean;
}

const TOKEN_CLASSES: Record<SqlTokenType, string> = {
  keyword: 'text-sky-300 font-semibold',
  function: 'text-amber-300 font-medium',
  string: 'text-emerald-300',
  number: 'text-violet-300',
  operator: 'text-slate-300',
  comment: 'text-slate-400 italic',
  identifier: 'text-slate-100',
  whitespace: '',
};

export const SqlEditor: React.FC<SqlEditorProps> = ({
  value,
  onChange,
  onExecute,
  onResetStarter,
  onClear,
  isExecuting,
  dbReady,
}) => {
  const preRef = useRef<HTMLPreElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const tokens = useMemo(() => tokenizeSql(value), [value]);

  const handleScroll = () => {
    if (preRef.current && textareaRef.current) {
      preRef.current.scrollTop = textareaRef.current.scrollTop;
      preRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (dbReady && !isExecuting) {
        onExecute();
      }
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const updated = value.slice(0, start) + '  ' + value.slice(end);
      onChange(updated);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + 2;
          textareaRef.current.selectionEnd = start + 2;
        }
      });
    }
  };

  return (
    <section
      aria-label="Editor de consultas SQL"
      className="rounded-xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-800/70">
        <div className="flex items-center gap-3">
          <label
            htmlFor="sql-query-editor"
            className="text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            Consola MySQL (Read-Only)
          </label>
          <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400">
            Atalho: Ctrl + Enter
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onResetStarter}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Repor</span>
          </button>
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            <Eraser className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Limpar</span>
          </button>
          <button
            type="button"
            onClick={onExecute}
            disabled={!dbReady || isExecuting}
            className="inline-flex items-center gap-1.5 rounded-md bg-sky-700 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            <Play className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Executar Consulta</span>
          </button>
        </div>
      </div>

      {/* Synchronized syntax-highlight overlay + accessible textarea */}
      <div className="relative h-52 bg-slate-900 dark:bg-slate-950">
        <pre
          ref={preRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 m-0 overflow-hidden p-4 font-mono text-[13px] leading-6 [font-variant-ligatures:none] whitespace-pre-wrap break-words"
        >
          {tokens.map((tok, idx) => (
            <span key={idx} className={TOKEN_CLASSES[tok.type]}>
              {tok.value}
            </span>
          ))}
          {value.endsWith('\n') ? ' ' : ''}
        </pre>
        <textarea
          ref={textareaRef}
          id="sql-query-editor"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          placeholder="Escreve a tua consulta SELECT aqui..."
          className="sql-input relative z-10 h-full w-full resize-none bg-transparent p-4 font-mono text-[13px] leading-6 [font-variant-ligatures:none] text-transparent caret-white selection:bg-sky-500/35 focus:outline-none"
        />
      </div>
    </section>
  );
};
