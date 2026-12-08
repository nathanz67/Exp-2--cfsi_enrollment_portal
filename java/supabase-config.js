
// ==========================================
// CFSI - SUPABASE CONFIGURATION
// ==========================================

(function () {
  // Supabase project credentials
  const SUPABASE_URL = "https://tuqmzldnvkfdlfrcijqi.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_I6m0h8TSmZps-oeq9WQaVw_79i5-DhH";

  // Check if Supabase JS library loaded successfully
  if (!window.supabase || typeof window.supabase.createClient !== "function") {
    console.error("[CFSI] Supabase library failed to load.");
    return;
  }

  // Prevent duplicate client initialization
  if (window.cfsiSupabase) {
    console.info("[CFSI] Supabase client already initialized.");
    return;
  }

  // Initialize Supabase client
  window.cfsiSupabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "implicit"
      }
    }
  );

  console.info("[CFSI] Supabase connected successfully.");
})();
