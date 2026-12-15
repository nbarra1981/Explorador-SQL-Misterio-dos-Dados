export type SqlTokenType =
  | 'keyword'
  | 'function'
  | 'string'
  | 'number'
  | 'operator'
  | 'comment'
  | 'identifier'
  | 'whitespace';

export interface SqlToken {
  type: SqlTokenType;
  value: string;
}

const KEYWORDS = new Set([
  'SELECT',
  'DISTINCT',
  'FROM',
  'WHERE',
  'AND',
  'OR',
  'NOT',
  'IN',
  'BETWEEN',
  'LIKE',
  'REGEXP',
  'RLIKE',
  'IS',
  'NULL',
  'TRUE',
  'FALSE',
  'ORDER',
  'BY',
  'ASC',
  'DESC',
  'GROUP',
  'HAVING',
  'INNER',
  'LEFT',
  'RIGHT',
  'JOIN',
  'ON',
  'AS',
  'WITH',
  'CASE',
  'WHEN',
  'THEN',
  'ELSE',
  'END',
  'LIMIT',
  'OFFSET',
  'SHOW',
  'TABLES',
  'COLUMNS',
  'DATABASES',
  'DESCRIBE',
]);

const FUNCTIONS = new Set([
  'COUNT',
  'SUM',
  'AVG',
  'MIN',
  'MAX',
  'COALESCE',
  'IFNULL',
  'IF',
  'CONCAT',
  'CONCAT_WS',
  'YEAR',
  'MONTH',
  'DAY',
  'DAYOFMONTH',
  'HOUR',
  'MINUTE',
  'SECOND',
  'DATE',
  'TIME',
  'NOW',
  'CURDATE',
  'CHAR_LENGTH',
  'CHARACTER_LENGTH',
  'SUBSTRING',
  'LEFT',
  'RIGHT',
  'UCASE',
  'LCASE',
  'LOWER',
  'UPPER',
]);

export function tokenizeSql(sql: string): SqlToken[] {
  const tokens: SqlToken[] = [];
  let i = 0;
  const len = sql.length;

  while (i < len) {
    const ch = sql[i];

    // Whitespace
    if (/\s/.test(ch)) {
      let val = ch;
      i++;
      while (i < len && /\s/.test(sql[i])) {
        val += sql[i++];
      }
      tokens.push({ type: 'whitespace', value: val });
      continue;
    }

    // MySQL line comments (-- or #)
    if ((ch === '-' && sql[i + 1] === '-') || ch === '#') {
      let val = '';
      while (i < len && sql[i] !== '\n') {
        val += sql[i++];
      }
      tokens.push({ type: 'comment', value: val });
      continue;
    }

    // Block comment /* ... */
    if (ch === '/' && sql[i + 1] === '*') {
      let val = '/*';
      i += 2;
      while (i < len && !(sql[i] === '*' && sql[i + 1] === '/')) {
        val += sql[i++];
      }
      if (i < len) {
        val += '*/';
        i += 2;
      }
      tokens.push({ type: 'comment', value: val });
      continue;
    }

    // Single-quoted or double-quoted MySQL string literal
    if (ch === "'" || ch === '"') {
      const quote = ch;
      let val = quote;
      i++;
      while (i < len) {
        val += sql[i];
        if (sql[i] === '\\' && i + 1 < len) {
          val += sql[i + 1];
          i += 2;
          continue;
        }
        if (sql[i] === quote && sql[i + 1] === quote) {
          val += sql[i + 1];
          i += 2;
          continue;
        }
        if (sql[i] === quote) {
          i++;
          break;
        }
        i++;
      }
      tokens.push({ type: 'string', value: val });
      continue;
    }

    // Backtick identifier `nome`
    if (ch === '`') {
      let val = '`';
      i++;
      while (i < len) {
        val += sql[i];
        if (sql[i] === '`') {
          i++;
          break;
        }
        i++;
      }
      tokens.push({ type: 'identifier', value: val });
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch)) {
      let val = ch;
      i++;
      while (i < len && /[0-9.]/.test(sql[i])) {
        val += sql[i++];
      }
      tokens.push({ type: 'number', value: val });
      continue;
    }

    // Words (keywords, functions, identifiers)
    if (/[a-zA-Z_]/.test(ch)) {
      let val = ch;
      i++;
      while (i < len && /[a-zA-Z0-9_]/.test(sql[i])) {
        val += sql[i++];
      }
      const upper = val.toUpperCase();
      if (KEYWORDS.has(upper)) {
        tokens.push({ type: 'keyword', value: val });
      } else if (FUNCTIONS.has(upper)) {
        tokens.push({ type: 'function', value: val });
      } else {
        tokens.push({ type: 'identifier', value: val });
      }
      continue;
    }

    // Operators & punctuation
    if (/[=<>!+\-*/(),.;&|]/.test(ch)) {
      let val = ch;
      i++;
      if (
        ((ch === '<' || ch === '>' || ch === '!') && (sql[i] === '=' || (ch === '<' && sql[i] === '>'))) ||
        (ch === '&' && sql[i] === '&') ||
        (ch === '|' && sql[i] === '|')
      ) {
        val += sql[i++];
      }
      tokens.push({ type: 'operator', value: val });
      continue;
    }

    tokens.push({ type: 'identifier', value: ch });
    i++;
  }

  return tokens;
}
