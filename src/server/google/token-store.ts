import 'server-only';
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { GOOGLE_OAUTH_ENV_KEYS } from './oauth-config.ts';
import {
  GoogleTokenStoreError,
  type GoogleTokenSet,
  type StoredGoogleToken,
} from './token-types.ts';

type EncryptedTokenFile = {
  version: 1;
  iv: string;
  authTag: string;
  ciphertext: string;
};

function decodeEncryptionKey(env: Record<string, string | undefined>): Buffer {
  const encoded = env[GOOGLE_OAUTH_ENV_KEYS.refreshTokenEncryptionKey]?.trim();
  if (!encoded) {
    throw new GoogleTokenStoreError('missing_refresh_token_encryption_key');
  }
  const key = Buffer.from(encoded, 'base64');
  if (key.length !== 32) {
    throw new GoogleTokenStoreError('invalid_refresh_token_encryption_key');
  }
  return key;
}

function resolveTokenStorePath(env: Record<string, string | undefined>): string {
  const configured = env[GOOGLE_OAUTH_ENV_KEYS.tokenStorePath]?.trim();
  const relative = configured || 'google-oauth.json';
  let resolved: string;
  if (path.isAbsolute(relative)) {
    resolved = relative;
  } else {
    const normalized = path.normalize(relative);
    if (normalized.startsWith('..') || path.isAbsolute(normalized)) {
      throw new GoogleTokenStoreError('token_store_path_invalid');
    }
    resolved = path.join(process.cwd(), '.local-credentials', normalized);
  }
  const segments = resolved.split(path.sep);
  if (path.extname(resolved).toLowerCase() !== '.json') {
    throw new GoogleTokenStoreError('token_store_path_invalid');
  }
  if (segments.includes('public') || segments.includes('.next')) {
    throw new GoogleTokenStoreError('token_store_path_public');
  }
  return resolved;
}

function assertStoredToken(value: unknown): StoredGoogleToken {
  if (!value || typeof value !== 'object') {
    throw new GoogleTokenStoreError('stored_token_invalid');
  }
  const token = value as Partial<StoredGoogleToken>;
  if (
    token.version !== 1 ||
    typeof token.refreshToken !== 'string' ||
    token.refreshToken.length < 1 ||
    typeof token.scope !== 'string' ||
    token.scope.length < 1
  ) {
    throw new GoogleTokenStoreError('stored_token_invalid');
  }
  return {
    version: 1,
    accessToken: typeof token.accessToken === 'string' ? token.accessToken : null,
    refreshToken: token.refreshToken,
    tokenType: typeof token.tokenType === 'string' ? token.tokenType : null,
    scope: token.scope,
    expiresAtMs:
      typeof token.expiresAtMs === 'number' && Number.isFinite(token.expiresAtMs)
        ? token.expiresAtMs
        : null,
    ownerEmail: typeof token.ownerEmail === 'string' ? token.ownerEmail : null,
    obtainedAtMs:
      typeof token.obtainedAtMs === 'number' && Number.isFinite(token.obtainedAtMs)
        ? token.obtainedAtMs
        : Date.now(),
  };
}

export async function writeGoogleTokenSet(
  env: Record<string, string | undefined>,
  token: GoogleTokenSet,
): Promise<void> {
  const key = decodeEncryptionKey(env);
  const filePath = resolveTokenStorePath(env);
  const stored: StoredGoogleToken = {
    version: 1,
    ...token,
    obtainedAtMs: Date.now(),
  };
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(stored), 'utf8'),
    cipher.final(),
  ]);
  const encrypted: EncryptedTokenFile = {
    version: 1,
    iv: iv.toString('base64'),
    authTag: cipher.getAuthTag().toString('base64'),
    ciphertext: ciphertext.toString('base64'),
  };

  await mkdir(path.dirname(filePath), { recursive: true, mode: 0o700 });
  const temporaryPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(temporaryPath, JSON.stringify(encrypted), {
    encoding: 'utf8',
    mode: 0o600,
    flag: 'wx',
  });
  await rename(temporaryPath, filePath);
}

export async function readGoogleTokenSet(
  env: Record<string, string | undefined>,
): Promise<StoredGoogleToken | null> {
  const configuredRefreshToken = env[GOOGLE_OAUTH_ENV_KEYS.refreshToken]?.trim();
  if (configuredRefreshToken) {
    return {
      version: 1,
      accessToken: null,
      refreshToken: configuredRefreshToken,
      tokenType: 'Bearer',
      scope: '',
      expiresAtMs: null,
      ownerEmail: null,
      obtainedAtMs: 0,
    };
  }

  const key = decodeEncryptionKey(env);
  const filePath = resolveTokenStorePath(env);
  let raw: string;
  try {
    raw = await readFile(filePath, 'utf8');
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') return null;
    throw new GoogleTokenStoreError('token_store_read_failed');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new GoogleTokenStoreError('token_store_parse_failed');
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new GoogleTokenStoreError('token_store_invalid');
  }
  const encrypted = parsed as Partial<EncryptedTokenFile>;
  if (
    encrypted.version !== 1 ||
    typeof encrypted.iv !== 'string' ||
    typeof encrypted.authTag !== 'string' ||
    typeof encrypted.ciphertext !== 'string'
  ) {
    throw new GoogleTokenStoreError('token_store_invalid');
  }

  try {
    const decipher = createDecipheriv(
      'aes-256-gcm',
      key,
      Buffer.from(encrypted.iv, 'base64'),
    );
    decipher.setAuthTag(Buffer.from(encrypted.authTag, 'base64'));
    const plaintext = Buffer.concat([
      decipher.update(Buffer.from(encrypted.ciphertext, 'base64')),
      decipher.final(),
    ]);
    return assertStoredToken(JSON.parse(plaintext.toString('utf8')));
  } catch {
    throw new GoogleTokenStoreError('token_store_decrypt_failed');
  }
}

export async function persistGoogleTokenSet(
  env: Record<string, string | undefined>,
  token: GoogleTokenSet,
): Promise<void> {
  if (env[GOOGLE_OAUTH_ENV_KEYS.refreshToken]?.trim()) return;
  await writeGoogleTokenSet(env, token);
}
