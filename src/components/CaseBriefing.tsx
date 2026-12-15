import React, { useState } from 'react';
import { ArrowRight, Database, ShieldCheck } from 'lucide-react';

interface CaseBriefingProps {
  onStartInvestigation: () => void;
  onViewSchema: () => void;
  completedCount: number;
}

export const CaseBriefing: React.FC<CaseBriefingProps> = ({
  onStartInvestigation,
  onViewSchema,
  completedCount,
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:py-12">
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
        {/* Narrative & Primary Action */}
        <div className="flex flex-col justify-between lg:col-span-6">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              UFCD 02830 <span aria-hidden="true">·</span> Hardware e Sistemas de Informação
            </p>
            <h1 className="font-display mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl lg:text-[44px] lg:leading-[1.12]">
              O Mistério dos Dados: Desaparecimento do Núcleo-X9
            </h1>
            <p className="mt-5 max-w-[65ch] text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Na madrugada de 14 de novembro, o protótipo criptográfico{' '}
              <strong className="font-semibold text-slate-900 dark:text-slate-100">Núcleo-X9</strong> foi retirado da
              Sala Segura do Campus Tecnológico do Atlântico. A base de dados de segurança registou
              entradas, saídas e vestígios físicos em quatro tabelas relacionadas.
            </p>
            <p className="mt-4 max-w-[65ch] text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Assume o papel de investigador digital. Redige consultas{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-sm font-medium text-slate-800 dark:bg-slate-800 dark:text-sky-300">
                SELECT
              </code>{' '}
              em MySQL local, cruza evidências ao longo de cinco níveis progressivos e identifica
              o responsável com rigor factual.
            </p>
            <blockquote className="mt-6 border-t border-slate-200 pt-4 text-sm italic text-slate-700 dark:border-slate-800 dark:text-slate-300">
              Cada consulta é uma pista. Cada resultado aproxima-te da verdade.
            </blockquote>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onStartInvestigation}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              <span>
                {completedCount > 0 ? 'Continuar Investigação' : 'Iniciar Investigação'}
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onViewSchema}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              <Database className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
              <span>Explorar Esquema E-R</span>
            </button>
          </div>
        </div>

        {/* Visual Blueprint Frame */}
        <div className="lg:col-span-6">
          <div className="h-full min-h-[280px] overflow-hidden rounded-xl border border-slate-200 bg-slate-900 dark:border-slate-800">
            {!imgError ? (
              <img
                src="/src/assets/images/lab_vault_blueprint_1797185228398.jpg"
                alt="Planta técnica isométrica do laboratório de criptografia e Sala Segura onde ocorreu o incidente do Núcleo-X9"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full min-h-[280px] flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800 p-8 text-center text-slate-200">
                <ShieldCheck className="h-12 w-12 text-sky-400" aria-hidden="true" />
                <p className="font-display mt-4 text-lg font-semibold">
                  Planta de Segurança · Sala Segura (Piso 2)
                </p>
                <p className="mt-1 text-sm text-slate-400">
                  Laboratório de Hardware e Cofre de Protótipos
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Full-width 4-column summary strip */}
      <section
        aria-label="Estrutura do exercício"
        className="mt-10 grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4"
      >
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Modelo Relacional</p>
          <p className="font-display mt-1 text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            4 Tabelas
          </p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            suspeitos, locais, registos_acesso e evidencias.
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Progressão Curricular</p>
          <p className="font-display mt-1 text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            5 Níveis SQL
          </p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            De WHERE e LIKE até JOIN, GROUP BY e subconsultas.
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Execução no Navegador</p>
          <p className="font-display mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">MySQL 8.0 Local</p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Modo estritamente read-only e sem servidores externos.
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Privacidade e RGPD</p>
          <p className="font-display mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">100% Fictício</p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Zero recolha de dados pessoais ou contas de utilizador.
          </p>
        </div>
      </section>
    </main>
  );
};
