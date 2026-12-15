const TEACHER_SALT = 'explorador-sql-ufcd-02830:';

// Salted SHA-256 digest for legacy single-password fallback compatibility.
export const DEFAULT_TEACHER_HASH =
  'bd335ea4374ed9abc460d001c5d5b239c180d3468005d64559016469e8a59e04';

export type DossierUsername = 'professor' | 'root';

export interface DossierUserMeta {
  id: DossierUsername;
  displayName: 'Professor' | 'Root';
  roleLabel: string;
}

export const DOSSIER_USERS: Record<DossierUsername, DossierUserMeta> = {
  professor: {
    id: 'professor',
    displayName: 'Professor',
    roleLabel: 'Perfil Docente',
  },
  root: {
    id: 'root',
    displayName: 'Root',
    roleLabel: 'Administrador do Dossier',
  },
};

export type DossierCredentialStore = Record<DossierUsername, string>;

// Pre-defined salted SHA-256 digests (never plaintext) for Professor and Root.
export const DEFAULT_DOSSIER_HASHES: DossierCredentialStore = {
  professor: 'e40063401e5e5ccd86e8ea5fad382f3940c77cbf84f680bac66e264f51e79234',
  root: '43782887b4bf8da4572f4150172657cdd7442f1be0bc8fe40e6a32d22db52494',
};

export const DOSSIER_AUTH_STORAGE_KEY = 'explorador_sql_dossier_credentials_v1';
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_FAILED_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MS = 30_000;

const LEGACY_HASH_RE = /^[0-9a-f]{64}$/i;
const SALTED_V2_HASH_RE = /^v2\$([0-9a-f]{16,64})\$([0-9a-f]{64})$/i;

/**
 * Pure SHA-256 fallback for environments where window.crypto.subtle is unavailable.
 */
function pureSha256Hex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);

  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((n) => n.toString(16).padStart(8, '0'))
    .join('');
}

async function sha256Hex(raw: string): Promise<string> {
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    const data = new TextEncoder().encode(raw);
    const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return pureSha256Hex(raw);
}

function generateRandomSaltHex(byteCount = 16): string {
  const bytes = new Uint8Array(byteCount);
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    throw new Error('Gerador criptográfico indisponível neste ambiente.');
  }
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function isValidStoredHash(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return LEGACY_HASH_RE.test(trimmed) || SALTED_V2_HASH_RE.test(trimmed);
}

export async function hashTeacherPassword(password: string): Promise<string> {
  return sha256Hex(`${TEACHER_SALT}${password}`);
}

export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function getExpectedTeacherHash(overrideHash?: string): string {
  const trimmed = overrideHash?.trim().toLowerCase();
  if (trimmed && LEGACY_HASH_RE.test(trimmed)) {
    return trimmed;
  }
  return DEFAULT_TEACHER_HASH;
}

export async function verifyTeacherPassword(
  inputPassword: string,
  overrideHash?: string
): Promise<boolean> {
  if (!inputPassword) return false;
  const candidateHash = await hashTeacherPassword(inputPassword);
  const targetHash = getExpectedTeacherHash(overrideHash);
  return constantTimeEqual(candidateHash, targetHash);
}

export function normalizeDossierUsername(rawUsername: string): DossierUsername | null {
  const normalized = rawUsername.trim().toLowerCase();
  if (normalized === 'professor' || normalized === 'root') {
    return normalized;
  }
  return null;
}

export async function createSaltedUserHash(
  username: DossierUsername,
  password: string,
  explicitSaltHex?: string
): Promise<string> {
  const saltHex = (explicitSaltHex ?? generateRandomSaltHex(16)).toLowerCase();
  const digest = await sha256Hex(`${saltHex}:${username}:${password}`);
  return `v2$${saltHex}$${digest}`;
}

export async function verifyUserHash(
  username: DossierUsername,
  password: string,
  storedHash: string
): Promise<boolean> {
  if (!password || !isValidStoredHash(storedHash)) return false;
  const trimmed = storedHash.trim().toLowerCase();
  const v2Match = SALTED_V2_HASH_RE.exec(trimmed);
  if (v2Match) {
    const [, saltHex, expectedDigest] = v2Match;
    const candidate = await sha256Hex(`${saltHex}:${username}:${password}`);
    return constantTimeEqual(candidate, expectedDigest);
  }
  const candidate = await sha256Hex(`${TEACHER_SALT}${username}:${password}`);
  return constantTimeEqual(candidate, trimmed);
}

export function loadDossierCredentialStore(
  envOverrides?: Partial<Record<DossierUsername, string | undefined>>
): DossierCredentialStore {
  const store: DossierCredentialStore = { ...DEFAULT_DOSSIER_HASHES };

  if (envOverrides?.professor && isValidStoredHash(envOverrides.professor)) {
    store.professor = envOverrides.professor.trim().toLowerCase();
  }
  if (envOverrides?.root && isValidStoredHash(envOverrides.root)) {
    store.root = envOverrides.root.trim().toLowerCase();
  }

  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(DOSSIER_AUTH_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Record<DossierUsername, unknown>>;
        if (isValidStoredHash(parsed.professor)) {
          store.professor = parsed.professor.trim().toLowerCase();
        }
        if (isValidStoredHash(parsed.root)) {
          store.root = parsed.root.trim().toLowerCase();
        }
      }
    }
  } catch {
    // Ignore storage read errors and fall back to defaults/env overrides
  }

  return store;
}

