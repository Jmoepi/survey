(function () {
  "use strict";

  const A = window.SurveyAnalysis;
  const CONFIG = window.SURVEY_CONFIG;
  const T = window.SURVEY_THRESHOLDS;
  const QUESTIONS = window.SURVEY_SECTIONS.flatMap(s => s.qs).filter(q => q.type !== "contact");
  const CHOICE = QUESTIONS.filter(q => q.type === "single" || q.type === "multi");
  const Q = id => QUESTIONS.find(q => q.id === id);
  const label = q => q.short || q.text;
  const TABS = ["overview", "questions", "compare", "leads", "responses"];
  const HOT = "Yes, I'd like to talk this week";

  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtDate = s => new Date(s).toLocaleString("en-ZA", { dateStyle: "medium", timeStyle: "short" });
  const fmtDay = k => new Date(k + "T00:00:00").toLocaleDateString("en-ZA", { day: "numeric", month: "short" });
  const show = v => (Array.isArray(v) ? v.join(", ") : v) || "–";
  const pct = A.pct;
  const answered = (rs, id) => rs.filter(r => A.asList(r[id]).length > 0).length;

  let all = [];     // every response loaded
  let rows = [];    // after filters
  let email = "";

  if (!(CONFIG.supabaseUrl && CONFIG.supabaseAnonKey && window.supabase)) {
    $("config-warning").classList.remove("hidden");
    return;
  }
  const db = window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey);

  /* ===== Access ===== */
  function view(name) {
    ["login", "denied", "dash"].forEach(id => $(id).classList.toggle("hidden", id !== name));
    $("session-actions").classList.toggle("hidden", name !== "dash");
  }

  async function route(session) {
    if (!session) { all = rows = []; view("login"); return; }
    const { data: isAdmin, error } = await db.rpc("is_survey_admin");
    if (error || !isAdmin) {
      if (error) console.error(error);
      $("denied-email").textContent = session.user.email;
      view("denied");
      return;
    }
    email = session.user.email;
    $("who").textContent = email;
    view("dash");
    selectTab(TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "overview", false);
    load();
  }

  /* ===== Data ===== */
  async function fetchAll() {
    const page = 1000, out = [];
    for (let from = 0; ; from += page) {
      const { data, error } = await db.from(CONFIG.table).select("*")
        .order("created_at", { ascending: false }).range(from, from + page - 1);
      if (error) throw error;
      out.push(...data);
      if (data.length < page) return out;
    }
  }

  async function load() {
    $("load-err").classList.add("hidden");
    $("refresh").disabled = true; $("refresh").textContent = "Loading...";
    if (!all.length) $("kpis").innerHTML = Array.from({ length: 5 }, () => `<div class="card kpi skeleton" aria-hidden="true"></div>`).join("");
    try {
      all = await fetchAll();
      populateFilters();
      apply();
      $("who").textContent = `${email} · updated ${new Date().toLocaleTimeString("en-ZA", { timeStyle: "short" })}`;
    } catch (e) {
      console.error(e);
      $("load-err").textContent = "Could not load responses: " + (e.message || e);
      $("load-err").classList.remove("hidden");
    } finally {
      $("refresh").disabled = false; $("refresh").textContent = "Refresh";
    }
  }

  /* ===== Filters ===== */
  function fillSelect(sel, items, anyLabel) {
    const cur = sel.value;
    sel.innerHTML = `<option value="">${esc(anyLabel)}</option>` +
      items.map(o => `<option value="${esc(o.value)}">${esc(o.label)}</option>`).join("");
    if ([...sel.options].some(o => o.value === cur)) sel.value = cur;
  }

  function populateFilters() {
    const sources = [...new Set(all.map(r => r.source).filter(Boolean))].sort().map(s => ({ value: s, label: s }));
    if (all.some(r => !r.source)) sources.push({ value: "(none)", label: "(no tag)" });
    fillSelect($("f-source"), sources, "All sources");
    const opts = id => A.countAnswers(all, Q(id)).map(c => ({ value: c.label, label: c.label }));
    fillSelect($("f-clients"), opts("clients"), "Any size");
    fillSelect($("f-pilot"), opts("pilot"), "Any");
  }

  function apply() {
    rows = A.filterRows(all, {
      from: $("f-from").value, to: $("f-to").value, source: $("f-source").value,
      clients: $("f-clients").value, pilot: $("f-pilot").value
    });
    const filtered = rows.length !== all.length;
    $("showing").textContent = filtered ? `Showing ${rows.length} of ${all.length} responses` : `${all.length} responses`;
    renderOverview(); renderQuestions(); renderCompare(); renderLeads(); renderResponses();
  }

  /* ===== Shared pieces ===== */
  const ICONS = {
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    check: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
    send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>'
  };
  const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

  // Bars for a list of {label, n}. The tallest answer is highlighted as "Top".
  function bars(counts, base) {
    if (!base) return emptyState("No answers yet.");
    const top = Math.max(...counts.map(c => c.n));
    return counts.map((c, i) => `<div class="row${top > 0 && c.n === top ? " top" : ""}"><span>${esc(c.label)}</span><span class="n">${c.n} · ${pct(c.n / base)}</span>
      <div class="track"><span style="width:${(c.n / base * 100).toFixed(1)}%;animation-delay:${i * 50}ms"></span></div></div>`).join("");
  }

  function emptyState(text) { return `<p class="hint empty-note">${esc(text)}</p>`; }

  function kpi(labelText, value, note, ico, tone, i) {
    const long = String(value).length > 9 ? " long" : "";
    return `<div class="card stat kpi tone-${tone}" style="--i:${i}"><div class="kpi-top"><p class="label">${esc(labelText)}</p><span class="kpi-icon">${icon(ico)}</span></div>
      <p class="value${long}">${esc(value)}</p><p class="note">${esc(note)}</p></div>`;
  }

  // Ring showing how many of the 4 go signals are met.
  function gauge(met, of, color) {
    const len = (met / of * 251.3).toFixed(1);
    return `<div class="gauge" style="--g:${color};--len:${len}" role="img" aria-label="${met} of ${of} signals met">
      <svg viewBox="0 0 100 100"><circle class="g-track" cx="50" cy="50" r="40"/><circle class="g-fill" cx="50" cy="50" r="40"/></svg>
      <b>${met}<small>/${of}</small></b></div>`;
  }

  // Donut with a legend. Colours follow the order of the options.
  function donut(counts, base, colors, centerLabel) {
    if (!base) return emptyState("No answers yet.");
    let offset = 0;
    const segs = counts.filter(c => c.n > 0).map(c => {
      const share = c.n / base * 100, i = counts.indexOf(c);
      const seg = `<circle class="d-seg" cx="21" cy="21" r="15.9155" stroke="${colors[i % colors.length]}" stroke-dasharray="${share.toFixed(2)} ${(100 - share).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}"/>`;
      offset += share;
      return seg;
    }).join("");
    const legend = counts.map((c, i) => `<li><i style="--c:${colors[i % colors.length]}"></i><span>${esc(c.label)}</span><b>${c.n} · ${pct(c.n / base)}</b></li>`).join("");
    return `<div class="donut-wrap"><div class="donut" role="img" aria-label="${esc(centerLabel)}: ${base} answers">
      <svg viewBox="0 0 42 42"><circle class="d-track" cx="21" cy="21" r="15.9155"/>${segs}</svg><b><span>${base}<small>${esc(centerLabel)}</small></span></b></div>
      <ul class="legend">${legend}</ul></div>`;
  }

  const PILOT_COLORS = ["#16a34a", "#14b8a6", "#f59e0b", "#94a3b8"];
  const pilotTone = p => (p === HOT ? "pass" : (p === "Yes, but later" ? "ok" : (/^Maybe/.test(p || "") ? "warn" : "muted")));
  const initials = n => (String(n || "?").trim().split(/\s+/).slice(0, 2).map(w => w[0]).join("") || "?").toUpperCase();
  const hue = str => { let h = 0; for (const c of String(str || "")) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };

  function download(filename, text) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
    a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const today = () => new Date().toISOString().slice(0, 10);

  /* ===== Overview ===== */
  function renderOverview() {
    const e = A.evaluate(rows, T);
    const week = rows.filter(r => Date.now() - new Date(r.created_at) < 7 * 864e5).length;
    const leads = A.leads(rows);
    const hot = leads.filter(r => r.pilot === HOT).length;
    const none = e.total === 0;

    $("kpis").innerHTML = [
      kpi("Responses", String(e.total), `${week} in the last 7 days`, "users", "teal", 0),
      kpi("Missed or near miss", none ? "–" : pct(e.pain.share), `${e.pain.n} in the last 3 months`, "alert", "red", 1),
      kpi("Yes to a pilot", String(e.pilot.n), `${e.pilot.maybes} more said maybe`, "check", "green", 2),
      kpi("Leads", String(leads.length), `${hot} want to talk this week`, "send", "blue", 3),
      kpi("Median fair price", A.medianBand(rows, Q("price")) || "–", "per month, whole practice", "tag", "amber", 4)
    ].join("");

    if (none) {
      $("verdict").innerHTML = emptyState("No responses match these filters.");
    } else {
      const cls = e.met === e.of ? "pass" : (e.met >= 2 ? "warnish" : "fail");
      const color = { pass: "#16a34a", warnish: "#f59e0b", fail: "#dc2626" }[cls];
      $("verdict").innerHTML = `<div class="verdict-wrap">${gauge(e.met, e.of, color)}<div><p class="verdict ${cls}">${e.met} of ${e.of} go signals met</p>` +
        `<p class="hint">${e.met === e.of ? "Every signal says go." : "Each signal below needs to be met to proceed."}</p>` +
        (e.smallSample ? `<p class="hint">Early signal: only ${e.total} response${e.total === 1 ? "" : "s"}. Treat this as a direction, not a decision.</p>` : "") + `</div></div>`;
    }
    const check = (pass, title, value, rule) => `<li>
      <span class="chip ${none ? "" : (pass ? "pass" : "fail")}">${none ? "No data" : (pass ? "Met" : "Not yet")}</span>
      <div><strong>${esc(title)}</strong>: ${esc(value)}<br><span class="hint">${esc(rule)}</span></div></li>`;
    $("checks").innerHTML = [
      check(e.pain.pass, "Pain", none ? "–" : `${pct(e.pain.share)} missed or nearly missed a deadline`, `Go if ${pct(T.painShare)} or more.`),
      check(e.hours.pass, "Time cost", e.hours.modes.join(" / ") || "–", "Go if the most common answer is 16 or more hours a month."),
      check(e.price.pass, "Price", e.price.modes.join(" / ") || "–", "Go if the most common answer is R700 or more a month."),
      check(e.pilot.pass, "Demand", `${e.pilot.n} said yes to a pilot`, `Go if ${T.pilotMin} or more.`)
    ].join("");

    const lines = A.summarize(rows, QUESTIONS, T);
    $("summary").innerHTML = lines.length
      ? lines.map(l => { const i = l.indexOf(":"); return `<li><strong>${esc(l.slice(0, i))}</strong>${esc(l.slice(i))}</li>`; }).join("")
      : `<li class="hint">No responses match these filters.</li>`;

    const days = A.byDay(rows, { days: 60 });
    if (!days.length) {
      $("timeline").innerHTML = emptyState("No responses yet.");
    } else {
      const max = Math.max(1, ...days.map(d => d.n));
      $("timeline").innerHTML =
        `<div class="timeline" role="img" aria-label="${e.total} responses from ${fmtDay(days[0].day)} to ${fmtDay(days[days.length - 1].day)}, at most ${max} in a day">` +
        days.map((d, i) => `<span class="${d.n ? (d.n === max && max > 1 ? "peak" : "") : "zero"}" style="height:${d.n ? (d.n / max * 100).toFixed(1) : 0}%;animation-delay:${Math.min(i * 8, 400)}ms" title="${esc(fmtDay(d.day))}: ${d.n}"></span>`).join("") +
        `</div><div class="axis"><span>${esc(fmtDay(days[0].day))}</span><span>busiest day: ${max}</span><span>${esc(fmtDay(days[days.length - 1].day))}</span></div>`;
    }

    $("pilot-chart").innerHTML = donut(A.countAnswers(rows, Q("pilot")), answered(rows, "pilot"), PILOT_COLORS, "answers");
    const stress = A.countAnswers(rows, Q("stress")).sort((a, b) => b.n - a.n);
    $("stress-chart").innerHTML = bars(stress, answered(rows, "stress")) +
      (answered(rows, "stress") ? `<p class="hint">Respondents could pick up to 2.</p>` : "");

    const quotes = rows.filter(r => r.prevent).slice(0, 4);
    $("latest-quotes").innerHTML = quotes.length
      ? quotes.map(r => `<li><blockquote>${esc(r.prevent)}</blockquote><span class="hint">${esc(r.contact_firm || "Anonymous")} · ${esc(r.clients)} clients · ${esc(fmtDate(r.created_at))}</span></li>`).join("")
      : `<li>${emptyState("No written answers yet.")}</li>`;
  }

  /* ===== Questions ===== */
  function renderQuestions() {
    $("charts").innerHTML = CHOICE.map(q => {
      const base = answered(rows, q.id);
      const median = q.ordinal ? A.medianBand(rows, q) : null;
      const notes = [`${base} answered.`];
      if (q.type === "multi") notes.push("Respondents could pick more than one.");
      if (median) notes.push(`Median: ${median}.`);
      return `<div class="card chart"><h3>${esc(label(q))}</h3><p class="hint">${esc(q.text)}</p>${bars(A.countAnswers(rows, q), base)}<p class="hint">${esc(notes.join(" "))}</p></div>`;
    }).join("");

    const quotes = rows.filter(r => r.prevent);
    $("quotes").innerHTML = quotes.length
      ? quotes.map(r => `<tr><td>${esc(fmtDate(r.created_at))}</td><td>${esc(r.contact_firm || "–")}</td><td>${esc(r.clients)}</td><td class="quote">${esc(r.prevent)}</td></tr>`).join("")
      : `<tr><td class="empty" colspan="4">No written answers yet.</td></tr>`;
  }

  /* ===== Compare ===== */
  function initCompare() {
    const opts = CHOICE.map(q => `<option value="${esc(q.id)}">${esc(label(q))}</option>`).join("");
    $("x-rows").innerHTML = opts; $("x-cols").innerHTML = opts;
    $("x-rows").value = "clients"; $("x-cols").value = "price";
    ["x-rows", "x-cols", "x-mode"].forEach(id => $(id).addEventListener("change", renderCompare));
  }

  function renderCompare() {
    const qa = Q($("x-rows").value), qb = Q($("x-cols").value), mode = $("x-mode").value;
    if (qa === qb) { $("xtab").innerHTML = ""; $("x-note").textContent = "Pick two different questions."; return; }
    const x = A.crossTab(rows, qa, qb);
    const keepRows = x.rowLabels.map((_, i) => i).filter(i => x.rowBase[i] > 0);
    const keepCols = x.colLabels.map((_, j) => j).filter(j => keepRows.some(i => x.cells[i][j] > 0));
    if (!keepRows.length) { $("xtab").innerHTML = ""; $("x-note").textContent = "No respondents answered both questions."; return; }

    const maxCell = Math.max(1, ...keepRows.flatMap(i => keepCols.map(j => x.cells[i][j])));
    const cell = (i, j) => {
      const n = x.cells[i][j], frac = n / x.rowBase[i];
      const strength = mode === "pct" ? frac : n / maxCell;
      const text = mode === "pct" ? (n ? pct(frac) : "–") : String(n);
      return `<td class="num" style="background:color-mix(in srgb,var(--accent) ${(strength * 55).toFixed(0)}%,transparent)" title="${n} of ${x.rowBase[i]}">${text}</td>`;
    };
    $("xtab").innerHTML =
      `<thead><tr><th>${esc(label(qa))} ↓ / ${esc(label(qb))} →</th>${keepCols.map(j => `<th>${esc(x.colLabels[j])}</th>`).join("")}<th class="num">Respondents</th></tr></thead>` +
      `<tbody>${keepRows.map(i => `<tr><th>${esc(x.rowLabels[i])}</th>${keepCols.map(j => cell(i, j)).join("")}<td class="num">${x.rowBase[i]}</td></tr>`).join("")}</tbody>`;

    const notes = [mode === "pct" ? "Each cell is the share of that row's respondents who gave the column answer." : "Each cell is a count of respondents."];
    if (qb.type === "multi") notes.push(`${label(qb)} allows several answers, so a row can add up to more than 100%.`);
    if (qa.type === "multi") notes.push(`${label(qa)} allows several answers, so one respondent can appear in several rows.`);
    $("x-note").textContent = notes.join(" ");
  }

  /* ===== Leads ===== */
  function contactCell(how) {
    const link = A.contactLink(how);
    if (!link) return esc(how);
    const ext = link.kind === "whatsapp" ? ` target="_blank" rel="noopener noreferrer"` : "";
    return `<a class="contact-link" href="${esc(link.href)}"${ext}>${esc(how)}</a> <span class="hint">${link.kind === "whatsapp" ? "WhatsApp" : "Email"}</span>`;
  }

  function renderLeads() {
    const leads = A.leads(rows);
    const hot = leads.filter(r => r.pilot === HOT).length;
    $("leads-note").textContent = `${leads.length} left contact details. ${hot} want to talk this week. Most interested first.`;
    $("leads").innerHTML = leads.length
      ? leads.map(r => `<tr><td>${esc(fmtDate(r.created_at))}</td><td><span class="person"><i class="avatar" style="--h:${hue(r.contact_name || r.contact_firm)}">${esc(initials(r.contact_name || r.contact_firm))}</i>${esc(r.contact_name || "–")}</span></td><td>${esc(r.contact_firm || "–")}</td>
          <td>${contactCell(r.contact_how)}</td><td><span class="chip ${pilotTone(r.pilot)}">${esc(r.pilot)}</span></td>
          <td>${esc(r.price)}</td><td>${esc(r.clients)}</td><td>${esc(r.source || "")}</td></tr>`).join("")
      : `<tr><td class="empty" colspan="8">No contact details yet.</td></tr>`;
  }

  /* ===== Responses ===== */
  function renderResponses() {
    const list = A.searchRows(rows, $("search").value);
    $("all").innerHTML = list.length
      ? list.map(r => `<tr><td>${esc(fmtDate(r.created_at))}</td><td>${esc(r.contact_firm || "–")}</td><td>${esc(r.clients)}</td>
          <td>${esc(r.missed)}</td><td>${esc(r.chasing_hours)}</td><td>${esc(r.price)}</td><td><span class="chip ${pilotTone(r.pilot)}">${esc(r.pilot)}</span></td>
          <td class="actions"><button type="button" class="ghost small" data-view="${esc(r.id)}">View</button>
          <button type="button" class="danger small" data-delete="${esc(r.id)}">Delete</button></td></tr>`).join("")
      : `<tr><td class="empty" colspan="8">${rows.length ? "No responses match your search." : "No responses yet."}</td></tr>`;
  }

  function openDetail(id) {
    const r = all.find(x => x.id === id);
    if (!r) return;
    $("detail-title").textContent = `Response from ${r.contact_name || r.contact_firm || "anonymous"}`;
    const items = [["Submitted", fmtDate(r.created_at)], ["Source", r.source || "(no tag)"]]
      .concat(QUESTIONS.map(q => [q.text, show(r[q.id])]))
      .concat([["Name", r.contact_name || "–"], ["Firm", r.contact_firm || "–"], ["Email or WhatsApp", r.contact_how || "–"]]);
    $("detail-body").innerHTML = items.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("");
    $("detail").showModal();
  }

  async function remove(id, btn) {
    const r = all.find(x => x.id === id);
    const who = r && (r.contact_name || r.contact_firm) ? ` from ${r.contact_name || r.contact_firm}` : "";
    if (!confirm(`Delete this response${who}? This cannot be undone.`)) return;
    btn.disabled = true;
    const { data, error } = await db.from(CONFIG.table).delete().eq("id", id).select("id");
    if (error || !data || !data.length) {
      alert("The response was not deleted. " + (error ? error.message : "It may already be gone. Refresh and try again."));
      btn.disabled = false;
      return;
    }
    all = all.filter(x => x.id !== id);
    populateFilters();
    apply();
  }

  /* ===== Tabs ===== */
  function selectTab(name, focus) {
    TABS.forEach(t => {
      const on = t === name;
      const tab = document.querySelector(`[data-tab="${t}"]`);
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
      document.querySelector(`[data-panel="${t}"]`).hidden = !on;
      if (on && focus) tab.focus();
    });
    history.replaceState(null, "", "#" + name);
  }

  document.querySelector(".tabs").addEventListener("click", e => {
    const b = e.target.closest("[data-tab]");
    if (b) selectTab(b.dataset.tab, false);
  });
  document.querySelector(".tabs").addEventListener("keydown", e => {
    const i = TABS.indexOf(document.activeElement.dataset.tab);
    if (i === -1) return;
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: TABS.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    selectTab(TABS[(next + TABS.length) % TABS.length], true);
  });

  /* ===== Wiring ===== */
  initCompare();
  $("filters").addEventListener("change", apply);
  $("filters").addEventListener("reset", () => setTimeout(apply, 0));
  $("filters").addEventListener("submit", e => e.preventDefault());
  $("search").addEventListener("input", renderResponses);
  $("refresh").addEventListener("click", load);
  $("csv").addEventListener("click", () => download(`survey-responses-${today()}.csv`, A.toCSV(A.searchRows(rows, $("search").value))));
  $("leads-csv").addEventListener("click", () => download(`survey-leads-${today()}.csv`,
    A.toCSV(A.leads(rows), ["created_at", "contact_name", "contact_firm", "contact_how", "pilot", "price", "clients", "source"])));
  $("all").addEventListener("click", e => {
    const v = e.target.closest("[data-view]"), d = e.target.closest("[data-delete]");
    if (v) openDetail(v.dataset.view);
    if (d) remove(d.dataset.delete, d);
  });

  $("login").addEventListener("submit", async e => {
    e.preventDefault();
    const err = $("login-err"), btn = $("login-btn");
    err.classList.add("hidden");
    btn.disabled = true; btn.textContent = "Signing in...";
    const { error } = await db.auth.signInWithPassword({ email: $("email").value.trim(), password: $("password").value });
    btn.disabled = false; btn.textContent = "Sign in";
    if (error) { err.textContent = error.message; err.classList.remove("hidden"); }
    else $("password").value = "";
  });
  document.querySelectorAll("[data-signout]").forEach(b => b.addEventListener("click", () => db.auth.signOut()));

  // Fires once on load with the stored session, then on sign-in / sign-out.
  // Async work is deferred so it does not run inside the auth callback (supabase-js recommendation).
  let lastUser;
  db.auth.onAuthStateChange((event, session) => {
    const user = session ? session.user.id : null;
    if (event === "TOKEN_REFRESHED" || (event !== "INITIAL_SESSION" && user === lastUser)) return;
    lastUser = user;
    setTimeout(() => route(session), 0);
  });
})();
