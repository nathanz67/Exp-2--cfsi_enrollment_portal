
// java/supabase-config.js

(function () {
  const SUPABASE_URL = "https://tuqmzldnvkfdlfrcijqi.supabase.co";

  const SUPABASE_ANON_KEY =
    "sb_publishable_I6m0h8TSmZps-oeq9WQaVw_79i5-DhH";

  // Prevent duplicate initialization
  if (window.cfsiSupabase) {
    console.log("[CFSI] Supabase is already initialized.");
    return;
  }

  // Check if Supabase CDN loaded
  if (!window.supabase || !window.supabase.createClient) {
    console.error("[CFSI] Supabase CDN failed to load.");
    return;
  }

  // Initialize Supabase
  window.cfsiSupabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    }
  );

  console.log("[CFSI] Supabase initialized successfully.");
})();
