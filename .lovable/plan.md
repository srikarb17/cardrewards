## Fix admin role check race condition

**Root cause:** The role is correctly stored in the database (verified). The frontend runs the role check before the Supabase client has the JWT attached, so the RLS-protected query returns 0 rows.

### Changes

**`src/pages/Admin.tsx`**
- Set up `supabase.auth.onAuthStateChange` listener BEFORE calling `getSession()`.
- Replace the direct `from('user_roles').select(...)` with the `has_role` RPC: `supabase.rpc('has_role', { _user_id, _role: 'admin' })` — the security-definer function bypasses RLS timing issues.
- Add a "Retry check" button on the "Not authorised" screen so a stale check can be re-run without signing out.

**`src/pages/Auth.tsx`**
- Same pattern: set up `onAuthStateChange` first, then `getSession()`, redirecting to `/admin` from either path.

No DB or migration changes — your admin role is already correctly assigned.