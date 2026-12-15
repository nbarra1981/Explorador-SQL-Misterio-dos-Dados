import type { Database } from 'sql.js';
import mysqlParserPkg from 'node-sql-parser/build/mysql';
import { DATABASE_NAME, SCHEMA_METADATA } from './databaseSchema';
import type { QueryResultSet } from './validator';

const { Parser } = mysqlParserPkg as unknown as {
  Parser: new () => {
    astify: (sql: string, opt?: { database?: string }) => unknown;
  };
};

const mysqlParser = new Parser();

export type MysqlMetaAction =
  | { kind: 'show_tables' }
  | { kind: 'show_databases' }
  | { kind: 'describe_table'; table: string };

export interface MysqlParseSuccess {
  allowed: true;
  kind: 'select' | 'meta';
  transpiledSql?: string;
  metaAction?: MysqlMetaAction;
}

export interface MysqlParseFailure {
  allowed: false;
  blocked: boolean;
  reason: string;
}

export type MysqlParseOutcome = MysqlParseSuccess | MysqlParseFailure;

const FORBIDDEN_KEYWORDS = [
  'INSERT',
  'UPDATE',
  'DELETE',
  'DROP',
  'ALTER',
  'CREATE',
  'REPLACE',
  'TRUNCATE',
  'RENAME',
  'GRANT',
  'REVOKE',
  'SET',
  'LOCK',
  'UNLOCK',
  'CALL',
  'LOAD',
  'OUTFILE',
  'ATTACH',
  'DETACH',
  'PRAGMA',
  'VACUUM',
  'REINDEX',
  'BEGIN',
  'COMMIT',
  'ROLLBACK',
  'SAVEPOINT',
  'RELEASE',
  'USE',
];

function stripMysqlCommentsAndLiterals(sql: string): {
  withoutComments: string;
  sanitizedTokensOnly: string;
} {
  let withoutComments = '';
  let sanitized = '';
  let i = 0;
  const len = sql.length;

  while (i < len) {
    const ch = sql[i];
    const next = sql[i + 1];

    // MySQL -- comment or # comment
    if ((ch === '-' && next === '-') || ch === '#') {
      while (i < len && sql[i] !== '\n') {
        i++;
      }
      withoutComments += ' ';
      sanitized += ' ';
      continue;
    }

    // Block comment /* ... */
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < len && !(sql[i] === '*' && sql[i + 1] === '/')) {
        i++;
      }
      i += 2;
      withoutComments += ' ';
      sanitized += ' ';
      continue;
    }

    // Single-quoted string literal (supports \' and '')
    if (ch === "'") {
      withoutComments += ch;
      sanitized += ' ';
      i++;
      while (i < len) {
        withoutComments += sql[i];
        if (sql[i] === '\\' && i + 1 < len) {
          withoutComments += sql[i + 1];
          i += 2;
          continue;
        }
        if (sql[i] === "'" && sql[i + 1] === "'") {
          withoutComments += sql[i + 1];
          i += 2;
          continue;
        }
        if (sql[i] === "'") {
          i++;
          break;
        }
        i++;
      }
      continue;
    }

    // Double-quoted literal or alias
    if (ch === '"') {
      withoutComments += ch;
      sanitized += ' ';
      i++;
      while (i < len) {
        withoutComments += sql[i];
        if (sql[i] === '\\' && i + 1 < len) {
          withoutComments += sql[i + 1];
          i += 2;
          continue;
        }
        if (sql[i] === '"' && sql[i + 1] === '"') {
          withoutComments += sql[i + 1];
          i += 2;
          continue;
        }
        if (sql[i] === '"') {
          i++;
          break;
        }
        i++;
      }
      continue;
    }

    // Backtick identifier `col`
    if (ch === '`') {
      withoutComments += ch;
      sanitized += ' ';
      i++;
      while (i < len) {
        withoutComments += sql[i];
        if (sql[i] === '`') {
          i++;
          break;
        }
        i++;
      }
      continue;
    }

    withoutComments += ch;
    sanitized += ch;
    i++;
  }

  return { withoutComments: withoutComments.trim(), sanitizedTokensOnly: sanitized };
}

