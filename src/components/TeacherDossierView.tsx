import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  FileDown,
  Lock,
  Printer,
  Unlock,
} from 'lucide-react';
import { CHALLENGES } from '../core/challenges';
import {
  DEFAULT_CHALLENGE_SHEET_OPTIONS,
  downloadChallengeSheetsPdf,
  type ChallengeSheetPdfOptions,
} from '../core/challengeSheetsPdf';
import { downloadLessonPlanPdf } from '../core/lessonPlanPdf';
import { SECONDARY_LESSON_PLAN } from '../core/pedagogicalContent';
import {
  getRemainingLockoutSeconds,
  MAX_FAILED_ATTEMPTS,
  registerFailedAttempt,
  verifyTeacherPassword,
  type AuthAttemptState,
} from '../core/teacherAuth';

type DossierTab = 'plano' | 'solucoes' | 'fichas';

export const TeacherDossierView: React.FC = () => {
  const [tab, setTab] = useState<DossierTab>('plano');
  const [dossierUnlocked, setDossierUnlocked] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [attemptState, setAttemptState] = useState<AuthAttemptState>({
    failedAttempts: 0,
    lockoutUntilMs: null,
  });
  const [lockoutSeconds, setLockoutSeconds] = useState(0);
  const [printNotice, setPrintNotice] = useState<string | null>(null);
  const [selectedChallengeIds, setSelectedChallengeIds] = useState<number[]>(() =>
    CHALLENGES.map((c) => c.id)
  );
  const [sheetOptions, setSheetOptions] = useState<ChallengeSheetPdfOptions>(
    DEFAULT_CHALLENGE_SHEET_OPTIONS
  );
  const [sheetNotice, setSheetNotice] = useState<string | null>(null);

  const handlePrintLessonPlan = () => {
    setPrintNotice(null);
    try {
      downloadLessonPlanPdf(SECONDARY_LESSON_PLAN, 'plano-de-aula-ufcd-02830.pdf');
      setPrintNotice(
        'Ficheiro PDF personalizado gerado e descarregado (plano-de-aula-ufcd-02830.pdf).'
      );
    } catch (err) {
      setPrintNotice(
        `Não foi possível gerar o PDF: ${err instanceof Error ? err.message : 'erro inesperado'}.`
      );
    }
  };

  const handleToggleChallenge = (id: number) => {
    setSheetNotice(null);
    setSelectedChallengeIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id].sort((a, b) => a - b)
    );
  };

  const handleSelectAllChallenges = () => {
    setSheetNotice(null);
    setSelectedChallengeIds(CHALLENGES.map((c) => c.id));
  };

  const handleExportSelectedSheets = () => {
    setSheetNotice(null);
    const chosen = CHALLENGES.filter((c) => selectedChallengeIds.includes(c.id));
    if (chosen.length === 0) {
      setSheetNotice('Seleciona pelo menos um nível de investigação para gerar o documento PDF.');
      return;
    }
    try {
      const filename = downloadChallengeSheetsPdf(chosen, sheetOptions);
      setSheetNotice(
        `Ficha PDF gerada e descarregada (${filename}) com ${chosen.length} ${
          chosen.length === 1 ? 'nível selecionado' : 'níveis selecionados'
        }.`
      );
    } catch (err) {
      setSheetNotice(
        `Não foi possível gerar a ficha PDF: ${err instanceof Error ? err.message : 'erro inesperado'}.`
      );
    }
  };

  const handleExportSingleSheet = (challengeId: number) => {
    setSheetNotice(null);
    const target = CHALLENGES.find((c) => c.id === challengeId);
    if (!target) return;
    try {
      const filename = downloadChallengeSheetsPdf([target], sheetOptions);
      setSheetNotice(`Ficha PDF do Nível ${target.id} gerada e descarregada (${filename}).`);
    } catch (err) {
      setSheetNotice(
        `Não foi possível gerar a ficha PDF: ${err instanceof Error ? err.message : 'erro inesperado'}.`
      );
    }
  };

  useEffect(() => {
    if (!attemptState.lockoutUntilMs) {
      setLockoutSeconds(0);
      return;
    }
    const updateCountdown = () => {
      const rem = getRemainingLockoutSeconds(attemptState.lockoutUntilMs);
      setLockoutSeconds(rem);
      if (rem === 0) {
        setAttemptState({ failedAttempts: 0, lockoutUntilMs: null });
        setAuthError(null);
      }
    };
    updateCountdown();
    const timer = window.setInterval(updateCountdown, 500);
    return () => window.clearInterval(timer);
  }, [attemptState.lockoutUntilMs]);

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const remaining = getRemainingLockoutSeconds(attemptState.lockoutUntilMs);
    if (remaining > 0) {
      setAuthError(
        `Demasiadas tentativas falhadas. Aguarda ${remaining}s antes de tentar novamente.`
      );
      return;
    }

    const trimmed = passwordInput;
    if (!trimmed) {
      setAuthError('Introduz a palavra-passe docente para aceder ao Dossier Docente.');
      return;
    }

    setIsVerifying(true);
    try {
      const overrideHash = import.meta.env.VITE_TEACHER_PASSWORD_HASH as string | undefined;
      const valid = await verifyTeacherPassword(trimmed, overrideHash);
      if (valid) {
        setDossierUnlocked(true);
        setPasswordInput('');
        setAuthError(null);
        setAttemptState({ failedAttempts: 0, lockoutUntilMs: null });
      } else {
        const nextState = registerFailedAttempt(attemptState);
        setAttemptState(nextState);
        const nextLockout = getRemainingLockoutSeconds(nextState.lockoutUntilMs);
        if (nextLockout > 0) {
          setAuthError(
            `Palavra-passe incorreta. Acesso temporariamente bloqueado por ${nextLockout}s.`
          );
        } else {
          const left = MAX_FAILED_ATTEMPTS - nextState.failedAttempts;
          setAuthError(
            `Palavra-passe incorreta. Restam ${left} tentativa${left === 1 ? '' : 's'} antes do bloqueio temporário.`
          );
        }
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const handleLockDossier = () => {
    setDossierUnlocked(false);
    setPasswordInput('');
    setShowPassword(false);
    setAuthError(null);
  };

  const tabs: { id: DossierTab; label: string }[] = [
    { id: 'plano', label: 'Plano de Aula (90 min)' },
    { id: 'solucoes', label: 'Guia de Resolução' },
    { id: 'fichas', label: 'Fichas' },
  ];

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6">
      <div className="no-print">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Técnico de Desenvolvimento de Software (1.º ano) · UFCD 02830 · Ensino Profissional
        </p>
        <h1 className="font-display mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
          Dossier Pedagógico e Avaliação
        </h1>
        <p className="mt-1 max-w-[75ch] text-sm text-slate-600 dark:text-slate-300">
          Documentação de apoio ao docente: planificação para bloco de 90 minutos, soluções modelo
          comentadas e exportação de fichas de investigação em PDF.
        </p>
      </div>

      {!dossierUnlocked ? (
        <section aria-label="Autenticação docente" className="mt-8">
          <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <Lock className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                  Acesso Reservado a Docentes
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Proteção local por palavra-passe (SHA-256)
                </p>
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              O Dossier Docente contém o Plano de Aula (90 min), o Guia de Resolução e as Fichas
              dos desafios em PDF. Introduz a palavra-passe docente para desbloquear nesta sessão.
            </p>

            <form onSubmit={handleUnlockSubmit} className="mt-5 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="teacher-password-input"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Palavra-passe Docente
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="teacher-password-input"
                    type={showPassword ? 'text' : 'password'}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    disabled={lockoutSeconds > 0 || isVerifying}
                    autoComplete="current-password"
                    placeholder="Introduz a palavra-passe"
                    className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-3 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/20 disabled:bg-slate-100 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-200"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700 dark:text-red-400" aria-hidden="true" />
                  <span>
                    {lockoutSeconds > 0
                      ? `Demasiadas tentativas falhadas. Aguarda ${lockoutSeconds}s antes de tentar novamente.`
                      : authError}
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={lockoutSeconds > 0 || isVerifying}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sky-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                <Unlock className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {lockoutSeconds > 0
                    ? `Bloqueado (${lockoutSeconds}s)`
                    : isVerifying
                      ? 'A verificar...'
                      : 'Desbloquear Dossier Docente'}
                </span>
              </button>
            </form>
          </div>
        </section>
      ) : (
        <>
          <div className="no-print mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-5 py-3 dark:border-emerald-800/70 dark:bg-emerald-950/40">
            <span className="text-xs font-semibold text-emerald-900 dark:text-emerald-200">
              Sessão Docente Ativa · O Dossier volta a ficar bloqueado ao sair do separador ou recarregar a página.
            </span>
            <button
              type="button"
              onClick={handleLockDossier}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bloquear Dossier</span>
            </button>
          </div>

          {/* Functional Segmented Tab Bar */}
          <div
            role="tablist"
            aria-label="Secções do Dossier Docente"
            className="no-print mt-4 flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1 w-fit dark:bg-slate-800/80"
          >
            {tabs.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(t.id)}
                  className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

      {/* Tab 1: Plano de Aula 90 min */}
      {tab === 'plano' && (
        <section aria-label="Plano de Aula (90 minutos)" className="mt-6 space-y-5">
          {printNotice && (
            <div
              role="status"
              className="no-print flex items-start justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-950 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-100"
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

          {/* Header & Identification Strip */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-800/70">
              <div>
                <p className="text-[11px] font-semibold tracking-wide text-sky-800 uppercase dark:text-sky-300">
                  Planificação Didática · Ensino Profissional Secundário
                </p>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  Plano de Aula — {SECONDARY_LESSON_PLAN.identificacao.disciplina}
                </h2>
              </div>
              <button
                type="button"
                onClick={handlePrintLessonPlan}
                className="no-print inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Imprimir Plano</span>
              </button>
            </div>

            <div className="grid grid-cols-1 divide-y divide-slate-200 text-xs sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4 dark:divide-slate-800">
              <div className="p-4">
                <p className="font-semibold text-slate-500 dark:text-slate-400">Curso / Ano</p>
                <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                  {SECONDARY_LESSON_PLAN.identificacao.curso}
                </p>
              </div>
              <div className="p-4">
                <p className="font-semibold text-slate-500 dark:text-slate-400">Unidade Didática</p>
                <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                  {SECONDARY_LESSON_PLAN.identificacao.unidadeDidatica}
                </p>
              </div>
              <div className="p-4">
                <p className="font-semibold text-slate-500 dark:text-slate-400">Tipologia</p>
                <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                  {SECONDARY_LESSON_PLAN.identificacao.tipologia}
                </p>
              </div>
              <div className="p-4">
                <p className="font-semibold text-slate-500 dark:text-slate-400">Duração</p>
                <p className="mt-1 font-mono font-semibold text-sky-800 dark:text-sky-300">
                  {SECONDARY_LESSON_PLAN.identificacao.duracao}
                </p>
              </div>
            </div>
          </div>

          {/* 1. Contextualização & 2. Conteúdos / Objetivos / Sumário */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <article className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                1. Contextualização e Estratégia Pedagógica
              </h3>
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                <p>
                  <strong className="font-semibold text-slate-900 dark:text-slate-100">
                    Enquadramento:
                  </strong>{' '}
                  {SECONDARY_LESSON_PLAN.contextualizacao.perfilTurma}
                </p>
                <p className="border-t border-slate-100 pt-3 dark:border-slate-800">
                  <strong className="font-semibold text-slate-900 dark:text-slate-100">
                    Estratégia pedagógica:
                  </strong>{' '}
                  {SECONDARY_LESSON_PLAN.contextualizacao.estrategiaInclusao}
                </p>
              </div>
            </article>

            <article className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                2. Sumário e Conteúdos Disciplinares
              </h3>
              <div className="mt-3 space-y-3 text-sm text-slate-600 dark:text-slate-300">
                <div>
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">Sumário</p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-5">
                    {SECONDARY_LESSON_PLAN.sumario.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Conteúdos Essenciais (MySQL)
                  </p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-5">
                    {SECONDARY_LESSON_PLAN.conteudos.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>
          </div>

          {/* 3. Objetivos + Alinhamento 90 min */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
            <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-800/70">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                3. Objetivos de Aprendizagem e Alinhamento da Aula (90 min)
              </h3>
            </div>

            <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <ul className="grid grid-cols-1 gap-x-6 gap-y-1.5 list-disc pl-5 text-sm text-slate-600 md:grid-cols-2 dark:text-slate-300">
                {SECONDARY_LESSON_PLAN.objetivosAprendizagem.map((obj, idx) => (
                  <li key={idx}>{obj}</li>
                ))}
              </ul>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="bg-slate-100 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  <tr>
                    <th scope="col" className="border-b border-slate-200 px-5 py-3 whitespace-nowrap dark:border-slate-700">
                      Tempo
                    </th>
                    <th scope="col" className="border-b border-slate-200 px-5 py-3 dark:border-slate-700">
                      Etapa
                    </th>
                    <th scope="col" className="border-b border-slate-200 px-5 py-3 dark:border-slate-700">
                      Ação do Professor
                    </th>
                    <th scope="col" className="border-b border-slate-200 px-5 py-3 dark:border-slate-700">
                      Ação dos Alunos
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {SECONDARY_LESSON_PLAN.alinhamento.map((b) => (
                    <tr key={b.bloco} className="align-top">
                      <td className="px-5 py-4 font-mono text-xs font-semibold text-sky-800 whitespace-nowrap tabular-nums dark:text-sky-300">
                        {b.bloco}
                      </td>
                      <td className="px-5 py-4 font-medium text-slate-900 dark:text-slate-100">{b.atividade}</td>
                      <td className="px-5 py-4 text-slate-600 dark:text-slate-300">{b.papelProfessor}</td>
                      <td className="px-5 py-4 text-slate-600 dark:text-slate-300">{b.papelAluno}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 4. Avaliação, Participação e Recursos */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <article className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                4. Acompanhamento da Prestação dos Alunos (Avaliação)
              </h3>
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                <p>
                  <strong className="font-semibold text-slate-900 dark:text-slate-100">
                    Observação direta:
                  </strong>{' '}
                  {SECONDARY_LESSON_PLAN.avaliacao.observacaoDireta}
                </p>
                <p className="border-t border-slate-100 pt-3 dark:border-slate-800">
                  <strong className="font-semibold text-slate-900 dark:text-slate-100">
                    Evidências (atividades práticas):
                  </strong>{' '}
                  {SECONDARY_LESSON_PLAN.avaliacao.evidenciasPraticas}
                </p>
              </div>
            </article>

            <article className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                5. Participação dos Alunos e Recursos
              </h3>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-600 dark:text-slate-300">
                {SECONDARY_LESSON_PLAN.participacaoAlunos.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
              <p className="mt-4 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-400">
                <strong className="font-semibold text-slate-900 dark:text-slate-200">Recursos:</strong>{' '}
                {SECONDARY_LESSON_PLAN.recursos.join(' · ')}.
              </p>
            </article>
          </div>
        </section>
      )}

      {/* Tab 2: Guia de Resolução */}
      {tab === 'solucoes' && (
        <section className="mt-6 space-y-4">
          {CHALLENGES.map((c) => (
            <article
              key={c.id}
              className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {c.subtitulo} · Colunas: {c.colunasPedidas.join(', ')}
              </p>
              <h3 className="font-display mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                {c.titulo}
              </h3>
              <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-900 p-4 font-mono text-xs text-sky-200 dark:border dark:border-slate-800 dark:bg-slate-950">
                {c.solucaoModelo}
              </pre>
              <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                <strong className="font-semibold text-slate-900 dark:text-slate-100">Critério e Explicação:</strong>{' '}
                {c.explicacaoSolucao}
              </p>
            </article>
          ))}
        </section>
      )}

      {/* Tab 3: Fichas de Investigação (Exportação PDF) */}
      {tab === 'fichas' && (
        <section aria-label="Fichas de Investigação em PDF" className="mt-6 space-y-5">
          {sheetNotice && (
            <div
              role="status"
              className="no-print flex items-start justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-950 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-100"
            >
              <span>{sheetNotice}</span>
              <button
                type="button"
                onClick={() => setSheetNotice(null)}
                className="font-semibold text-sky-800 hover:underline dark:text-sky-300 shrink-0 cursor-pointer"
              >
                Fechar
              </button>
            </div>
          )}

          {/* Export Toolbar & PDF Configuration */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-800/70">
              <div>
                <p className="text-[11px] font-semibold tracking-wide text-sky-800 uppercase dark:text-sky-300">
                  Exportação para Documento PDF · Trabalho Autónomo ou Avaliação
                </p>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  Fichas dos Níveis de Investigação (Explorador SQL)
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {selectedChallengeIds.length < CHALLENGES.length && (
                  <button
                    type="button"
                    onClick={handleSelectAllChallenges}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Selecionar todos ({CHALLENGES.length})
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleExportSelectedSheets}
                  disabled={selectedChallengeIds.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Exportar Selecionados ({selectedChallengeIds.length}/{CHALLENGES.length}) em PDF
                  </span>
                </button>
              </div>
            </div>

            <div className="px-5 py-4">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Opções de conteúdo do documento PDF
              </p>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sheetOptions.includeSchemaSummary}
                    onChange={(e) =>
                      setSheetOptions((prev) => ({
                        ...prev,
                        includeSchemaSummary: e.target.checked,
                      }))
                    }
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-700"
                  />
                  <span>
                    <strong className="block font-semibold text-slate-900 dark:text-slate-100">
                      Resumo do esquema E-R
                    </strong>
                    Inclui tabelas e colunas do esquema relacional no topo da ficha.
                  </span>
                </label>

                <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sheetOptions.includeAnswerBoxes}
                    onChange={(e) =>
                      setSheetOptions((prev) => ({
                        ...prev,
                        includeAnswerBoxes: e.target.checked,
                      }))
                    }
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-700"
                  />
                  <span>
                    <strong className="block font-semibold text-slate-900 dark:text-slate-100">
                      Espaço pautado de resposta
                    </strong>
                    Adiciona área de resposta escrita em cada desafio.
                  </span>
                </label>

                <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sheetOptions.includeHints}
                    onChange={(e) =>
                      setSheetOptions((prev) => ({
                        ...prev,
                        includeHints: e.target.checked,
                      }))
                    }
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-700"
                  />
                  <span>
                    <strong className="block font-semibold text-slate-900 dark:text-slate-100">
                      Incluir dicas pedagógicas
                    </strong>
                    Anexa as pistas progressivas (Dica 1 a 3) em cada nível.
                  </span>
                </label>

                <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sheetOptions.includeSolutions}
                    onChange={(e) =>
                      setSheetOptions((prev) => ({
                        ...prev,
                        includeSolutions: e.target.checked,
                      }))
                    }
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-700"
                  />
                  <span>
                    <strong className="block font-semibold text-slate-900 dark:text-slate-100">
                      Incluir soluções modelo
                    </strong>
                    Adiciona as soluções e critérios em folhas à parte no final do PDF.
                  </span>
                </label>
              </div>
            </div>
          </div>

          {/* Individual Level Cards */}
          <div className="space-y-3">
            {CHALLENGES.map((c) => {
              const checked = selectedChallengeIds.includes(c.id);
              return (
                <article
                  key={c.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <input
                        id={`sheet-level-${c.id}`}
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggleChallenge(c.id)}
                        aria-label={`Incluir ${c.titulo} na ficha PDF`}
                        className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-700 cursor-pointer"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <label
                            htmlFor={`sheet-level-${c.id}`}
                            className="font-display text-base font-bold text-slate-900 dark:text-slate-100 cursor-pointer"
                          >
                            {c.titulo}
                          </label>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            {c.conceitos.join(' · ')}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                          {c.subtitulo} · Colunas pedidas: {c.colunasPedidas.join(', ')}
                        </p>
                        <p className="mt-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                          {c.objetivo}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleExportSingleSheet(c.id)}
                      aria-label={`Descarregar ficha em PDF do ${c.titulo}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <FileDown className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" aria-hidden="true" />
                      <span>Descarregar PDF</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
        </>
      )}
    </main>
  );
};
