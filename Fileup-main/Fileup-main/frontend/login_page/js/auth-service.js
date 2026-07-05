import { getSupabaseClient } from "./supabase-client.js";

export async function signUpWithEmail({ firstName, lastName, email, password }) {
  const client = await getSupabaseClient();

  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: {
      data: {
        first_name: firstName,
        last_name: lastName
      }
    }
  });

  return { data, error };
}

export async function signInWithEmail({ email, password }) {
  const client = await getSupabaseClient();
  return client.auth.signInWithPassword({ email, password });
}

export async function signInWithGoogle(redirectTo) {
  const client = await getSupabaseClient();

  return client.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo
    }
  });
}

export async function logout() {
  const client = await getSupabaseClient();
  return client.auth.signOut();
}

export async function getCurrentUser() {
  const client = await getSupabaseClient();
  const { data, error } = await client.auth.getUser();

  if (error) {
    return null;
  }

  return data.user ?? null;
}
