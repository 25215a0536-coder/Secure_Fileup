import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

let clientPromise;

async function fetchRuntimeConfig() {
  const response = await fetch("/api/config", { cache: "no-store" });

  if (!response.ok) {
    throw new Error("Unable to load authentication configuration.");
  }

  const config = await response.json();
  const supabaseUrl = config.SUPABASE_URL;
  const supabaseAnonKey = config.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Supabase configuration is missing.");
  }

  return { supabaseUrl, supabaseAnonKey };
}

export async function getSupabaseClient() {
  if (!clientPromise) {
    clientPromise = fetchRuntimeConfig().then(({ supabaseUrl, supabaseAnonKey }) =>
      createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      })
    );
  }

  return clientPromise;
}
