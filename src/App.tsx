import { useEffect, useRef, useState } from 'react';
import type { Database } from 'sql.js';
import { CHALLENGES } from './core/challenges';
import { createInvestigationDatabase, executeReadOnlyQuery, type SqlExecutionResponse } from './core/sqlEngine';
import { validateChallengeResult, type QueryResultSet, type ValidationFeedback } from './core/validator';
import { TopNav, type AppSection } from './components/TopNav';
import { CaseBriefing } from './components/CaseBriefing';
import { WorkbenchView } from './components/WorkbenchView';
import { SchemaView } from './components/SchemaView';
import { CheatSheetView } from './components/CheatSheetView';
import { TeacherDossierView } from './components/TeacherDossierView';
import { FinalReportView } from './components/FinalReportView';
import { Footer } from './components/Footer';

const STORAGE_KEY = 'explorador_sql_progress_v1';
const THEME_STORAGE_KEY = 'explorador_sql_theme_v1';

export type ThemeMode = 'light' | 'dark';

function loadInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Ignore storage read issues
  }
  return 'light';
}

interface SavedProgress {
  completedIds: number[];
  hintsRevealedByLevel: Record<number, number>;
  sqlByLevel: Record<number, string>;
  queriesExecutedCount: number;
}

function loadSavedProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedProgress>;
      return {
        completedIds: Array.isArray(parsed.completedIds)
          ? parsed.completedIds.filter((id) => typeof id === 'number' && id >= 1 && id <= CHALLENGES.length)
          : [],
        hintsRevealedByLevel: parsed.hintsRevealedByLevel ?? {},
        sqlByLevel: parsed.sqlByLevel ?? {},
        queriesExecutedCount: typeof parsed.queriesExecutedCount === 'number' ? parsed.queriesExecutedCount : 0,
      };
    }
  } catch {
    // Ignore storage read issues
  }
  return {
    completedIds: [],
    hintsRevealedByLevel: {},
    sqlByLevel: {},
    queriesExecutedCount: 0,
  };
}

