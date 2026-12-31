import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { readShared } from "@/lib/share";

export const getShared = cache(async (code: string) => {
  if (!/^[0-9a-f]{20}$/.test(code)) return null;
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_KEY!, { auth: { persistSession: false } });
  const { data, error } = await db.rpc("homeseed_shared_plan", { share_code: code });
  if (error) { console.error("shared plan", error.code); throw new Error("shared plan"); }
  return readShared(data);
});
