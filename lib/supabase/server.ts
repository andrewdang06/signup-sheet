import { auth } from "@clerk/nextjs/server";
import { createClient } from "@supabase/supabase-js";

import { env } from "@/lib/env";

export async function createUserSupabaseClient() {
  const authState = await auth();
  const token = await authState.getToken({ template: env.clerkSupabaseTemplate });

  if (!authState.userId || !token) {
    throw new Error("Authenticated Supabase access requires an active Clerk session and Supabase JWT template.");
  }

  return createClient(env.supabaseUrl, env.supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  }) as any;
}
