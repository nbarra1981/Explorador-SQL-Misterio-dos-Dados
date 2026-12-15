import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import initSqlJs, { type Database } from 'sql.js';
import { DDL_SCRIPT, DML_SCRIPT, KERNEL_DDL_SCRIPT } from './databaseSchema';
import { CHALLENGES } from './challenges';
import { SECONDARY_LESSON_PLAN } from './pedagogicalContent';
import {
  createLessonPlanPdfDocument,
  generateLessonPlanPdfBytes,
  sanitizePdfText,
} from './lessonPlanPdf';
import {
  createChallengeSheetsPdfDocument,
  DEFAULT_CHALLENGE_SHEET_OPTIONS,
  generateChallengeSheetsPdfBytes,
} from './challengeSheetsPdf';
import { executeMysqlMetaCommand, parseAndGuardMysqlQuery, registerMysqlFunctions } from './mysqlDialect';
import { translateSqlError, validateReadOnlySql } from './sqlGuard';
import { validateChallengeResult, type QueryResultSet } from './validator';
import { tokenizeSql } from './sqlHighlighter';
import {
  changeDossierPassword,
  createSaltedUserHash,
  DEFAULT_DOSSIER_HASHES,
  DOSSIER_AUTH_STORAGE_KEY,
  getRemainingLockoutSeconds,
  isCustomPasswordActive,
  loadDossierCredentialStore,
  MAX_FAILED_ATTEMPTS,
  normalizeDossierUsername,
  registerFailedAttempt,
  verifyDossierCredentials,
  type DossierCredentialStore,
} from './teacherAuth';

// Fictitious passwords that only exist in these tests. This repository is public:
// never put the real Dossier passwords here.
const TEST_PASSWORDS = {
  professor: 'exemplo-professor-1',
  professorNew: 'exemplo-professor-2',
  professorReset: 'exemplo-professor-3',
  root: 'exemplo-root-1',
  rootNew: 'exemplo-root-2',
};

async function createNodeTestDb(): Promise<Database> {
  const SQL = await initSqlJs();
  const db = new SQL.Database();
  db.run('PRAGMA foreign_keys = ON;');
  db.run(KERNEL_DDL_SCRIPT);
  db.run(DML_SCRIPT);
  registerMysqlFunctions(db);
  return db;
}

function runQuery(db: Database, sql: string): QueryResultSet {
  const parsed = parseAndGuardMysqlQuery(sql);
  if (!parsed.allowed) {
    assert.fail(`Expected query to be allowed: ${parsed.reason}`);
  }
  if (parsed.kind === 'meta' && parsed.metaAction) {
    const meta = executeMysqlMetaCommand(parsed.metaAction);
    if ('error' in meta) throw new Error(meta.error);
    return meta;
  }
  const res = db.exec(parsed.transpiledSql ?? '');
  if (res.length === 0) return { columns: [], values: [] };
  return {
    columns: res[0].columns,
    values: res[0].values as (string | number | null)[][],
  };
}

