import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import { DML_SCRIPT, KERNEL_DDL_SCRIPT } from './databaseSchema';
import {
  executeMysqlMetaCommand,
  parseAndGuardMysqlQuery,
  registerMysqlFunctions,
  translateMysqlError,
} from './mysqlDialect';
import type { QueryResultSet } from './validator';

export interface SqlExecutionResponse {
  ok: boolean;
  blocked?: boolean;
  errorMessage?: string;
  result?: QueryResultSet;
  executionTimeMs: number;
}

let sqlJsPromise: Promise<SqlJsStatic> | null = null;

export async function getSqlJs(): Promise<SqlJsStatic> {
  if (!sqlJsPromise) {
    sqlJsPromise = initSqlJs({
      locateFile: () => wasmUrl,
    });
  }
  return sqlJsPromise;
}

export async function createInvestigationDatabase(): Promise<Database> {
  const SQL = await getSqlJs();
  const db = new SQL.Database();
  db.run(KERNEL_DDL_SCRIPT);
  db.run(DML_SCRIPT);
  registerMysqlFunctions(db);
  return db;
}

export function executeReadOnlyQuery(db: Database, rawSql: string): SqlExecutionResponse {
  const start = performance.now();
  const parsed = parseAndGuardMysqlQuery(rawSql);

  if (!parsed.allowed) {
    return {
      ok: false,
      blocked: parsed.blocked,
      errorMessage: parsed.reason,
      executionTimeMs: Math.round((performance.now() - start) * 100) / 100,
    };
  }

  if (parsed.kind === 'meta' && parsed.metaAction) {
    const metaRes = executeMysqlMetaCommand(parsed.metaAction);
    const elapsed = Math.round((performance.now() - start) * 100) / 100;
    if ('error' in metaRes) {
      return {
        ok: false,
        blocked: false,
        errorMessage: metaRes.error,
        executionTimeMs: elapsed,
      };
    }
    return {
      ok: true,
      result: metaRes,
      executionTimeMs: elapsed,
    };
  }

  try {
    const execResult = db.exec(parsed.transpiledSql ?? '');
    const elapsed = Math.round((performance.now() - start) * 100) / 100;

    if (execResult.length === 0) {
      return {
        ok: true,
        result: { columns: [], values: [] },
        executionTimeMs: elapsed,
      };
    }

    const first = execResult[0];
    return {
      ok: true,
      result: {
        columns: first.columns,
        values: first.values as (string | number | null)[][],
      },
      executionTimeMs: elapsed,
    };
  } catch (err) {
    const elapsed = Math.round((performance.now() - start) * 100) / 100;
    const message = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      blocked: false,
      errorMessage: translateMysqlError(message),
      executionTimeMs: elapsed,
    };
  }
}
