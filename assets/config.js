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
    incentive: "Add your email or WhatsApp number to receive the summary of what other practices said.",

    // The exact link the "Share" and "Copy link" buttons hand out on the thank-you screen.
    // Fixed here so it is always the live survey, whichever address the page was opened from.
    shareUrl: "https://compliance-survey-three.vercel.app/compliance-survey.html",
    // Optional: set to e.g. "share" to add ?src=share, so referred responses show under that
    // source on the dashboard. Left empty, the link above is shared exactly as written.
    shareTag: ""
  };
})();
