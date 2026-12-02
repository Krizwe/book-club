import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const authClient = url && key ? createClient(url, key, { auth: { flowType: "pkce", detectSessionInUrl: false } }) : null;

export async function authHeaders(): Promise<Record<string, string>> {
  const session = await authClient?.auth.getSession();
  const token = session?.data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}