export default function App() {
  const initialProgress = loadSavedProgress();
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [section, setSection] = useState<AppSection>(autostart ? 'workbench' : 'briefing');
  const [currentLevelIndex, setCurrentLevelIndex] = useState<number>(() => {
    const firstIncomplete = CHALLENGES.findIndex(
      (c) => !initialProgress.completedIds.includes(c.id)
    );
    return firstIncomplete === -1 ? 0 : firstIncomplete;
  });

  const [completedIds, setCompletedIds] = useState<number[]>(initialProgress.completedIds);
  const [hintsRevealedByLevel, setHintsRevealedByLevel] = useState<Record<number, number>>(
    initialProgress.hintsRevealedByLevel
  );
  const [sqlByLevel, setSqlByLevel] = useState<Record<number, string>>(initialProgress.sqlByLevel);
  const [queriesExecutedCount, setQueriesExecutedCount] = useState<number>(
    initialProgress.queriesExecutedCount
  );

  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);
  const [db, setDb] = useState<Database | null>(null);
  const [dbError, setDbError] = useState<string | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionByLevel, setExecutionByLevel] = useState<Record<number, SqlExecutionResponse>>({});
  const [validationByLevel, setValidationByLevel] = useState<Record<number, ValidationFeedback>>({});
  const expectedCacheRef = useRef<Record<number, QueryResultSet>>({});

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage write issues
    }
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      document.documentElement.classList.toggle('dark', next === 'dark');
      return next;
    });
  };

  useEffect(() => {
    let active = true;
    let instance: Database | null = null;
    createInvestigationDatabase()
      .then((database) => {
        if (!active) {
          database.close();
          return;
        }
        instance = database;
        // Pre-compute expected result sets from model queries
        for (const c of CHALLENGES) {
          const expectedExec = executeReadOnlyQuery(database, c.solucaoModelo);
          if (expectedExec.ok && expectedExec.result) {
            expectedCacheRef.current[c.id] = expectedExec.result;
          }
        }
        setDb(database);
      })
      .catch((err) => {
        if (active) {
          setDbError(err instanceof Error ? err.message : 'Erro ao carregar motor SQLite.');
        }
      });

    return () => {
      active = false;
      if (instance) instance.close();
    };
  }, []);

  useEffect(() => {
    try {
      const payload: SavedProgress = {
        completedIds,
        hintsRevealedByLevel,
        sqlByLevel,
        queriesExecutedCount,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota issues
    }
  }, [completedIds, hintsRevealedByLevel, sqlByLevel, queriesExecutedCount]);

  const currentChallenge = CHALLENGES[currentLevelIndex];

  const handleChangeSql = (newSql: string) => {
    setSqlByLevel((prev) => ({ ...prev, [currentChallenge.id]: newSql }));
  };

  const handleExecute = () => {
    if (!db) return;
    setIsExecuting(true);
    const rawSql = sqlByLevel[currentChallenge.id] ?? currentChallenge.starterSql;
    const response = executeReadOnlyQuery(db, rawSql);

    setQueriesExecutedCount((c) => c + 1);
    setExecutionByLevel((prev) => ({ ...prev, [currentChallenge.id]: response }));

    if (response.ok && response.result) {
      const expected = expectedCacheRef.current[currentChallenge.id];
      if (expected) {
        const fb = validateChallengeResult(response.result, expected, currentChallenge);
        setValidationByLevel((prev) => ({ ...prev, [currentChallenge.id]: fb }));
        if (fb.passed && !completedIds.includes(currentChallenge.id)) {
          setCompletedIds((prev) => [...prev, currentChallenge.id]);
        }
      }
    } else {
      setValidationByLevel((prev) => {
        const copy = { ...prev };
        delete copy[currentChallenge.id];
        return copy;
      });
    }
    setIsExecuting(false);
  };

  const handleResetStarter = () => {
    setSqlByLevel((prev) => ({
      ...prev,
      [currentChallenge.id]: currentChallenge.starterSql,
    }));
  };

  const handleClearSql = () => {
    setSqlByLevel((prev) => ({ ...prev, [currentChallenge.id]: '' }));
  };

  const handleRevealHint = (levelId: number) => {
    setHintsRevealedByLevel((prev) => ({
      ...prev,
      [levelId]: Math.min(3, (prev[levelId] ?? 0) + 1),
    }));
  };

  const handleResetProgress = () => {
    setCompletedIds([]);
    setHintsRevealedByLevel({});
    setSqlByLevel({});
    setQueriesExecutedCount(0);
    setExecutionByLevel({});
    setValidationByLevel({});
    setCurrentLevelIndex(0);
    setSection('workbench');
  };

  const totalHintsUsed = Object.values(hintsRevealedByLevel).reduce((sum, n) => sum + n, 0);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-150">
      <TopNav
        activeSection={section}
        onNavigate={setSection}
        completedCount={completedIds.length}
        totalLevels={CHALLENGES.length}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      <div className="flex-1">
        {dbError && (
          <div role="alert" className="mx-auto mt-4 max-w-[1440px] px-4 sm:px-6">
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-200">
              Não foi possível inicializar o motor MySQL local: {dbError}
            </div>
          </div>
        )}

        {section === 'briefing' && (
          <CaseBriefing
            onStartInvestigation={() => setSection('workbench')}
            onViewSchema={() => setSection('schema')}
            completedCount={completedIds.length}
          />
        )}

        {section === 'workbench' && (
          <WorkbenchView
            challenges={CHALLENGES}
            currentLevelIndex={currentLevelIndex}
            completedIds={completedIds}
            hintsRevealedByLevel={hintsRevealedByLevel}
            sqlByLevel={sqlByLevel}
            execution={executionByLevel[currentChallenge.id] ?? null}
            validation={validationByLevel[currentChallenge.id] ?? null}
            dbReady={Boolean(db)}
            isExecuting={isExecuting}
            onSelectLevel={setCurrentLevelIndex}
            onChangeSql={handleChangeSql}
            onExecute={handleExecute}
            onResetStarter={handleResetStarter}
            onClearSql={handleClearSql}
            onRevealHint={handleRevealHint}
            onOpenReport={() => setSection('report')}
          />
        )}

        {section === 'schema' && <SchemaView db={db} />}

        {section === 'cheatsheet' && <CheatSheetView />}

        {section === 'dossier' && <TeacherDossierView />}

        {section === 'report' && (
          <FinalReportView
            completedIds={completedIds}
            queriesExecutedCount={queriesExecutedCount}
            hintsUsedCount={totalHintsUsed}
            onBackToWorkbench={() => setSection('workbench')}
            onResetProgress={handleResetProgress}
          />
        )}
      </div>

      <Footer />
    </div>
  );
}
