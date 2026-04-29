## Problem

The `/admin` page calls `supabase.rpc("has_role", ...)` from the browser, but the `has_role(uuid, app_role)` function does not grant EXECUTE to the `authenticated` or `anon` roles (only `postgres`, `service_role`, and `sandbox_exec`). The RPC silently fails for logged-in users, so even the verified admin (`srikarbns@gmail.com`) sees "Not authorised".

The user record and role assignment are correct — this is purely a function permission issue.

## Fix

### 1. Database migration

Create a new SECURITY DEFINER function that checks the **current** session user only, and grant EXECUTE to `authenticated`:

```sql
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role = 'admin'::public.app_role
  )
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
```

This is safer than opening up the generic `has_role(uuid, role)` because callers cannot probe arbitrary user IDs or roles — they only learn whether *they themselves* are admin.

The existing `has_role(_user_id, _role)` function stays as-is for use inside RLS policies (where it runs in the database context and doesn't need client EXECUTE).

### 2. Frontend update — `src/pages/Admin.tsx`

Replace the `has_role` RPC call with `is_admin`:

```ts
const { data: ok, error } = await supabase.rpc("is_admin");
```

Remove the `_user_id` / `_role` arguments (no longer needed). Keep the `onAuthStateChange` + `getSession` flow and the "Retry check" button. Surface the RPC error in a toast if it fails so future permission issues are visible instead of silent.

## Files changed

- New migration creating `public.is_admin()` with proper grants
- `src/pages/Admin.tsx` — switch to `is_admin` RPC, improve error surfacing

## After implementation

You'll need to click **Publish → Update** once more, then refresh `/admin`. The admin role assignment in the database is already correct, so no re-login is required.