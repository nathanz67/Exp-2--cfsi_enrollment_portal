// java/supabase-config.js
(function () {
  const SUPABASE_URL = "https://tuqmzldnvkfdlfrcijqi.supabase.co/rest/v1/";
  const SUPABASE_ANON_KEY = "sb_publishable_I6m0h8TSmZps-oeq9WQaVw_79i5-DhH";

  if (!window.supabase || !window.supabase.createClient) {
    console.error("[supabase-config.js] Supabase JS CDN did not load.");
    return;
  }

  window.cfsiSupabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  });
})();