export function saveDossierCredentialStore(store: DossierCredentialStore): void {
  try {
    if (typeof localStorage !== 'undefined') {
      const sanitized: DossierCredentialStore = {
        professor: isValidStoredHash(store.professor)
          ? store.professor.trim().toLowerCase()
          : DEFAULT_DOSSIER_HASHES.professor,
        root: isValidStoredHash(store.root)
          ? store.root.trim().toLowerCase()
          : DEFAULT_DOSSIER_HASHES.root,
      };
      localStorage.setItem(DOSSIER_AUTH_STORAGE_KEY, JSON.stringify(sanitized));
    }
  } catch {
    // Ignore storage write issues
  }
}

export function isCustomPasswordActive(
  username: DossierUsername,
  store: DossierCredentialStore
): boolean {
  return store[username].toLowerCase() !== DEFAULT_DOSSIER_HASHES[username].toLowerCase();
}

export async function verifyDossierCredentials(
  rawUsername: string,
  inputPassword: string,
  store: DossierCredentialStore
): Promise<DossierUserMeta | null> {
  if (!inputPassword) return null;
  const username = normalizeDossierUsername(rawUsername);
  if (!username) {
    // Run dummy digest check so unknown usernames do not short-circuit noticeably faster
    await verifyUserHash('professor', inputPassword, store.professor);
    return null;
  }
  const ok = await verifyUserHash(username, inputPassword, store[username]);
  return ok ? DOSSIER_USERS[username] : null;
}

export function validateNewPasswordPolicy(
  newPassword: string,
  confirmPassword: string,
  currentPassword?: string,
  isSelfChange = true
): { ok: true } | { ok: false; reason: string } {
  if (!newPassword || newPassword.trim().length === 0) {
    return { ok: false, reason: 'A nova palavra-passe não pode estar vazia.' };
  }
  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    return {
      ok: false,
      reason: `A nova palavra-passe deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`,
    };
  }
  if (!/[A-Za-zÀ-ÿ]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
    return {
      ok: false,
      reason: 'A nova palavra-passe deve combinar pelo menos uma letra e um número.',
    };
  }
  if (newPassword !== confirmPassword) {
    return {
      ok: false,
      reason: 'A confirmação não coincide com a nova palavra-passe.',
    };
  }
  if (isSelfChange && currentPassword && newPassword === currentPassword) {
    return {
      ok: false,
      reason: 'A nova palavra-passe deve ser diferente da palavra-passe atual.',
    };
  }
  return { ok: true };
}

export interface ChangeDossierPasswordParams {
  authenticatedUser: DossierUsername;
  targetUser: DossierUsername;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  store: DossierCredentialStore;
}

export type ChangeDossierPasswordResult =
  | { ok: true; nextStore: DossierCredentialStore; updatedUser: DossierUserMeta }
  | { ok: false; error: string };

export async function changeDossierPassword(
  params: ChangeDossierPasswordParams
): Promise<ChangeDossierPasswordResult> {
  const { authenticatedUser, targetUser, currentPassword, newPassword, confirmPassword, store } =
    params;

  if (authenticatedUser !== 'root' && targetUser !== authenticatedUser) {
    return {
      ok: false,
      error: 'Apenas o utilizador Root pode alterar a palavra-passe de outra conta.',
    };
  }

  if (!currentPassword) {
    return {
      ok: false,
      error: 'Introduz a palavra-passe atual para confirmar a alteração.',
    };
  }

  const currentValid = await verifyUserHash(
    authenticatedUser,
    currentPassword,
    store[authenticatedUser]
  );
  if (!currentValid) {
    return {
      ok: false,
      error: 'A palavra-passe atual está incorreta.',
    };
  }

  const policy = validateNewPasswordPolicy(
    newPassword,
    confirmPassword,
    currentPassword,
    authenticatedUser === targetUser
  );
  if (!policy.ok) {
    return { ok: false, error: policy.reason };
  }

  const newHash = await createSaltedUserHash(targetUser, newPassword);
  const nextStore: DossierCredentialStore = {
    ...store,
    [targetUser]: newHash,
  };

  return {
    ok: true,
    nextStore,
    updatedUser: DOSSIER_USERS[targetUser],
  };
}

export interface AuthAttemptState {
  failedAttempts: number;
  lockoutUntilMs: number | null;
}

export function registerFailedAttempt(
  state: AuthAttemptState,
  nowMs: number = Date.now()
): AuthAttemptState {
  const nextCount = state.failedAttempts + 1;
  if (nextCount >= MAX_FAILED_ATTEMPTS) {
    return {
      failedAttempts: 0,
      lockoutUntilMs: nowMs + LOCKOUT_DURATION_MS,
    };
  }
  return {
    failedAttempts: nextCount,
    lockoutUntilMs: null,
  };
}

export function getRemainingLockoutSeconds(
  lockoutUntilMs: number | null,
  nowMs: number = Date.now()
): number {
  if (!lockoutUntilMs) return 0;
  const diff = lockoutUntilMs - nowMs;
  return diff > 0 ? Math.ceil(diff / 1000) : 0;
}
