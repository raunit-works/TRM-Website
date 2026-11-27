import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { TALKREACH_SCHEMA, type Database } from '../types/database.ts';

type TalkreachClient = SupabaseClient<Database, typeof TALKREACH_SCHEMA>;

export const SUPABASE_ENV_KEYS = {
  url: 'NEXT_PUBLIC_SUPABASE_URL',
  publishableKey: 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
  serviceRoleKey: 'SUPABASE_SERVICE_ROLE_KEY',
  ownerEmail: 'OWNER_EMAIL',
} as const;

export type SupabaseEnvironmentStatus = {
  configured: boolean;
  missing: string[];
};

function readEnv(): Record<string, string | undefined> {
  return process.env as Record<string, string | undefined>;
}

export function getSupabaseEnvironmentStatus(
  env: Record<string, string | undefined> = readEnv(),
): SupabaseEnvironmentStatus {
  const keys = Object.values(SUPABASE_ENV_KEYS);
  const missing = keys.filter((key) => !env[key]);
  return { configured: missing.length === 0, missing };
}

function missingKeys(
  env: Record<string, string | undefined>,
  keys: readonly string[],
): string[] {
  return keys.filter((key) => !env[key]);
}

export function createSupabaseAnonClient(
  env: Record<string, string | undefined> = readEnv(),
): TalkreachClient {
  const missing = missingKeys(env, [
    SUPABASE_ENV_KEYS.url,
    SUPABASE_ENV_KEYS.publishableKey,
  ]);
  if (missing.length > 0) {
    throw new Error(`Missing Supabase configuration: ${missing.join(', ')}`);
  }

  return createClient<Database, typeof TALKREACH_SCHEMA>(
    env[SUPABASE_ENV_KEYS.url] as string,
    env[SUPABASE_ENV_KEYS.publishableKey] as string,
    {
      db: {
        schema: TALKREACH_SCHEMA,
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    },
  );
}

export function createSupabaseServiceClient(
  env: Record<string, string | undefined> = readEnv(),
): TalkreachClient {
  const missing = missingKeys(env, [
    SUPABASE_ENV_KEYS.url,
    SUPABASE_ENV_KEYS.serviceRoleKey,
  ]);
  if (missing.length > 0) {
    throw new Error(`Missing Supabase configuration: ${missing.join(', ')}`);
  }

  return createClient<Database, typeof TALKREACH_SCHEMA>(
    env[SUPABASE_ENV_KEYS.url] as string,
    env[SUPABASE_ENV_KEYS.serviceRoleKey] as string,
    {
      db: {
        schema: TALKREACH_SCHEMA,
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    },
  );
}
