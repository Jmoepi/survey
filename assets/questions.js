/* ===== Survey questions =====
 * Shared by the survey (compliance-survey.html) and the admin dashboard (admin.html).
 * Each question id is also the column name in public.survey_responses.
 * short: label used on the admin dashboard. ordinal: options run low to high, so a median makes sense
 * (exclude lists options that sit outside that scale).
 * You can reword questions and options freely. Adding or removing a question
 * also needs a matching column change in supabase/schema.sql.
 */
window.SURVEY_SECTIONS = [
  { title: "About your practice", qs: [
    { id: "clients", short: "Practice size", ordinal: true, type: "single", required: true, text: "Roughly how many small business clients do you manage?",
      options: ["1 to 10", "11 to 30", "31 to 75", "76 to 150", "More than 150"] },
    { id: "services", short: "Services offered", type: "multi", text: "Which of these do you handle for clients?", hint: "Tick all that apply.",
      options: ["Bookkeeping", "Payroll", "VAT returns", "EMP201 and EMP501", "Provisional tax", "Income tax returns", "CIPC annual returns", "UIF declarations", "COIDA Return of Earnings", "POPIA compliance", "Company secretarial", "Other"] }
  ]},
  { title: "Deadlines and chasing clients", qs: [
    { id: "missed", short: "Missed deadline (3 months)", type: "single", required: true, text: "In the last 3 months, did you or a client miss or file late on a compliance deadline?",
      options: ["Yes, more than once", "Yes, once", "No, but there were near misses", "No"] },
    { id: "stress", short: "Biggest stress", type: "multi", max: 2, text: "Which tasks cause the most stress or admin?", hint: "Pick up to 2.",
      options: ["VAT", "EMP201 and payroll submissions", "Provisional tax", "CIPC annual returns", "UIF", "COIDA", "Getting documents from clients", "Reminding clients of deadlines", "Other"] },
    { id: "chasing_hours", short: "Hours chasing a month", ordinal: true, type: "single", required: true, text: "About how many hours a month does your practice spend chasing clients for documents and reminding them of deadlines?",
      options: ["Less than 5", "5 to 15", "16 to 40", "More than 40"] },
    { id: "tracking", short: "How they track", type: "multi", text: "How do you track deadlines and client documents today?", hint: "Tick all that apply.",
      options: ["Spreadsheet", "Practice management software", "WhatsApp or email reminders", "Diary or calendar", "I keep it in my head", "Other"] }
  ]},
  { title: "Tools and budget", qs: [
    { id: "tools", short: "Paid tools", type: "multi", text: "Which tools do you pay for today?", hint: "Tick all that apply.",
      options: ["Xero", "Sage", "QuickBooks", "SimplePay", "PaySpace", "A practice management tool", "None", "Other"] },
    { id: "prevent", short: "What would have prevented it", type: "text", text: "Think of the last deadline that went wrong or nearly did. What would have prevented it?" },
    { id: "price", short: "Fair monthly price", ordinal: true, exclude: ["I would not pay for it"], type: "single", required: true, text: "If a tool cut your chasing and deadline admin by half, what would be a fair monthly price for your whole practice?",
      options: ["Less than R300", "R300 to R700", "R700 to R1,500", "R1,500 to R3,000", "More than R3,000", "I would not pay for it"] }
  ]},
  { title: "Next step", qs: [
    { id: "pilot", short: "Pilot interest", type: "single", required: true, text: "Would you try a simple pilot (a deadline and document tracker for your clients) for one month?",
      options: ["Yes, I'd like to talk this week", "Yes, but later", "Maybe, tell me more", "No"] },
    { id: "contact", type: "contact", text: "Your details" }
  ]}
];

/* Go / no-go thresholds from README section 8, used by admin.html. */
window.SURVEY_THRESHOLDS = {
  painShare: 0.40,                                   // share reporting a missed or near-missed deadline
  painAnswers: ["Yes, more than once", "Yes, once", "No, but there were near misses"],
  hoursAnswers: ["16 to 40", "More than 40"],        // most common answer must be one of these
  priceAnswers: ["R700 to R1,500", "R1,500 to R3,000", "More than R3,000"],
  pilotAnswers: ["Yes, I'd like to talk this week", "Yes, but later"],
  pilotMin: 4,
  minSample: 10                                      // below this, the dashboard warns that results are early
};
