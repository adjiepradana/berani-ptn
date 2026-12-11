import "server-only";
import { createClient as createSupabaseJsClient } from "@supabase/supabase-js";
import { createClient as createSsrServerClient } from "@/lib/supabase/server";

export function hasServiceRoleKey(): boolean {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return Boolean(
    key &&
      key !== "your-supabase-service-role-secret-key" &&
      key.length > 20
  );
}

export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey || !hasServiceRoleKey()) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is missing or still using the placeholder value."
    );
  }

  return createSupabaseJsClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

/**
 * Uses service_role if configured; otherwise falls back to the authenticated SSR client
 * (which satisfies all Admin RLS policies when signed in as an admin).
 */
export async function getAdminDbClient() {
  if (hasServiceRoleKey()) {
    return createAdminClient();
  }
  return await createSsrServerClient();
}