test('MySQL DDL uses InnoDB/utf8mb4 types and relational data enforces foreign keys across 4 tables', async () => {
  assert.match(DDL_SCRIPT, /ENGINE=InnoDB/i);
  assert.match(DDL_SCRIPT, /AUTO_INCREMENT/i);
  assert.match(DDL_SCRIPT, /DATETIME/i);
  assert.match(DDL_SCRIPT, /ENUM\(/i);

  const db = await createNodeTestDb();
  const counts = db.exec(`
    SELECT
      (SELECT COUNT(*) FROM locais),
      (SELECT COUNT(*) FROM suspeitos),
      (SELECT COUNT(*) FROM registos_acesso),
      (SELECT COUNT(*) FROM evidencias)
  `);
  assert.deepEqual(counts[0].values[0], [6, 8, 19, 8]);

  const fkViolations = db.exec('PRAGMA foreign_key_check;');
  assert.equal(fkViolations.length, 0);
  db.close();
});

test('MySQL guard blocks destructive, multi-statement, empty, and comment-only queries while permitting CTEs, # comments, and safe literals', () => {
  assert.equal(validateReadOnlySql('').allowed, false);
  assert.equal(validateReadOnlySql('   \n  ').allowed, false);
  assert.equal(validateReadOnlySql('# comentário MySQL\n-- outro\n/* bloco */').allowed, false);
  assert.equal(validateReadOnlySql('DROP TABLE suspeitos;').allowed, false);
  assert.equal(validateReadOnlySql('DELETE FROM suspeitos WHERE id_suspeito = 1;').allowed, false);
  assert.equal(validateReadOnlySql("UPDATE suspeitos SET nome = 'X';").allowed, false);
  assert.equal(validateReadOnlySql("INSERT INTO locais VALUES (9, 'X', 0, 'Pública', 1);").allowed, false);
  assert.equal(validateReadOnlySql('USE caso_02830;').allowed, false);
  assert.equal(validateReadOnlySql('SELECT * FROM suspeitos; DROP TABLE suspeitos;').allowed, false);
  assert.equal(validateReadOnlySql('SELECT 1; SELECT 2;').allowed, false);

  const safeLike = validateReadOnlySql(
    "SELECT * FROM evidencias WHERE descricao LIKE '%update%' OR descricao LIKE '%delete%';"
  );
  assert.equal(safeLike.allowed, true);

  const safeSemicolonInString = validateReadOnlySql("SELECT * FROM evidencias WHERE descricao LIKE '%;%';");
  assert.equal(safeSemicolonInString.allowed, true);

  const safeCte = validateReadOnlySql(
    'WITH ativos AS (SELECT * FROM suspeitos WHERE cartao_ativo = 1) SELECT nome, cargo, nivel_acesso FROM ativos;'
  );
  assert.equal(safeCte.allowed, true);
});

test('MySQL metadata commands (SHOW TABLES, SHOW DATABASES, DESCRIBE, DESC, SHOW COLUMNS) return accurate schema metadata', async () => {
  const db = await createNodeTestDb();

  const tables = runQuery(db, 'SHOW TABLES;');
  assert.deepEqual(tables.columns, ['Tables_in_caso_02830']);
  assert.deepEqual(
    tables.values.map((r) => r[0]),
    ['evidencias', 'locais', 'registos_acesso', 'suspeitos']
  );

  const dbs = runQuery(db, 'SHOW DATABASES;');
  assert.deepEqual(dbs.columns, ['Database']);
  assert.deepEqual(dbs.values, [['caso_02830']]);

  const desc = runQuery(db, 'DESCRIBE suspeitos;');
  assert.deepEqual(desc.columns, ['Field', 'Type', 'Null', 'Key', 'Default', 'Extra']);
  assert.equal(desc.values.length, 6);
  assert.equal(desc.values[0][0], 'id_suspeito');
  assert.equal(desc.values[0][1], 'int');
  assert.equal(desc.values[0][3], 'PRI');
  assert.equal(desc.values[0][5], 'auto_increment');

  const descShort = runQuery(db, 'DESC registos_acesso;');
  assert.equal(descShort.values.some((r) => r[0] === 'data_hora' && r[1] === 'datetime'), true);

  const showCols = runQuery(db, 'SHOW COLUMNS FROM evidencias;');
  assert.equal(showCols.values.length, 6);

  const missingTable = executeMysqlMetaCommand({ kind: 'describe_table', table: 'inexistente' });
  assert.equal('error' in missingTable, true);
  if ('error' in missingTable) {
    assert.match(missingTable.error, /ERROR 1146/);
  }
  db.close();
});

test('MySQL syntax features: backticks, double-quoted strings, &&/||, LIMIT offset,count, CONCAT, date functions, and utf8mb4 LIKE', async () => {
  const db = await createNodeTestDb();

  const backticksAndStrings = runQuery(
    db,
    `# Consulta com estilo MySQL
     SELECT \`nome\`, CONCAT(nome, ' - ', cargo) AS "Etiqueta", YEAR(data_hora) AS ano, HOUR(data_hora) AS hora
     FROM \`suspeitos\` s
     INNER JOIN \`registos_acesso\` r ON s.id_suspeito = r.id_suspeito
     WHERE s.cartao_ativo = TRUE && (r.tipo_evento = "ENTRADA" || r.tipo_evento = "SAIDA")
       && s.cargo LIKE '%tecnico%'
     ORDER BY r.data_hora ASC
     LIMIT 1, 2;`
  );

  assert.deepEqual(backticksAndStrings.columns, ['nome', 'Etiqueta', 'ano', 'hora']);
  assert.equal(backticksAndStrings.values.length, 2);
  assert.equal(backticksAndStrings.values[0][2], 2026);
  assert.equal(typeof backticksAndStrings.values[0][1], 'string');

  db.close();
});

test('All 5 MySQL model solutions pass result-set validation', async () => {
  const db = await createNodeTestDb();
  for (const challenge of CHALLENGES) {
    const result = runQuery(db, challenge.solucaoModelo);
    const feedback = validateChallengeResult(result, result, challenge);
    assert.equal(feedback.passed, true, `Model solution for level ${challenge.id} failed: ${feedback.summary}`);
  }
  db.close();
});

test('Level 1 accepts alternative tie order, column permutation, and CTEs, while rejecting ASC order or SELECT *', async () => {
  const db = await createNodeTestDb();
  const c1 = CHALLENGES[0];
  const expected = runQuery(db, c1.solucaoModelo);

  const altValid = runQuery(
    db,
    'WITH elegiveis AS (SELECT nome, cargo, nivel_acesso FROM suspeitos WHERE nivel_acesso >= 3 AND cartao_ativo = 1) SELECT cargo, nome, nivel_acesso FROM elegiveis ORDER BY nivel_acesso DESC, nome ASC;'
  );
  assert.equal(validateChallengeResult(altValid, expected, c1).passed, true);

  const wrongOrder = runQuery(
    db,
    'SELECT nome, cargo, nivel_acesso FROM suspeitos WHERE nivel_acesso >= 3 AND cartao_ativo = 1 ORDER BY nivel_acesso ASC;'
  );
  const wrongOrderFb = validateChallengeResult(wrongOrder, expected, c1);
  assert.equal(wrongOrderFb.passed, false);
  assert.match(wrongOrderFb.summary, /ORDER BY|decrescente/i);

  const starResult = runQuery(db, 'SELECT * FROM suspeitos WHERE nivel_acesso >= 3 AND cartao_ativo = 1 ORDER BY nivel_acesso DESC;');
  assert.equal(validateChallengeResult(starResult, expected, c1).passed, false);

  const emptyResult = runQuery(db, 'SELECT nome, cargo, nivel_acesso FROM suspeitos WHERE nivel_acesso > 99;');
  const emptyFb = validateChallengeResult(emptyResult, expected, c1);
  assert.equal(emptyFb.passed, false);
  assert.match(emptyFb.summary, /não devolveu qualquer linha/i);
  db.close();
});

test('Level 2 catches missing parentheses around OR and accepts short HH:MM or full HH:MM:SS DATETIME literals', async () => {
  const db = await createNodeTestDb();
  const c2 = CHALLENGES[1];
  const expected = runQuery(db, c2.solucaoModelo);

  const shortDatetimeValid = runQuery(
    db,
    "SELECT id_evidencia, id_local, descricao, relevancia FROM evidencias WHERE hora_recolha BETWEEN '2026-11-14 08:20' AND '2026-11-14 09:10' AND relevancia = 'Alta' AND (descricao LIKE '%sensor%' OR descricao LIKE '%alarme%');"
  );
  assert.equal(validateChallengeResult(shortDatetimeValid, expected, c2).passed, true);

  const noParens = runQuery(
    db,
    "SELECT id_evidencia, id_local, descricao, relevancia FROM evidencias WHERE hora_recolha BETWEEN '2026-11-14 08:20:00' AND '2026-11-14 09:10:00' AND relevancia = 'Alta' AND descricao LIKE '%sensor%' OR descricao LIKE '%alarme%';"
  );
  const fb = validateChallengeResult(noParens, expected, c2);
  assert.equal(fb.passed, false);
  assert.match(fb.details ?? '', /parênteses/i);
  db.close();
});

test('Level 3 enforces chronological ORDER BY data_hora ASC and accepts JOIN shorthand', async () => {
  const db = await createNodeTestDb();
  const c3 = CHALLENGES[2];
  const expected = runQuery(db, c3.solucaoModelo);

  const validJoin = runQuery(
    db,
    "SELECT s.nome, s.cargo, r.data_hora, r.tipo_evento FROM suspeitos s JOIN registos_acesso r ON s.id_suspeito = r.id_suspeito WHERE r.id_local = 4 AND r.data_hora BETWEEN '2026-11-14 01:00:00' AND '2026-11-14 03:00:00' ORDER BY r.data_hora;"
  );
  assert.equal(validateChallengeResult(validJoin, expected, c3).passed, true);

  const descOrder = runQuery(
    db,
    "SELECT s.nome, s.cargo, r.data_hora, r.tipo_evento FROM suspeitos s JOIN registos_acesso r ON s.id_suspeito = r.id_suspeito WHERE r.id_local = 4 AND r.data_hora BETWEEN '2026-11-14 01:00:00' AND '2026-11-14 03:00:00' ORDER BY r.data_hora DESC;"
  );
  const fb = validateChallengeResult(descOrder, expected, c3);
  assert.equal(fb.passed, false);
  assert.match(fb.summary, /crescente|ASC/i);
  db.close();
});

test('Level 4 catches omitted midnight WHERE filter and accepts custom alias or swapped columns', async () => {
  const db = await createNodeTestDb();
  const c4 = CHALLENGES[3];
  const expected4 = runQuery(db, c4.solucaoModelo);

  const alt4 = runQuery(
    db,
    "SELECT COUNT(*) AS qtd, s.nome FROM suspeitos s JOIN registos_acesso r ON s.id_suspeito = r.id_suspeito WHERE r.data_hora BETWEEN '2026-11-14 00:00:00' AND '2026-11-14 04:00:00' GROUP BY s.id_suspeito, s.nome HAVING COUNT(*) > 2;"
  );
  assert.equal(validateChallengeResult(alt4, expected4, c4).passed, true);

  const missingWhere = runQuery(
    db,
    'SELECT s.nome, COUNT(*) AS total_registos FROM suspeitos s JOIN registos_acesso r ON s.id_suspeito = r.id_suspeito GROUP BY s.id_suspeito, s.nome HAVING COUNT(*) > 2;'
  );
  const missingWhereFb = validateChallengeResult(missingWhere, expected4, c4);
  assert.equal(missingWhereFb.passed, false);
  db.close();
});

test('Level 5 accepts subquery or GROUP BY alternatives and catches missing DISTINCT', async () => {
  const db = await createNodeTestDb();
  const c5 = CHALLENGES[4];
  const expected5 = runQuery(db, c5.solucaoModelo);
  assert.equal(expected5.values.length, 1);
  assert.equal(expected5.values[0][0], 'Vasco Peixoto');

  const altSubquery = runQuery(
    db,
    "SELECT DISTINCT s.nome, s.cargo, l.nome_local FROM suspeitos s INNER JOIN registos_acesso r ON s.id_suspeito = r.id_suspeito INNER JOIN locais l ON r.id_local = l.id_local WHERE r.id_local IN (SELECT id_local FROM evidencias WHERE relevancia = 'Alta') AND r.data_hora BETWEEN '2026-11-14 02:20:00' AND '2026-11-14 02:45:00';"
  );
  assert.equal(validateChallengeResult(altSubquery, expected5, c5).passed, true);

  const altGroupBy = runQuery(
    db,
    "SELECT s.nome, s.cargo, l.nome_local FROM suspeitos s INNER JOIN registos_acesso r ON s.id_suspeito = r.id_suspeito INNER JOIN locais l ON r.id_local = l.id_local INNER JOIN evidencias e ON l.id_local = e.id_local WHERE e.relevancia = 'Alta' AND r.data_hora BETWEEN '2026-11-14 02:20:00' AND '2026-11-14 02:45:00' GROUP BY s.id_suspeito, l.id_local;"
  );
  assert.equal(validateChallengeResult(altGroupBy, expected5, c5).passed, true);

  const dup5 = runQuery(
    db,
    "SELECT s.nome, s.cargo, l.nome_local FROM suspeitos s INNER JOIN registos_acesso r ON s.id_suspeito = r.id_suspeito INNER JOIN locais l ON r.id_local = l.id_local INNER JOIN evidencias e ON l.id_local = e.id_local WHERE e.relevancia = 'Alta' AND r.data_hora BETWEEN '2026-11-14 02:20:00' AND '2026-11-14 02:45:00';"
  );
  const dupFb = validateChallengeResult(dup5, expected5, c5);
  assert.equal(dupFb.passed, false);
  assert.match(dupFb.details ?? '', /DISTINCT/i);

  db.close();
});

test('MySQL error translator and tokenizer handle common student mistakes and # comments', () => {
  assert.match(translateSqlError('no such table: suspeito'), /ERROR 1146.*não existe/);
  assert.match(translateSqlError('no such column: Alta'), /ERROR 1054.*Coluna desconhecida/);
  assert.match(translateSqlError('ambiguous column name: id_suspeito'), /ERROR 1052.*ambígua/);
  assert.match(translateSqlError('near "FORM": syntax error'), /ERROR 1064.*sintaxe MySQL/);

  const tokens = tokenizeSql("SELECT `nome` FROM suspeitos WHERE cargo = 'Técnico'; # comentário MySQL");
  assert.equal(tokens[0].type, 'keyword');
  assert.equal(tokens.some((t) => t.type === 'string' && t.value === "'Técnico'"), true);
  assert.equal(tokens.some((t) => t.type === 'comment' && t.value.startsWith('#')), true);
});

test('Dossier sign-in enforces brute-force lockout', () => {
  let state = { failedAttempts: 0, lockoutUntilMs: null as number | null };
  for (let i = 0; i < MAX_FAILED_ATTEMPTS - 1; i++) {
    state = registerFailedAttempt(state, 1000);
    assert.equal(state.lockoutUntilMs, null);
  }
  state = registerFailedAttempt(state, 1000);
  assert.notEqual(state.lockoutUntilMs, null);
  assert.equal(getRemainingLockoutSeconds(state.lockoutUntilMs, 1000), 30);
  assert.equal(getRemainingLockoutSeconds(state.lockoutUntilMs, 32000), 0);
});

test('Multi-user Dossier auth supports Professor and Root accounts, role-scoped password changes, and salted v2 hashes', async () => {
  assert.equal(normalizeDossierUsername(' Professor '), 'professor');
  assert.equal(normalizeDossierUsername('ROOT'), 'root');
  assert.equal(normalizeDossierUsername('aluno'), null);

  assert.equal(isCustomPasswordActive('professor', DEFAULT_DOSSIER_HASHES), false);
  assert.equal(isCustomPasswordActive('root', DEFAULT_DOSSIER_HASHES), false);

  let store: DossierCredentialStore = {
    professor: await createSaltedUserHash('professor', TEST_PASSWORDS.professor),
    root: await createSaltedUserHash('root', TEST_PASSWORDS.root),
  };

  assert.equal(await verifyDossierCredentials('Professor', '', store), null);
  assert.equal(await verifyDossierCredentials('Professor', 'errada', store), null);

  const profAuth = await verifyDossierCredentials('Professor', TEST_PASSWORDS.professor, store);
  assert.equal(profAuth?.id, 'professor');

  const rootAuth = await verifyDossierCredentials('root', TEST_PASSWORDS.root, store);
  assert.equal(rootAuth?.id, 'root');

  assert.equal(await verifyDossierCredentials('Professor', TEST_PASSWORDS.root, store), null);
  assert.equal(await verifyDossierCredentials('desconhecido', TEST_PASSWORDS.professor, store), null);

  // Professor cannot modify Root's password
  const forbidden = await changeDossierPassword({
    authenticatedUser: 'professor',
    targetUser: 'root',
    currentPassword: TEST_PASSWORDS.professor,
    newPassword: TEST_PASSWORDS.rootNew,
    confirmPassword: TEST_PASSWORDS.rootNew,
    store,
  });
  assert.equal(forbidden.ok, false);

  // Weak password rejected
  const weak = await changeDossierPassword({
    authenticatedUser: 'professor',
    targetUser: 'professor',
    currentPassword: TEST_PASSWORDS.professor,
    newPassword: 'abc',
    confirmPassword: 'abc',
    store,
  });
  assert.equal(weak.ok, false);

  // Professor changes own password
  const profChanged = await changeDossierPassword({
    authenticatedUser: 'professor',
    targetUser: 'professor',
    currentPassword: TEST_PASSWORDS.professor,
    newPassword: TEST_PASSWORDS.professorNew,
    confirmPassword: TEST_PASSWORDS.professorNew,
    store,
  });
  assert.equal(profChanged.ok, true);
  if (profChanged.ok) {
    store = profChanged.nextStore;
    assert.match(store.professor, /^v2\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
    assert.equal(isCustomPasswordActive('professor', store), true);
    assert.equal(await verifyDossierCredentials('Professor', TEST_PASSWORDS.professor, store), null);
    assert.equal(
      (await verifyDossierCredentials('Professor', TEST_PASSWORDS.professorNew, store))?.id,
      'professor'
    );
  }

  // Root can reset Professor's password and update Root's password
  const rootResetsProf = await changeDossierPassword({
    authenticatedUser: 'root',
    targetUser: 'professor',
    currentPassword: TEST_PASSWORDS.root,
    newPassword: TEST_PASSWORDS.professorReset,
    confirmPassword: TEST_PASSWORDS.professorReset,
    store,
  });
  assert.equal(rootResetsProf.ok, true);
  if (rootResetsProf.ok) {
    store = rootResetsProf.nextStore;
    assert.equal(
      (await verifyDossierCredentials('professor', TEST_PASSWORDS.professorReset, store))?.id,
      'professor'
    );
  }

  const rootSelfUpdate = await changeDossierPassword({
    authenticatedUser: 'root',
    targetUser: 'root',
    currentPassword: TEST_PASSWORDS.root,
    newPassword: TEST_PASSWORDS.rootNew,
    confirmPassword: TEST_PASSWORDS.rootNew,
    store,
  });
  assert.equal(rootSelfUpdate.ok, true);
  if (rootSelfUpdate.ok) {
    store = rootSelfUpdate.nextStore;
    assert.equal(isCustomPasswordActive('root', store), true);
    assert.equal((await verifyDossierCredentials('Root', TEST_PASSWORDS.rootNew, store))?.id, 'root');
  }
});

test('Passwords once exposed in the repository no longer open the Dossier', () => {
  const exposedHashes = {
    professor: 'e40063401e5e5ccd86e8ea5fad382f3940c77cbf84f680bac66e264f51e79234',
    root: '43782887b4bf8da4572f4150172657cdd7442f1be0bc8fe40e6a32d22db52494',
  };
  assert.match(DEFAULT_DOSSIER_HASHES.professor, /^v2\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
  assert.match(DEFAULT_DOSSIER_HASHES.root, /^v2\$[0-9a-f]{32}\$[0-9a-f]{64}$/);

  // A browser where a password was changed before still has the old hashes saved.
  const saved: Record<string, string> = {
    explorador_sql_dossier_credentials_v1: JSON.stringify(exposedHashes),
  };
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (key: string) => saved[key] ?? null },
  });
  try {
    assert.deepEqual(loadDossierCredentialStore(), DEFAULT_DOSSIER_HASHES);

    // Changes made in the browser after this version are still honoured.
    const changed = { ...DEFAULT_DOSSIER_HASHES, professor: `v2$${'a'.repeat(32)}$${'b'.repeat(64)}` };
    saved[DOSSIER_AUTH_STORAGE_KEY] = JSON.stringify(changed);
    assert.deepEqual(loadDossierCredentialStore(), changed);
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  }
});

