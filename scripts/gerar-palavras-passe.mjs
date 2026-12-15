#!/usr/bin/env node
// Gera os hashes das palavras-passe do Dossier (Professor e Root).
//
//   node scripts/gerar-palavras-passe.mjs            mostra os dois hashes
//   node scripts/gerar-palavras-passe.mjs --gravar   grava-os em src/core/teacherAuth.ts
//
// Só precisa do Node.js 18 ou superior. Não usa a Internet nem guarda as palavras-passe:
// o resultado contém apenas os hashes.

import { createHash, randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

// Mais exigente do que o mínimo da aplicação: estes hashes ficam num repositório público,
// onde uma palavra-passe curta pode ser descoberta por tentativas.
const MIN_LENGTH = 12;

// Hashes das palavras-passe que estiveram expostas no repositório e não podem voltar a ser usadas.
const REVOKED_HASHES = new Set([
  'e40063401e5e5ccd86e8ea5fad382f3940c77cbf84f680bac66e264f51e79234',
  '43782887b4bf8da4572f4150172657cdd7442f1be0bc8fe40e6a32d22db52494',
]);

const ACCOUNTS = [
  { id: 'professor', label: 'Professor' },
  { id: 'root', label: 'Root' },
];

const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex');

// Mesmo formato que createSaltedUserHash() em src/core/teacherAuth.ts.
function createHashFor(username, password) {
  const salt = randomBytes(16).toString('hex');
  return `v2$${salt}$${sha256(`${salt}:${username}:${password}`)}`;
}

function wasExposed(password) {
  return ACCOUNTS.some(({ id }) =>
    REVOKED_HASHES.has(sha256(`explorador-sql-ufcd-02830:${id}:${password}`))
  );
}

function findProblem(password, previousPasswords) {
  if (password.length < MIN_LENGTH) return `Tem de ter pelo menos ${MIN_LENGTH} caracteres.`;
  if (!/[A-Za-zÀ-ÿ]/.test(password) || !/[0-9]/.test(password)) {
    return 'Tem de ter pelo menos uma letra e um número.';
  }
  if (wasExposed(password)) return 'Essa palavra-passe já esteve exposta no GitHub. Escolhe outra.';
  if (previousPasswords.includes(password)) return 'Usa uma palavra-passe diferente em cada conta.';
  return null;
}

// Lê uma linha do teclado sem mostrar o que é escrito.
function askHidden(question) {
  return new Promise((resolve) => {
    const { stdin, stdout } = process;
    let value = '';
    stdout.write(question);
    stdin.setRawMode(true);
    stdin.setEncoding('utf8');
    stdin.resume();

    const finish = () => {
      stdin.off('data', onData);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write('\n');
    };
    const onData = (chunk) => {
      if (chunk.startsWith('\u001b')) return; // setas e outras teclas especiais
      for (const char of chunk) {
        if (char === '\u0003') {
          finish();
          console.log('Cancelado. Nada foi alterado.');
          process.exit(130);
        }
        if (char === '\r' || char === '\n') {
          finish();
          resolve(value);
          return;
        }
        if (char === '\u007f' || char === '\b') {
          value = Array.from(value).slice(0, -1).join('');
        } else if (char >= ' ') {
          value += char;
        }
      }
    };
    stdin.on('data', onData);
  });
}

async function askPasswords() {
  const passwords = {};
  for (const { id, label } of ACCOUNTS) {
    for (;;) {
      const password = await askHidden(`Nova palavra-passe de ${label}: `);
      const problem = findProblem(password, Object.values(passwords));
      if (problem) {
        console.log(`  ${problem}\n`);
        continue;
      }
      if ((await askHidden('Repete a palavra-passe: ')) !== password) {
        console.log('  As duas não coincidem. Tenta de novo.\n');
        continue;
      }
      passwords[id] = password;
      console.log('');
      break;
    }
  }
  return passwords;
}

// Usado pelos testes automáticos: uma palavra-passe por linha, Professor e depois Root.
async function readPasswordsFromStdin() {
  const lines = [];
  for await (const line of createInterface({ input: process.stdin })) lines.push(line);
  const passwords = {};
  ACCOUNTS.forEach(({ id, label }, index) => {
    const password = lines[index] ?? '';
    const problem = findProblem(password, Object.values(passwords));
    if (problem) {
      console.error(`${label}: ${problem}`);
      process.exit(1);
    }
    passwords[id] = password;
  });
  return passwords;
}

function writeToSource(hashes) {
  const file = fileURLToPath(new URL('../src/core/teacherAuth.ts', import.meta.url));
  if (!existsSync(file)) {
    console.error('Não encontrei src/core/teacherAuth.ts. Usa --gravar só dentro da pasta do projeto.');
    process.exit(1);
  }
  const source = readFileSync(file, 'utf8');
  const block = /(export const DEFAULT_DOSSIER_HASHES: DossierCredentialStore = \{)[^}]*(\};)/;
  if (!block.test(source)) {
    console.error('Não encontrei DEFAULT_DOSSIER_HASHES em src/core/teacherAuth.ts. Nada foi alterado.');
    process.exit(1);
  }
  const entries = ACCOUNTS.map(({ id }) => `  ${id}:\n    '${hashes[id]}',\n`).join('');
  // Função em vez de texto: os hashes têm "$", que o replace() interpretaria.
  writeFileSync(file, source.replace(block, (_, start, end) => `${start}\n${entries}${end}`));
  console.log('Hashes gravados em src/core/teacherAuth.ts.');
}

const args = process.argv.slice(2);
const unknown = args.filter((arg) => arg !== '--gravar' && arg !== '--stdin');
if (unknown.length > 0) {
  console.error(`Opção desconhecida: ${unknown.join(' ')}`);
  process.exit(1);
}

let passwords;
if (args.includes('--stdin')) {
  passwords = await readPasswordsFromStdin();
} else if (process.stdin.isTTY) {
  console.log('Palavras-passe do Dossier. O que escreveres não aparece no ecrã.');
  console.log(`Mínimo de ${MIN_LENGTH} caracteres, com letras e números. Ctrl+C cancela.\n`);
  passwords = await askPasswords();
} else {
  console.error('Este terminal não permite esconder o que escreves.');
  console.error('No Windows, usa a PowerShell ou a Linha de comandos.');
  process.exit(1);
}

const hashes = Object.fromEntries(
  ACCOUNTS.map(({ id }) => [id, createHashFor(id, passwords[id])])
);

if (args.includes('--gravar')) {
  writeToSource(hashes);
} else {
  for (const { id } of ACCOUNTS) console.log(`${id}: '${hashes[id]}',`);
}
