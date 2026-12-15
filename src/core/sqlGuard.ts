import { parseAndGuardMysqlQuery, translateMysqlError } from './mysqlDialect';

export interface GuardResult {
  allowed: boolean;
  cleanedSql: string;
  reason?: string;
}

export function validateReadOnlySql(rawSql: string): GuardResult {
  const outcome = parseAndGuardMysqlQuery(rawSql);
  if (!outcome.allowed) {
    return {
      allowed: false,
      cleanedSql: '',
      reason: outcome.reason,
    };
  }
  return {
    allowed: true,
    cleanedSql: outcome.transpiledSql ?? rawSql.trim().replace(/;+\s*$/, ''),
  };
}

export function translateSqlError(message: string): string {
  return translateMysqlError(message);
}