test('Password script prints hashes that the Dossier sign-in accepts', async () => {
  const script = fileURLToPath(new URL('../../scripts/gerar-palavras-passe.mjs', import.meta.url));
  const run = (lines: string[]) =>
    spawnSync(process.execPath, [script, '--stdin'], { input: lines.join('\n'), encoding: 'utf8' });

  const good = run([TEST_PASSWORDS.professor, TEST_PASSWORDS.root]);
  assert.equal(good.status, 0, good.stderr);
  assert.equal(good.stdout.includes(TEST_PASSWORDS.professor), false);
  const store = Object.fromEntries(
    [...good.stdout.matchAll(/^(professor|root): '(.+)',$/gm)].map((m) => [m[1], m[2]])
  ) as DossierCredentialStore;
  assert.equal(
    (await verifyDossierCredentials('Professor', TEST_PASSWORDS.professor, store))?.id,
    'professor'
  );
  assert.equal((await verifyDossierCredentials('Root', TEST_PASSWORDS.root, store))?.id, 'root');
  assert.equal(await verifyDossierCredentials('Root', TEST_PASSWORDS.professor, store), null);

  assert.equal(run(['curta1', TEST_PASSWORDS.root]).status, 1);
  assert.equal(run([TEST_PASSWORDS.root, TEST_PASSWORDS.root]).status, 1);
});

