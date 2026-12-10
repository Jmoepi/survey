/* ===== Settings =====
 * Supabase credentials are NOT stored here. They live in .env (never committed),
 * and `npm run build` copies them into assets/env.js (also never committed).
 * See SETUP.md, step 3.
 */
(function () {
  const env = window.SUPABASE_ENV || {};
  window.SURVEY_CONFIG = {
    supabaseUrl: env.url || "",
    supabaseAnonKey: env.anonKey || "",
    table: "survey_responses",
    // Shown above the contact fields. Only promise what you will actually send.
    incentive: "Add your email or WhatsApp number to receive the summary of what other practices said."
  };
})();
