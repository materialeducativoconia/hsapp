import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_KEY!,
  { auth: { flowType: "pkce", storageKey: "homeseed-auth" } },
);

/** Sin registro: la primera vez se abre una sesión anónima. */
export async function ensureSession() {
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session;
  const res = await supabase.auth.signInAnonymously();
  if (res.error) throw res.error;
  return res.data.session!;
}

const TRANSFER = "homeseed-transfer";

/** Entra con Google. Si ya había un plan sin cuenta, se lleva consigo. */
export async function signInWithGoogle() {
  const { data } = await supabase.auth.getSession();
  if (data.session?.user.is_anonymous) {
    const { data: code, error } = await supabase.rpc("homeseed_start_transfer");
    if (error) throw error;
    localStorage.setItem(TRANSFER, code as string);
  }
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${location.origin}/auth/callback` },
  });
  if (error) throw error;
}

export async function finishTransfer() {
  const code = localStorage.getItem(TRANSFER);
  if (!code) return true;
  const { data, error } = await supabase.rpc("homeseed_claim", { code });
  if (error) throw error;
  localStorage.removeItem(TRANSFER);
  return data as boolean;
}
