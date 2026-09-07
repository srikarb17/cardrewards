// Supabase client that sends the local session id as a request header so
// row-level security can scope anonymous rows to the session that created them.
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

let cached: ReturnType<typeof createClient<Database>> | null = null;
let cachedSessionId: string | null = null;

export function sessionScopedSupabase(sessionId: string) {
  if (cached && cachedSessionId === sessionId) return cached;
  cached = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { 'x-session-id': sessionId } },
  });
  cachedSessionId = sessionId;
  return cached;
}
