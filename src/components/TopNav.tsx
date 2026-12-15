import React from 'react';
import { FileCheck2, Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '../App';

export type AppSection =
  | 'briefing'
  | 'workbench'
  | 'schema'
  | 'cheatsheet'
  | 'dossier'
  | 'report';

interface TopNavProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  completedCount: number;
  totalLevels: number;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const NAV_ITEMS: { id: AppSection; label: string }[] = [
  { id: 'workbench', label: 'Investigação' },
  { id: 'schema', label: 'Esquema E-R' },
  { id: 'cheatsheet', label: 'Guia SQL' },
  { id: 'dossier', label: 'Dossier Pedagógico' },
];

export const TopNav: React.FC<TopNavProps> = ({
  activeSection,
  onNavigate,
  completedCount,
  totalLevels,
  theme,
  onToggleTheme,
}) => {
  const isDark = theme === 'dark';

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:gap-8 sm:px-6">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('briefing')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 cursor-pointer dark:text-slate-100 dark:hover:text-sky-400"
        >
          Explorador SQL
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Navegação principal" className="hidden md:flex items-center gap-4 lg:gap-6">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-600 ${
                  isActive
                    ? 'text-sky-700 after:absolute after:inset-x-0 after:-bottom-[13px] after:h-0.5 after:bg-sky-700 dark:text-sky-400 dark:after:bg-sky-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme Toggle + Report Primary Action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Ativar Modo Claro' : 'Ativar Modo Escuro'}
            title={isDark ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {isDark ? (
              <Sun className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{isDark ? 'Modo Claro' : 'Modo Escuro'}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('report')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
              completedCount === totalLevels
                ? 'bg-emerald-700 text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500'
                : 'bg-sky-700 text-white hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500'
            }`}
          >
            <FileCheck2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Relatório ({completedCount}/{totalLevels})</span>
          </button>
        </div>
      </div>

      {/* Compact mobile navigation row */}
      <nav
        aria-label="Navegação móvel"
        className="flex md:hidden flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-100 px-4 py-2 dark:border-slate-800"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`text-xs font-medium py-1 whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'text-sky-700 underline underline-offset-4 dark:text-sky-400'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
