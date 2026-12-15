import React, { useState } from 'react';
import { Eye, KeyRound, Link2, Code2, Copy, Check } from 'lucide-react';
import type { Database } from 'sql.js';
import { DDL_SCRIPT, DML_SCRIPT, SCHEMA_METADATA } from '../core/databaseSchema';
import { executeReadOnlyQuery } from '../core/sqlEngine';
import type { QueryResultSet } from '../core/validator';

interface SchemaViewProps {
  db: Database | null;
}

export const SchemaView: React.FC<SchemaViewProps> = ({ db }) => {
  const [previewTable, setPreviewTable] = useState<string>('suspeitos');
  const [previewResult, setPreviewResult] = useState<QueryResultSet | null>(null);
  const [showDdl, setShowDdl] = useState(false);
  const [copied, setCopied] = useState(false);

  const handlePreview = (tableName: string) => {
    setPreviewTable(tableName);
    if (!db) return;
    const res = executeReadOnlyQuery(db, `SELECT * FROM ${tableName} LIMIT 25;`);
    if (res.ok && res.result) {
      setPreviewResult(res.result);
    }
  };

  // Load initial preview when db is ready and previewResult is null
  React.useEffect(() => {
    if (db && !previewResult) {
      const res = executeReadOnlyQuery(db, `SELECT * FROM ${previewTable} LIMIT 25;`);
      if (res.ok && res.result) {
        setPreviewResult(res.result);
      }
    }
  }, [db, previewResult, previewTable]);

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(`${DDL_SCRIPT}\n\n${DML_SCRIPT}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Modelo Relacional MySQL 8.0 · 4 Tabelas · Integridade Referencial
          </p>
          <h1 className="font-display mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
            Esquema Entidade-Relacionamento (E-R)
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Explora as chaves primárias (PK), chaves estrangeiras (FK) e pré-visualiza os registos
            fictícios de cada tabela.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowDdl((v) => !v)}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Code2 className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
          <span>{showDdl ? 'Ocultar Scripts DDL / DML' : 'Ver Scripts DDL / DML'}</span>
        </button>
      </div>

      {/* Relationship Diagram Summary */}
      <section
        aria-label="Mapa de relacionamentos"
        className="mt-6 grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900 md:grid-cols-3 md:divide-x md:divide-y-0"
      >
        <div className="flex items-center gap-2.5 px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
          <Link2 className="h-4 w-4 shrink-0 text-sky-700 dark:text-sky-400" aria-hidden="true" />
          <span className="font-mono">
            suspeitos.id_suspeito <strong className="text-sky-800 dark:text-sky-300">(1:N)</strong>{' '}
            registos_acesso.id_suspeito
          </span>
        </div>
        <div className="flex items-center gap-2.5 px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
          <Link2 className="h-4 w-4 shrink-0 text-sky-700 dark:text-sky-400" aria-hidden="true" />
          <span className="font-mono">
            locais.id_local <strong className="text-sky-800 dark:text-sky-300">(1:N)</strong>{' '}
            registos_acesso.id_local
          </span>
        </div>
        <div className="flex items-center gap-2.5 px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
          <Link2 className="h-4 w-4 shrink-0 text-sky-700 dark:text-sky-400" aria-hidden="true" />
          <span className="font-mono">
            locais.id_local <strong className="text-sky-800 dark:text-sky-300">(1:N)</strong> evidencias.id_local
          </span>
        </div>
      </section>

      {/* 4 Entity Cards */}
      <section
        aria-label="Tabelas do esquema"
        className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4"
      >
        {SCHEMA_METADATA.map((table) => {
          const isSelected = previewTable === table.name;
          return (
            <article
              key={table.name}
              className={`flex flex-col justify-between rounded-xl border bg-white p-5 transition-colors dark:bg-slate-900 ${
                isSelected
                  ? 'border-sky-700 dark:border-sky-500'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-mono text-base font-bold text-slate-900 dark:text-slate-100">
                    {table.name}
                  </h2>
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    {table.columns.length} cols
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{table.description}</p>

                <ul className="mt-4 divide-y divide-slate-100 border-t border-slate-100 dark:divide-slate-800 dark:border-slate-800">
                  {table.columns.map((col) => (
                    <li
                      key={col.name}
                      className="flex items-center justify-between gap-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-1.5 shrink-0">
                        {col.isPrimaryKey && (
                          <KeyRound
                            className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                            aria-label="Chave Primária"
                          />
                        )}
                        {col.isForeignKey && (
                          <Link2
                            className="h-3.5 w-3.5 shrink-0 text-sky-700 dark:text-sky-400"
                            aria-label="Chave Estrangeira"
                          />
                        )}
                        <span className="font-mono font-medium text-slate-800 dark:text-slate-200">
                          {col.name}
                        </span>
                      </div>
                      <span
                        title={`${col.isPrimaryKey ? 'PK · ' : col.isForeignKey ? 'FK · ' : ''}${col.type}`}
                        className="font-mono text-[11px] text-slate-500 dark:text-slate-400 min-w-0 truncate text-right"
                      >
                        {col.isPrimaryKey ? 'PK · ' : col.isForeignKey ? 'FK · ' : ''}
                        {col.type}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => handlePreview(table.name)}
                className={`mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  isSelected
                    ? 'border-sky-700 bg-sky-700 text-white dark:border-sky-600 dark:bg-sky-600'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Pré-visualizar Dados</span>
              </button>
            </article>
          );
        })}
      </section>

      {/* Live Preview Table */}
      {previewResult && (
        <section
          aria-label={`Pré-visualização da tabela ${previewTable}`}
          className="mt-6 rounded-xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/70">
            <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Amostra de dados: <code className="font-mono text-sky-800 dark:text-sky-300">{previewTable}</code>
            </h3>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {previewResult.values.length} registos mostrados
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-slate-100 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <tr>
                  {previewResult.columns.map((c, colIdx) => {
                    const isNumericCol = previewResult.values.some(
                      (r) => typeof r[colIdx] === 'number'
                    );
                    return (
                      <th
                        key={c}
                        scope="col"
                        className={`border-b border-slate-200 px-4 py-2.5 font-mono whitespace-nowrap dark:border-slate-700 ${
                          isNumericCol ? 'text-right' : ''
                        }`}
                      >
                        {c}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {previewResult.values.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    {row.map((val, cIdx) => {
                      const isNumericCol = previewResult.values.some(
                        (r) => typeof r[cIdx] === 'number'
                      );
                      return (
                        <td
                          key={cIdx}
                          className={`px-4 py-2 text-slate-800 dark:text-slate-200 ${
                            isNumericCol ? 'font-mono tabular-nums text-right' : ''
                          }`}
                        >
                          {String(val)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Collapsible DDL / DML Script Panel */}
      {showDdl && (
        <section className="mt-6 rounded-xl border border-slate-200 bg-slate-900 text-slate-100 overflow-hidden dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
            <span className="font-mono text-xs font-semibold text-slate-200">
              Scripts MySQL DDL (CREATE TABLE) &amp; DML (INSERT INTO)
            </span>
            <button
              type="button"
              onClick={handleCopySql}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{copied ? 'Copiado' : 'Copiar Scripts'}</span>
            </button>
          </div>
          <pre className="max-h-96 overflow-auto p-4 font-mono text-xs leading-relaxed text-slate-200">
            {`${DDL_SCRIPT}\n\n${DML_SCRIPT}`}
          </pre>
        </section>
      )}
    </main>
  );
};