/**
 * Transpiles MySQL 8.0 SELECT syntax into kernel-executable SQL while
 * preserving MySQL semantics (backticks, double-quoted string literals,
 * && / || logical operators, LIMIT offset, count, short DATETIME comparisons).
 */
export function transpileMysqlSelect(sql: string): string {
  let out = '';
  let i = 0;
  const len = sql.length;
  let lastWordUpper = '';

  const readPrevWord = (str: string): string => {
    const m = str.trimEnd().match(/([a-zA-Z_][a-zA-Z0-9_]*)$/);
    return m ? m[1].toUpperCase() : '';
  };

  while (i < len) {
    const ch = sql[i];
    const next = sql[i + 1];

    // Strip # or -- comments cleanly
    if ((ch === '-' && next === '-') || ch === '#') {
      while (i < len && sql[i] !== '\n') i++;
      out += ' ';
      continue;
    }

    if (ch === '/' && next === '*') {
      i += 2;
      while (i < len && !(sql[i] === '*' && sql[i + 1] === '/')) i++;
      i += 2;
      out += ' ';
      continue;
    }

    // Backticks -> double quotes for identifier escaping
    if (ch === '`') {
      out += '"';
      i++;
      while (i < len) {
        if (sql[i] === '`') {
          i++;
          break;
        }
        out += sql[i] === '"' ? '""' : sql[i];
        i++;
      }
      out += '"';
      lastWordUpper = '';
      continue;
    }

    // Single-quoted MySQL string literal -> normalize \' to '' and short DATETIME
    if (ch === "'") {
      let inner = '';
      i++;
      while (i < len) {
        if (sql[i] === '\\' && i + 1 < len) {
          inner += sql[i + 1] === "'" ? "''" : sql[i + 1];
          i += 2;
          continue;
        }
        if (sql[i] === "'" && sql[i + 1] === "'") {
          inner += "''";
          i += 2;
          continue;
        }
        if (sql[i] === "'") {
          i++;
          break;
        }
        inner += sql[i];
        i++;
      }
      if (lastWordUpper !== 'LIKE' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(inner)) {
        inner = `${inner}:00`;
      }
      out += `'${inner}'`;
      lastWordUpper = '';
      continue;
    }

    // Double-quoted MySQL string literal (unless immediately following AS as an alias)
    if (ch === '"') {
      const prev = readPrevWord(out);
      let inner = '';
      i++;
      while (i < len) {
        if (sql[i] === '\\' && i + 1 < len) {
          inner += sql[i + 1];
          i += 2;
          continue;
        }
        if (sql[i] === '"' && sql[i + 1] === '"') {
          inner += '"';
          i += 2;
          continue;
        }
        if (sql[i] === '"') {
          i++;
          break;
        }
        inner += sql[i];
        i++;
      }
      if (prev === 'AS') {
        out += `"${inner.replace(/"/g, '""')}"`;
      } else {
        let normalized = inner.replace(/'/g, "''");
        if (lastWordUpper !== 'LIKE' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(normalized)) {
          normalized = `${normalized}:00`;
        }
        out += `'${normalized}'`;
      }
      lastWordUpper = '';
      continue;
    }

    // MySQL && and || logical operators
    if (ch === '&' && next === '&') {
      out += ' AND ';
      i += 2;
      lastWordUpper = 'AND';
      continue;
    }
    if (ch === '|' && next === '|') {
      out += ' OR ';
      i += 2;
      lastWordUpper = 'OR';
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      let word = ch;
      i++;
      while (i < len && /[a-zA-Z0-9_]/.test(sql[i])) {
        word += sql[i++];
      }
      const upper = word.toUpperCase();
      if (upper === 'TRUE') {
        out += '1';
      } else if (upper === 'FALSE') {
        out += '0';
      } else {
        out += word;
      }
      lastWordUpper = upper;
      continue;
    }

    out += ch;
    i++;
  }

  // Convert MySQL LIMIT offset, count -> LIMIT count OFFSET offset
  out = out.replace(
    /\bLIMIT\s+(\d+)\s*,\s*(\d+)\b/gi,
    (_m, offset, count) => `LIMIT ${count} OFFSET ${offset}`
  );

  return out.trim().replace(/;+\s*$/, '');
}

export function translateMysqlError(message: string): string {
  const noTable = message.match(/no such table:\s*([^\s]+)/i);
  if (noTable) {
    return `ERROR 1146 (42S02): A tabela '${DATABASE_NAME}.${noTable[1]}' não existe. Verifica os nomes no Esquema E-R ou executa SHOW TABLES;`;
  }

  const noColumn = message.match(/no such column:\s*([^\s]+)/i);
  if (noColumn) {
    const col = noColumn[1];
    return `ERROR 1054 (42S22): Coluna desconhecida '${col}' na lista de campos ou filtro. Confirma a grafia com DESCRIBE <tabela>; ou verifica se faltam aspas em texto (ex.: '${col}').`;
  }

  const ambiguous = message.match(/ambiguous column name:\s*([^\s]+)/i);
  if (ambiguous) {
    return `ERROR 1052 (23000): A coluna '${ambiguous[1]}' é ambígua no JOIN. Qualifica com a tabela ou alias (ex.: s.${ambiguous[1]}).`;
  }

  if (/misuse of aggregate/i.test(message)) {
    return 'ERROR 1140 (42000): Uso inválido de função de agregação (ex.: COUNT). Lembra-te de agrupar colunas não agregadas em GROUP BY e usar HAVING para filtrar agregações.';
  }

  if (/HAVING clause on a non-aggregate/i.test(message)) {
    return 'ERROR 1064 (42000): A cláusula HAVING exige agrupamento com GROUP BY.';
  }

  const syntax = message.match(/near\s+"([^"]+)":\s*syntax error/i);
  if (syntax) {
    return `ERROR 1064 (42000): Erro de sintaxe MySQL perto de '${syntax[1]}'. Verifica vírgulas, aspas, parênteses e ordem das cláusulas.`;
  }

  if (/incomplete input/i.test(message)) {
    return 'ERROR 1064 (42000): Instrução MySQL incompleta. Verifica se fechaste todas as aspas ou parênteses.';
  }

  return `ERROR MySQL: ${message}`;
}

