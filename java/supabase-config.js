// java/supabase-config.js
(function () {
  const SUPABASE_URL = "https://supabase.co";
  const SUPABASE_ANON_KEY = "PASTE_YOUR_ACTUAL_ANON_KEY_HERE";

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
