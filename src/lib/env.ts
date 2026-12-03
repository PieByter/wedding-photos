export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
  );
}

export function storageMode(): "supabase" | "local" {
  return isSupabaseConfigured() ? "supabase" : "local";
}