export function parseAndGuardMysqlQuery(rawSql: string): MysqlParseOutcome {
  const trimmed = rawSql.trim();
  if (!trimmed) {
    return {
      allowed: false,
      blocked: true,
      reason: 'Escreve uma consulta MySQL (SELECT, SHOW TABLES ou DESCRIBE) antes de executar.',
    };
  }

  const { withoutComments, sanitizedTokensOnly } = stripMysqlCommentsAndLiterals(trimmed);
  if (!withoutComments) {
    return {
      allowed: false,
      blocked: true,
      reason: 'A consulta contém apenas comentários. Escreve uma instrução MySQL válida.',
    };
  }

  const withoutTrailingSemi = sanitizedTokensOnly.trim().replace(/;+\s*$/, '');
  if (withoutTrailingSemi.includes(';')) {
    return {
      allowed: false,
      blocked: true,
      reason: 'Executa apenas uma instrução MySQL de cada vez (remove pontos e vírgulas intermédios).',
    };
  }

  for (const kw of FORBIDDEN_KEYWORDS) {
    const regex = new RegExp(`\\b${kw}\\b`, 'i');
    if (regex.test(sanitizedTokensOnly)) {
      return {
        allowed: false,
        blocked: true,
        reason: `Operação bloqueada: a consola MySQL está em modo estritamente de leitura (read-only). A palavra-chave "${kw}" não é permitida.`,
      };
    }
  }

  // Parse using real MySQL 8 grammar (node-sql-parser)
  let astRaw: unknown;
  try {
    astRaw = mysqlParser.astify(withoutComments, { database: 'MySQL' });
  } catch (err) {
    const e = err as { message?: string; location?: { start?: { line?: number; column?: number } } };
    const loc = e.location?.start;
    const pos = loc ? ` (linha ${loc.line}, coluna ${loc.column})` : '';
    return {
      allowed: false,
      blocked: false,
      reason: `ERROR 1064 (42000): Erro de sintaxe MySQL${pos}. Verifica a ordem das cláusulas (SELECT -> FROM -> JOIN -> WHERE -> GROUP BY -> HAVING -> ORDER BY), aspas e parênteses.`,
    };
  }

  const nodes = Array.isArray(astRaw) ? astRaw : [astRaw];
  if (nodes.length !== 1 || !nodes[0] || typeof nodes[0] !== 'object') {
    return {
      allowed: false,
      blocked: true,
      reason: 'Executa apenas uma instrução MySQL válida de cada vez.',
    };
  }

  const stmt = nodes[0] as { type?: string; keyword?: string; table?: string; from?: Array<{ table?: string }> };
  const stmtType = (stmt.type ?? '').toLowerCase();

  if (stmtType === 'show') {
    const kw = (stmt.keyword ?? '').toLowerCase();
    if (kw === 'tables') {
      return { allowed: true, kind: 'meta', metaAction: { kind: 'show_tables' } };
    }
    if (kw === 'databases') {
      return { allowed: true, kind: 'meta', metaAction: { kind: 'show_databases' } };
    }
    if (kw === 'columns' && stmt.from?.[0]?.table) {
      return {
        allowed: true,
        kind: 'meta',
        metaAction: { kind: 'describe_table', table: stmt.from[0].table },
      };
    }
    return {
      allowed: false,
      blocked: true,
      reason: 'Comando SHOW suportado nesta consola: SHOW TABLES;, SHOW DATABASES; ou SHOW COLUMNS FROM <tabela>;.',
    };
  }

  if (stmtType === 'desc' && stmt.table) {
    return {
      allowed: true,
      kind: 'meta',
      metaAction: { kind: 'describe_table', table: stmt.table },
    };
  }

  if (stmtType !== 'select') {
    return {
      allowed: false,
      blocked: true,
      reason: 'Apenas consultas de leitura (SELECT, SHOW TABLES, DESCRIBE) são permitidas nesta investigação.',
    };
  }

  return {
    allowed: true,
    kind: 'select',
    transpiledSql: transpileMysqlSelect(withoutComments),
  };
}