test('Custom PDF generator outputs valid A4 PDF bytes with UFCD 02830 lesson plan content and zero invented template text', () => {
  assert.equal(sanitizePdfText('UFCD 02830 – Plano — «Teste»'), 'UFCD 02830 - Plano - "Teste"');

  const serializedPlan = JSON.stringify(SECONDARY_LESSON_PLAN);
  assert.doesNotMatch(
    serializedPlan,
    /aula anterior|próxima aula|trabalho seguinte|assiduidade|necessidades educativas|\bNEE\b|heterogéneo|telemóvel|Padlet|App Inventor|Azambuja/i
  );
  assert.equal(SECONDARY_LESSON_PLAN.objetivosAprendizagem.length >= 4, true);
  assert.equal(SECONDARY_LESSON_PLAN.orientacoesMetodologicas.length >= 4, true);
  assert.equal(SECONDARY_LESSON_PLAN.conteudos.length >= 3, true);
  assert.equal(SECONDARY_LESSON_PLAN.sumario.length >= 3, true);
  assert.equal('contextualizacao' in SECONDARY_LESSON_PLAN, false);
  assert.equal(
    SECONDARY_LESSON_PLAN.orientacoesMetodologicas.some((item) => /gamificada/i.test(item)),
    true
  );

  const doc = createLessonPlanPdfDocument(SECONDARY_LESSON_PLAN);
  assert.equal(doc.getNumberOfPages() >= 1, true);

  const bytes = generateLessonPlanPdfBytes(SECONDARY_LESSON_PLAN);
  const header = new TextDecoder('ascii').decode(bytes.slice(0, 5));
  assert.equal(header, '%PDF-');
  assert.equal(bytes.byteLength > 3000, true);
});

