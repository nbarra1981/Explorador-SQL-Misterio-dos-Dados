import type { Challenge } from './challenges';

export interface QueryResultSet {
  columns: string[];
  values: (string | number | null)[][];
}

export interface ValidationFeedback {
  passed: boolean;
  summary: string;
  details?: string;
}

function normalizeColName(col: string): string {
  const parts = col.trim().split('.');
  return parts[parts.length - 1].toLowerCase();
}

function normalizeCell(val: string | number | null): string {
  if (val === null || val === undefined) return 'NULL';
  return String(val).trim();
}

function rowSignature(row: (string | number | null)[]): string {
  return JSON.stringify(row.map(normalizeCell));
}

function isNonDecreasing(values: (string | number | null)[]): boolean {
  for (let i = 0; i < values.length - 1; i++) {
    const a = values[i];
    const b = values[i + 1];
    if (typeof a === 'number' && typeof b === 'number') {
      if (a > b) return false;
    } else if (String(a) > String(b)) {
      return false;
    }
  }
  return true;
}

function isNonIncreasing(values: (string | number | null)[]): boolean {
  for (let i = 0; i < values.length - 1; i++) {
    const a = values[i];
    const b = values[i + 1];
    if (typeof a === 'number' && typeof b === 'number') {
      if (a < b) return false;
    } else if (String(a) < String(b)) {
      return false;
    }
  }
  return true;
}

export function validateChallengeResult(
  studentResult: QueryResultSet,
  expectedResult: QueryResultSet,
  challenge: Challenge
): ValidationFeedback {
  const { validation } = challenge;
  const studentColsNorm = studentResult.columns.map(normalizeColName);
  const expectedColsNorm = validation.expectedColumns.map(normalizeColName);

  // Check if student query returned 0 rows
  if (studentResult.values.length === 0) {
    return {
      passed: false,
      summary: 'A consulta executou sem erros, mas não devolveu qualquer linha.',
      details: "Revê os critérios da cláusula WHERE ou o formato DATETIME (ex.: '2026-11-14 02:20:00').",
    };
  }

  // Check column alignment (map expected column names to indices in studentResult)
  const colIndexMap: number[] = [];
  const missingCols: string[] = [];

  for (let i = 0; i < expectedColsNorm.length; i++) {
    const expCol = expectedColsNorm[i];
    const isFlexibleLast = validation.flexibleLastColumnAlias && i === expectedColsNorm.length - 1;

    let foundIdx = studentColsNorm.indexOf(expCol);
    if (foundIdx === -1 && isFlexibleLast) {
      // Accept any numeric / aggregate column not already mapped (e.g., COUNT(*), total, qtd)
      foundIdx = studentColsNorm.findIndex((_, idx) => !colIndexMap.includes(idx));
    }

    if (foundIdx === -1) {
      missingCols.push(validation.expectedColumns[i]);
    } else {
      colIndexMap.push(foundIdx);
    }
  }

  if (missingCols.length > 0) {
    return {
      passed: false,
      summary: `Faltam colunas obrigatórias no resultado: ${missingCols.join(', ')}.`,
      details: `Colunas pedidas neste nível: ${challenge.colunasPedidas.join(', ')}.`,
    };
  }

  if (studentResult.columns.length !== expectedColsNorm.length) {
    return {
      passed: false,
      summary: `O resultado tem ${studentResult.columns.length} colunas, mas são pedidas exatamente ${expectedColsNorm.length} (${challenge.colunasPedidas.join(', ')}).`,
      details: 'Substitui SELECT * pela lista explícita das colunas solicitadas no enunciado.',
    };
  }

  // Reorder student values according to expected column order so SELECT cargo, nome still compares cleanly if needed,
  // or keep exact matching.
  const projectedStudentRows = studentResult.values.map((row) => colIndexMap.map((idx) => row[idx]));

  // Check row count & common pedagogical hints
  if (projectedStudentRows.length !== expectedResult.values.length) {
    const customHint = validation.commonMistakeHints?.wrongRowCountMessage?.(
      projectedStudentRows.length,
      expectedResult.values.length
    );

    if (customHint) {
      return {
        passed: false,
        summary: `Número de linhas incorreto (${projectedStudentRows.length} obtidas vs. ${expectedResult.values.length} esperadas).`,
        details: customHint,
      };
    }

    return {
      passed: false,
      summary: `A consulta devolveu ${projectedStudentRows.length} linha(s), mas o critério exige exatamente ${expectedResult.values.length}.`,
      details: 'Verifica as condições de filtragem (WHERE / HAVING) ou se falta eliminar duplicados (DISTINCT).',
    };
  }

  // Multiset comparison of rows (ignoring row order first)
  const expectedCounts = new Map<string, number>();
  for (const row of expectedResult.values) {
    const sig = rowSignature(row);
    expectedCounts.set(sig, (expectedCounts.get(sig) ?? 0) + 1);
  }

  const studentCounts = new Map<string, number>();
  for (const row of projectedStudentRows) {
    const sig = rowSignature(row);
    studentCounts.set(sig, (studentCounts.get(sig) ?? 0) + 1);
  }

  if (expectedCounts.size !== studentCounts.size) {
    return {
      passed: false,
      summary: 'Os dados devolvidos não correspondem ao conjunto esperado para este desafio.',
      details: 'Confirma os operadores de comparação, datas e ligações entre tabelas.',
    };
  }

  for (const [sig, count] of expectedCounts.entries()) {
    if (studentCounts.get(sig) !== count) {
      return {
        passed: false,
        summary: 'Alguns registos não correspondem ao critério do desafio.',
        details: 'Revê os valores filtrados na cláusula WHERE ou HAVING.',
      };
    }
  }

  // Verify ordering rule when required
  if (validation.orderRule.type !== 'none') {
    const targetColName = validation.orderRule.column.toLowerCase();
    const targetIdx = expectedColsNorm.indexOf(targetColName);
    const colSeries = projectedStudentRows.map((r) => r[targetIdx]);

    if (validation.orderRule.type === 'column_desc' && !isNonIncreasing(colSeries)) {
      return {
        passed: false,
        summary: `Os registos estão corretos, mas falta ordenar por "${validation.orderRule.column}" de forma decrescente (DESC).`,
        details: `Adiciona ORDER BY ${validation.orderRule.column} DESC no final da tua consulta.`,
      };
    }

    if (validation.orderRule.type === 'column_asc' && !isNonDecreasing(colSeries)) {
      return {
        passed: false,
        summary: `Os registos estão corretos, mas falta ordenar por "${validation.orderRule.column}" por ordem crescente (ASC).`,
        details: `Adiciona ORDER BY ${validation.orderRule.column} ASC no final da tua consulta.`,
      };
    }
  }

  return {
    passed: true,
    summary: `Pista validada com sucesso! (${projectedStudentRows.length} registo${projectedStudentRows.length === 1 ? '' : 's'} confirmado${projectedStudentRows.length === 1 ? '' : 's'}).`,
    details: challenge.explicacaoSolucao,
  };
}
