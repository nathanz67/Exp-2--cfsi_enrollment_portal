// java/supabase-config.js
(function () {
  const SUPABASE_URL = "https://supabase.co";
  const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";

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