export function executeMysqlMetaCommand(action: MysqlMetaAction): QueryResultSet | { error: string } {
  if (action.kind === 'show_databases') {
    return {
      columns: ['Database'],
      values: [[DATABASE_NAME]],
    };
  }

  if (action.kind === 'show_tables') {
    const names = SCHEMA_METADATA.map((t) => t.name).sort();
    return {
      columns: [`Tables_in_${DATABASE_NAME}`],
      values: names.map((n) => [n]),
    };
  }

  const target = action.table.toLowerCase();
  const tableMeta = SCHEMA_METADATA.find((t) => t.name.toLowerCase() === target);
  if (!tableMeta) {
    return {
      error: `ERROR 1146 (42S02): A tabela '${DATABASE_NAME}.${action.table}' não existe. Executa SHOW TABLES; para listar as tabelas disponíveis.`,
    };
  }

  return {
    columns: ['Field', 'Type', 'Null', 'Key', 'Default', 'Extra'],
    values: tableMeta.columns.map((col) => [
      col.name,
      col.type.toLowerCase(),
      col.nullable ? 'YES' : 'NO',
      col.isPrimaryKey ? 'PRI' : col.isForeignKey ? 'MUL' : '',
      col.name === 'cartao_ativo' ? '1' : null,
      col.extra ?? '',
    ]),
  };
}

