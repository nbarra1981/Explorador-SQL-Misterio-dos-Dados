import React from 'react';
import { Accessibility, ShieldCheck } from 'lucide-react';
import { ETHICS_AND_GDPR_AUDIT } from '../core/pedagogicalContent';

export const Footer: React.FC = () => {
  return (
    <footer
      aria-labelledby="footer-ethics-title"
      className="no-print mt-12 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6">
        <div className="border-b border-slate-200/80 pb-3.5 dark:border-slate-800">
          <h2
            id="footer-ethics-title"
            className="font-display text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100"
          >
            Ética e RGPD
          </h2>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-8 md:grid-cols-2 lg:gap-12">
          {/* Bloco 1: Conformidade RGPD e Dados Fictícios */}
          <section aria-labelledby="footer-rgpd-heading">
            <div className="flex items-center gap-2">
              <ShieldCheck
                className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400"
                aria-hidden="true"
              />
              <h3
                id="footer-rgpd-heading"
                className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                Conformidade RGPD e Dados Fictícios
              </h3>
            </div>
            <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-600 marker:text-slate-400 dark:text-slate-300 dark:marker:text-slate-500">
              {ETHICS_AND_GDPR_AUDIT.rgpd.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </section>

          {/* Bloco 2: Acessibilidade e Inclusão */}
          <section aria-labelledby="footer-a11y-heading">
            <div className="flex items-center gap-2">
              <Accessibility
                className="h-4 w-4 shrink-0 text-sky-700 dark:text-sky-400"
                aria-hidden="true"
              />
              <h3
                id="footer-a11y-heading"
                className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                Acessibilidade e Inclusão
              </h3>
            </div>
            <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-600 marker:text-slate-400 dark:text-slate-300 dark:marker:text-slate-500">
              {ETHICS_AND_GDPR_AUDIT.acessibilidade.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </section>
        </div>

        {/* Faixa inferior discreta */}
        <div className="mt-7 flex flex-col gap-1.5 border-t border-slate-200/80 pt-4 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:text-slate-300">
          <p>
            <strong className="font-semibold text-slate-900 dark:text-slate-100">
              Imaginado por:
            </strong>{' '}
            <a
              href="https://nelsonbarra.pt/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-sky-700 underline-offset-4 transition-colors hover:text-sky-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:text-sky-400 dark:hover:text-sky-300"
            >
              Nelson Garcia Barra
            </a>
          </p>
          <p>
            <strong className="font-semibold text-slate-900 dark:text-slate-100">
              Gerado por:
            </strong>{' '}
            <a
              href="https://aistudio.google.com/apps"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-sky-700 underline-offset-4 transition-colors hover:text-sky-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:text-sky-400 dark:hover:text-sky-300"
            >
              Google AI Studio
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
};
