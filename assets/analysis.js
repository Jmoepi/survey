/* ===== Survey analysis =====
 * Pure functions over response rows (no page code), used by admin.html.
 * Loaded in the browser as window.SurveyAnalysis, or with require() for tests.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.SurveyAnalysis = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  const asList = v => (Array.isArray(v) ? v : (v ? [v] : []));
  const answeredRows = (rows, id) => rows.filter(r => asList(r[id]).length > 0);
  const share = (n, d) => (d ? n / d : 0);
  const pct = x => Math.round(x * 100) + "%";
  const joinAnd = list => (list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " and " + list[list.length - 1]);

  // Local calendar day as YYYY-MM-DD.
  function dayKey(d) {
    const x = d instanceof Date ? d : new Date(d);
    return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
  }

  /* Count answers for a question, in option order. Values not in the option list
     (from older wording) are still counted and appended. */
  function countAnswers(rows, q) {
    const counts = new Map((q.options || []).map(o => [o, 0]));
    rows.forEach(r => asList(r[q.id]).forEach(a => counts.set(a, (counts.get(a) || 0) + 1)));
    return [...counts.entries()].map(([label, n]) => ({ label, n }));
  }

  // Every answer tied for the highest count (empty if nobody answered).
  function modes(counts) {
    const top = Math.max(0, ...counts.map(c => c.n));
    return top === 0 ? [] : counts.filter(c => c.n === top).map(c => c.label);
  }

  // Middle answer on an ordered scale (lower median). Options in q.exclude are ignored.
  function medianBand(rows, q) {
    const scale = q.options.filter(o => !(q.exclude || []).includes(o));
    const idx = rows.map(r => scale.indexOf(r[q.id])).filter(i => i >= 0).sort((a, b) => a - b);
    return idx.length ? scale[idx[Math.floor((idx.length - 1) / 2)]] : null;
  }

  /* Go / no-go signals from README section 8. */
  function evaluate(rows, T) {
    const total = rows.length;
    const allIn = (list, allowed) => list.length > 0 && list.every(x => allowed.includes(x));
    const pain = rows.filter(r => T.painAnswers.includes(r.missed)).length;
    const hoursModes = modes(countAnswers(rows, { id: "chasing_hours" }));
    const priceModes = modes(countAnswers(rows, { id: "price" }));
    const pilots = rows.filter(r => T.pilotAnswers.includes(r.pilot)).length;
    const maybes = rows.filter(r => /^Maybe/.test(r.pilot || "")).length;
    const signals = {
      pain: { n: pain, share: share(pain, total), pass: total > 0 && share(pain, total) >= T.painShare },
      hours: { modes: hoursModes, pass: allIn(hoursModes, T.hoursAnswers) },
      price: { modes: priceModes, pass: allIn(priceModes, T.priceAnswers) },
      pilot: { n: pilots, maybes, pass: pilots >= T.pilotMin }
    };
    const met = Object.values(signals).filter(s => s.pass).length;
    return { total, ...signals, met, of: 4, smallSample: total < (T.minSample || 10) };
  }

  /* Two-question comparison. For multi-choice questions a respondent counts once per option ticked.
     rowBase[i] = respondents with row answer i who also answered the column question. */
  function crossTab(rows, qa, qb) {
    const A = countAnswers(rows, qa).map(c => c.label);
    const B = countAnswers(rows, qb).map(c => c.label);
    const cells = A.map(() => B.map(() => 0));
    const rowBase = A.map(() => 0);
    rows.forEach(r => {
      const bs = asList(r[qb.id]);
      if (!bs.length) return;
      asList(r[qa.id]).forEach(a => {
        const i = A.indexOf(a);
        rowBase[i]++;
        bs.forEach(b => { cells[i][B.indexOf(b)]++; });
      });
    });
    return { rowLabels: A, colLabels: B, cells, rowBase };
  }

  /* Responses per local day, from the first response (or `days` back, whichever is later) to `today`. */
  function byDay(rows, { days = 60, today = new Date() } = {}) {
    if (!rows.length) return [];
    const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const first = new Date(Math.min(...rows.map(r => +new Date(r.created_at))));
    let start = new Date(first.getFullYear(), first.getMonth(), first.getDate());
    const floor = new Date(end); floor.setDate(floor.getDate() - (days - 1));
    if (start < floor) start = floor;
    const counts = new Map();
    rows.forEach(r => { const k = dayKey(r.created_at); counts.set(k, (counts.get(k) || 0) + 1); });
    const out = [];
    for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const k = dayKey(d);
      out.push({ day: k, n: counts.get(k) || 0 });
    }
    return out;
  }

  /* Global dashboard filters. Empty values mean "any". source "(none)" matches untagged links. */
  function filterRows(rows, f = {}) {
    return rows.filter(r => {
      const day = dayKey(r.created_at);
      if (f.from && day < f.from) return false;
      if (f.to && day > f.to) return false;
      if (f.source && (f.source === "(none)" ? !!r.source : r.source !== f.source)) return false;
      if (f.clients && r.clients !== f.clients) return false;
      if (f.pilot && r.pilot !== f.pilot) return false;
      return true;
    });
  }

  function searchRows(rows, term) {
    const t = (term || "").trim().toLowerCase();
    if (!t) return rows;
    return rows.filter(r => Object.entries(r).some(([k, v]) => k !== "id" && asList(v).join(" ").toLowerCase().includes(t)));
  }

  // Rank pilot interest so the hottest leads come first.
  const PILOT_ORDER = ["Yes, I'd like to talk this week", "Yes, but later", "Maybe, tell me more", "No"];
  function pilotRank(p) {
    const i = PILOT_ORDER.indexOf(p);
    return i === -1 ? PILOT_ORDER.length : i;
  }

  function leads(rows) {
    return rows.filter(r => r.contact_how)
      .sort((a, b) => pilotRank(a.pilot) - pilotRank(b.pilot) || (b.created_at > a.created_at ? 1 : -1));
  }

  /* Link for an email or South African phone number: mailto or WhatsApp click-to-chat. */
  function contactLink(how) {
    const s = String(how || "").trim();
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return { kind: "email", href: "mailto:" + encodeURIComponent(s) };
    let d = s.replace(/\D/g, "");
    if (!s.startsWith("+") && d.length === 10 && d.startsWith("0")) d = "27" + d.slice(1);
    return d.length >= 9 ? { kind: "whatsapp", href: "https://wa.me/" + d } : null;
  }

  /* Plain-language summary lines for the overview. */
  function summarize(rows, questions, T) {
    const Q = id => questions.find(q => q.id === id);
    const out = [];
    const total = rows.length;
    if (!total) return out;

    const top = (id, k = 1) => {
      const q = Q(id), base = answeredRows(rows, id).length;
      const ranked = countAnswers(rows, q).filter(c => c.n > 0).sort((x, y) => y.n - x.n).slice(0, k);
      return { base, first: ranked[0], items: ranked.map(c => `${c.label} (${pct(share(c.n, base))})`), p: c => pct(share(c.n, base)) };
    };

    const size = top("clients");
    if (size.base) out.push(`Practice size: most manage ${size.first.label} clients (${size.p(size.first)}). The median is ${medianBand(rows, Q("clients"))}.`);

    const e = evaluate(rows, T);
    out.push(`Pain: ${pct(e.pain.share)} missed a deadline or had a near miss in the last 3 months (${e.pain.n} of ${total}).`);

    const hours = top("chasing_hours");
    if (hours.base) out.push(`Time chasing clients: most spend ${hours.first.label} hours a month (${hours.p(hours.first)}). The median is ${medianBand(rows, Q("chasing_hours"))}.`);

    const stress = top("stress", 3);
    if (stress.base) out.push(`Biggest stress: ${joinAnd(stress.items)}.`);

    const track = top("tracking", 2);
    if (track.base) out.push(`Tracking today: ${joinAnd(track.items)}.`);

    const priceMedian = medianBand(rows, Q("price"));
    const wontPay = rows.filter(r => r.price === "I would not pay for it").length;
    if (priceMedian) out.push(`Price: the median fair price is ${priceMedian} a month. ${pct(share(wontPay, total))} would not pay for it.`);
    else if (wontPay) out.push(`Price: ${pct(share(wontPay, total))} would not pay for it.`);

    const contacts = rows.filter(r => r.contact_how).length;
    out.push(`Pilot: ${e.pilot.n} said yes and ${e.pilot.maybes} said maybe. ${contacts} left contact details.`);
    return out;
  }

  /* CSV export. */
  const CSV_COLUMNS = ["id", "created_at", "source", "clients", "services", "missed", "stress", "chasing_hours", "tracking",
    "tools", "prevent", "price", "pilot", "contact_name", "contact_firm", "contact_how"];

  function csvCell(v) {
    let s = Array.isArray(v) ? v.join("; ") : (v == null ? "" : String(v));
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;           // stop spreadsheet formula injection
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  function toCSV(rows, columns = CSV_COLUMNS) {
    const lines = [columns.join(",")];
    rows.forEach(r => lines.push(columns.map(c => csvCell(r[c])).join(",")));
    return "\uFEFF" + lines.join("\r\n");                // BOM so Excel reads UTF-8 correctly
  }

  return {
    asList, pct, dayKey, countAnswers, modes, medianBand, evaluate, crossTab, byDay,
    filterRows, searchRows, pilotRank, leads, contactLink, summarize, csvCell, toCSV, CSV_COLUMNS
  };
});