test('Challenge sheets PDF generator outputs valid multi-page A4 PDF for student worksheets and teacher keys', () => {
  assert.throws(
    () => createChallengeSheetsPdfDocument([], DEFAULT_CHALLENGE_SHEET_OPTIONS),
    /Seleciona pelo menos um nível/
  );

  const studentDoc = createChallengeSheetsPdfDocument(CHALLENGES, DEFAULT_CHALLENGE_SHEET_OPTIONS);
  assert.equal(studentDoc.getNumberOfPages() >= 2, true);

  const studentBytes = generateChallengeSheetsPdfBytes(CHALLENGES, DEFAULT_CHALLENGE_SHEET_OPTIONS);
  const studentHeader = new TextDecoder('ascii').decode(studentBytes.slice(0, 5));
  assert.equal(studentHeader, '%PDF-');
  assert.equal(studentBytes.byteLength > 4000, true);

  const singleNoSolDoc = createChallengeSheetsPdfDocument([CHALLENGES[4]], {
    includeSchemaSummary: false,
    includeAnswerBoxes: false,
    includeHints: false,
    includeSolutions: false,
  });
  const singleWithSolDoc = createChallengeSheetsPdfDocument([CHALLENGES[4]], {
    includeSchemaSummary: false,
    includeAnswerBoxes: false,
    includeHints: true,
    includeSolutions: true,
  });
  assert.equal(singleNoSolDoc.getNumberOfPages(), 1);
  assert.equal(singleWithSolDoc.getNumberOfPages(), 2);

  const teacherSingleBytes = generateChallengeSheetsPdfBytes([CHALLENGES[4]], {
    includeSchemaSummary: false,
    includeAnswerBoxes: false,
    includeHints: true,
    includeSolutions: true,
  });
  const teacherHeader = new TextDecoder('ascii').decode(teacherSingleBytes.slice(0, 5));
  assert.equal(teacherHeader, '%PDF-');
  assert.equal(teacherSingleBytes.byteLength > 2000, true);
});
