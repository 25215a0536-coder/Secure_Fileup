import { createClient } from "@supabase/supabase-js";

let clientPromise;

async function fetchRuntimeConfig() {
  const response = await fetch("/api/config", { cache: "no-store" });

  if (!response.ok) {
    throw new Error("Failed to load runtime configuration from server.");
  }

  const config = await response.json();

  if (!config.SUPABASE_URL || !config.SUPABASE_ANON_KEY) {
    throw new Error("Missing Supabase runtime configuration.");
  }

  return config;
}

export async function getSupabaseClient() {
  if (!clientPromise) {
    clientPromise = fetchRuntimeConfig().then((config) =>
      createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY, {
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
