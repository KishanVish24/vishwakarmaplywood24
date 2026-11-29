import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Normalizes a Supabase URL in case `/rest/v1` was appended when copying from dashboard.
 */
export function normalizeSupabaseUrl(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return null;
  }
}

function firstValidEnv(names: string[]): string | undefined {
  for (const name of names) {
    const val = process.env[name]?.trim();
    if (
      val &&
      !val.startsWith('MY_') &&
      !val.startsWith('YOUR_') &&
      val !== 'undefined'
    ) {
      return val;
    }
  }
  return undefined;
}

const DEFAULT_PUBLIC_SUPABASE_URL = 'https://hgafonckxfpwfknwtapv.supabase.co';
const DEFAULT_PUBLIC_SUPABASE_PUBLISHABLE_KEY =
  'sb_publishable_uvWd8rtPYjS36JUxD4cipQ_8eIjaL4t';

export function getSupabaseServerClient(): {
  client: SupabaseClient | null;
  usingServiceRole: boolean;
  configError?: string;
} {
  const rawUrl = firstValidEnv([
    'SUPABASE_URL',
    'VITE_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_URL',
    'SUPABASE_PROJECT_URL',
  ]);
  const url = normalizeSupabaseUrl(rawUrl) ?? DEFAULT_PUBLIC_SUPABASE_URL;

  const serviceRoleKey = firstValidEnv([
    'SUPABASE_SERVICE_ROLE_KEY',
    'SUPABASE_SERVICE_KEY',
  ]);
  const anonKey =
    firstValidEnv([
      'SUPABASE_ANON_KEY',
      'SUPABASE_PUBLISHABLE_KEY',
      'SUPABASE_KEY',
      'VITE_SUPABASE_ANON_KEY',
      'VITE_SUPABASE_PUBLISHABLE_KEY',
      'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    ]) ?? DEFAULT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  const key = serviceRoleKey || anonKey;
  if (!url || !key) {
    return {
      client: null,
      usingServiceRole: false,
      configError: 'Missing Supabase URL or publishable key.',
    };
  }

  const client = createClient(url, key, {
    db: { schema: 'public' },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return {
    client,
    usingServiceRole: Boolean(serviceRoleKey),
  };
}
