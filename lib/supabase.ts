import type { Database } from '@/lib/database.types';
import { getClerkInstance } from '@clerk/expo';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_KEY');
}

/**
 * The app's single Supabase client.
 *
 * Clerk owns sign-in, so Supabase never manages a session of its own. Before every
 * request, `accessToken` hands Supabase the current Clerk session token. Supabase
 * verifies it (via the Clerk third-party auth integration), and row level security
 * policies read the user id from it with `auth.jwt() ->> 'sub'`.
 *
 * Signed out (no Clerk session), the token is `null` and requests run as `anon`,
 * which our policies don't allow to see any rows.
 */
export const supabase = createClient<Database>(supabaseUrl, supabaseKey, {
  accessToken: async () => (await getClerkInstance()?.session?.getToken()) ?? null,
});