function foldAccents(s: unknown): string {
  return String(s)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function registerMysqlFunctions(db: Database): void {
  db.create_function('CONCAT', (...args: unknown[]) => {
    if (args.some((a) => a === null || a === undefined)) return null;
    return args.map(String).join('');
  });

  db.create_function('CONCAT_WS', (sep: unknown, ...args: unknown[]) => {
    if (sep === null || sep === undefined) return null;
    return args
      .filter((a) => a !== null && a !== undefined)
      .map(String)
      .join(String(sep));
  });

  db.create_function('YEAR', (dt: unknown) => (dt ? Number(String(dt).slice(0, 4)) : null));
  db.create_function('MONTH', (dt: unknown) => (dt ? Number(String(dt).slice(5, 7)) : null));
  db.create_function('DAY', (dt: unknown) => (dt ? Number(String(dt).slice(8, 10)) : null));
  db.create_function('DAYOFMONTH', (dt: unknown) => (dt ? Number(String(dt).slice(8, 10)) : null));
  db.create_function('HOUR', (dt: unknown) => (dt ? Number(String(dt).slice(11, 13)) : null));
  db.create_function('MINUTE', (dt: unknown) => (dt ? Number(String(dt).slice(14, 16)) : null));
  db.create_function('SECOND', (dt: unknown) => (dt ? Number(String(dt).slice(17, 19) || 0) : null));
  db.create_function('DATE', (dt: unknown) => (dt ? String(dt).slice(0, 10) : null));
  db.create_function('TIME', (dt: unknown) => (dt ? String(dt).slice(11, 19) : null));
  db.create_function('NOW', () => {
    const d = new Date();
    return d.toISOString().replace('T', ' ').slice(0, 19);
  });
  db.create_function('CURDATE', () => new Date().toISOString().slice(0, 10));
  db.create_function('CHAR_LENGTH', (s: unknown) => (s === null || s === undefined ? null : String(s).length));
  db.create_function('CHARACTER_LENGTH', (s: unknown) =>
    s === null || s === undefined ? null : String(s).length
  );
  db.create_function('UCASE', (s: unknown) =>
    s === null || s === undefined ? null : String(s).toUpperCase()
  );
  db.create_function('LCASE', (s: unknown) =>
    s === null || s === undefined ? null : String(s).toLowerCase()
  );
  db.create_function('LEFT', (s: unknown, n: unknown) =>
    s === null || s === undefined ? null : String(s).slice(0, Number(n))
  );
  db.create_function('RIGHT', (s: unknown, n: unknown) => {
    if (s === null || s === undefined) return null;
    const str = String(s);
    const len = Number(n);
    return len <= 0 ? '' : str.slice(-len);
  });
  db.create_function('SUBSTRING', (s: unknown, pos: unknown, len?: unknown) => {
    if (s === null || s === undefined) return null;
    const str = String(s);
    const start = Math.max(0, Number(pos) - 1);
    return len !== undefined ? str.slice(start, start + Number(len)) : str.slice(start);
  });
  db.create_function('IF', (cond: unknown, a: unknown, b: unknown) => (cond ? a : b));

  db.create_function('regexp', (pattern: unknown, value: unknown) => {
    if (pattern === null || value === null || pattern === undefined || value === undefined) return 0;
    try {
      return new RegExp(String(pattern), 'i').test(String(value)) ? 1 : 0;
    } catch {
      return 0;
    }
  });

  // MySQL utf8mb4_0900_ai_ci accent-insensitive & case-insensitive LIKE
  db.create_function('like', (pattern: unknown, value: unknown) => {
    if (pattern === null || value === null || pattern === undefined || value === undefined) return 0;
    const escaped = foldAccents(pattern)
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      .replace(/%/g, '.*')
      .replace(/_/g, '.');
    return new RegExp(`^${escaped}$`, 's').test(foldAccents(value)) ? 1 : 0;
  });
}
