(function () {
  "use strict";

  const CONFIG = window.SURVEY_CONFIG;
  const SECTIONS = window.SURVEY_SECTIONS;
  const DRAFT_KEY = "koeneng_survey_draft";
  const configured = !!(CONFIG.supabaseUrl && CONFIG.supabaseAnonKey && window.supabase);
  const db = configured
    ? window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey, { auth: { persistSession: false } })
    : null;

  /* ===== State and helpers ===== */
  let answers = {};
  let idx = 0;
  let responseId = null;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function uuid() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
    const h = [...b].map(x => x.toString(16).padStart(2, "0")).join("");
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }

  // Optional tag in the link, e.g. compliance-survey.html?src=whatsapp
  const source = (new URLSearchParams(location.search).get("src") || "").replace(/[^\w.-]/g, "").slice(0, 60) || null;

  /* ===== Draft: keeps answers if the page is closed or refreshed ===== */
  function saveDraft() {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ answers, idx, responseId })); } catch (e) { /* storage blocked */ }
  }
  function loadDraft() {
    try { return JSON.parse(localStorage.getItem(DRAFT_KEY) || "null"); } catch (e) { return null; }
  }
  function clearDraft() {
    try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* storage blocked */ }
  }

  /* ===== Rendering ===== */
  function renderQuestion(q) {
    const box = document.createElement("fieldset");
    box.dataset.q = q.id;
    const req = q.required ? "" : " (optional)";
    if (q.type === "contact") {
      box.innerHTML = `<legend>${esc(q.text)}</legend><p class="hint">${esc(CONFIG.incentive)} Needed if you answered yes or maybe above.</p>
        <div class="field"><label for="c-name">Name</label><input type="text" id="c-name" autocomplete="name" maxlength="120"></div>
        <div class="field"><label for="c-firm">Firm</label><input type="text" id="c-firm" autocomplete="organization" maxlength="160"></div>
        <div class="field"><label for="c-how">Best email or WhatsApp number</label><input type="text" id="c-how" autocomplete="off" maxlength="160"></div>
        <div class="hp" aria-hidden="true"><label for="c-web">Website</label><input type="text" id="c-web" tabindex="-1" autocomplete="off"></div>
        <p class="err hidden"></p>`;
      const saved = answers.contact || {};
      box.querySelector("#c-name").value = saved.name || "";
      box.querySelector("#c-firm").value = saved.firm || "";
      box.querySelector("#c-how").value = saved.how || "";
      return box;
    }
    let html = `<legend>${esc(q.text)}${req}</legend>`;
    if (q.hint) html += `<p class="hint">${esc(q.hint)}</p>`;
    if (q.type === "text") {
      html += `<textarea name="${q.id}" aria-label="${esc(q.text)}" maxlength="2000">${esc(answers[q.id] || "")}</textarea>`;
    } else {
      const kind = q.type === "single" ? "radio" : "checkbox";
      const cur = answers[q.id] || (q.type === "multi" ? [] : "");
      q.options.forEach(o => {
        const on = q.type === "multi" ? cur.includes(o) : cur === o;
        html += `<label class="opt"><input type="${kind}" name="${q.id}" value="${esc(o)}" ${on ? "checked" : ""}><span>${esc(o)}</span></label>`;
      });
    }
    html += `<p class="err hidden"></p>`;
    box.innerHTML = html;
    return box;
  }

  function show() {
    const s = SECTIONS[idx];
    $("step").textContent = `Section ${idx + 1} of ${SECTIONS.length}: ${s.title}`;
    $("bar").style.width = (idx / SECTIONS.length * 100) + "%";
    const wrap = $("qs");
    wrap.innerHTML = "";
    s.qs.forEach(q => wrap.appendChild(renderQuestion(q)));
    $("back").style.visibility = idx === 0 ? "hidden" : "visible";
    $("next").textContent = idx === SECTIONS.length - 1 ? "Send my answers" : "Next";
    window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  function collect() {
    SECTIONS[idx].qs.forEach(q => {
      const box = document.querySelector(`[data-q="${q.id}"]`);
      if (q.type === "single") {
        const c = box.querySelector("input:checked"); answers[q.id] = c ? c.value : "";
      } else if (q.type === "multi") {
        answers[q.id] = [...box.querySelectorAll("input:checked")].map(i => i.value);
      } else if (q.type === "text") {
        answers[q.id] = box.querySelector("textarea").value.trim();
      } else if (q.type === "contact") {
        answers.contact = { name: $("c-name").value.trim(), firm: $("c-firm").value.trim(), how: $("c-how").value.trim() };
      }
    });
    saveDraft();
  }

  const looksLikeEmail = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
  const looksLikePhone = s => /^[+\d][\d\s()-]*$/.test(s) && s.replace(/\D/g, "").length >= 9;

  function validate() {
    let ok = true, first = null;
    SECTIONS[idx].qs.forEach(q => {
      const box = document.querySelector(`[data-q="${q.id}"]`);
      const err = box.querySelector(".err");
      let msg = "";
      const a = answers[q.id];
      if (q.required && (!a || (Array.isArray(a) && !a.length))) msg = "Choose an answer to continue.";
      if (q.max && Array.isArray(a) && a.length > q.max) msg = `Choose no more than ${q.max}.`;
      if (q.type === "contact") {
        const wants = /^(Yes|Maybe)/.test(answers.pilot || "");
        if (wants && !(a.how && a.name)) msg = "Add your name and an email or WhatsApp number so we can reach you.";
        else if (a.how && !looksLikeEmail(a.how) && !looksLikePhone(a.how)) msg = "Enter a valid email address or a phone number with at least 9 digits.";
      }
      box.classList.toggle("invalid", !!msg);
      err.textContent = msg; err.classList.toggle("hidden", !msg);
      if (msg) { ok = false; first = first || box; }
    });
    if (first) first.querySelector("input,textarea").focus();
    return ok;
  }

  /* ===== Submit to Supabase ===== */
  function toRow() {
    const c = answers.contact || {};
    return {
      id: responseId,
      consent: true,
      source,
      clients: answers.clients,
      services: answers.services || [],
      missed: answers.missed,
      stress: answers.stress || [],
      chasing_hours: answers.chasing_hours,
      tracking: answers.tracking || [],
      tools: answers.tools || [],
      prevent: answers.prevent || null,
      price: answers.price,
      pilot: answers.pilot,
      contact_name: c.name || null,
      contact_firm: c.firm || null,
      contact_how: c.how || null
    };
  }

  function showSendError(text) {
    const err = document.querySelector(`[data-q="contact"] .err`);
    err.textContent = text; err.classList.remove("hidden");
  }

  async function submit() {
    const btn = $("next");
    const honeypot = $("c-web") && $("c-web").value;

    if (!honeypot) {
      if (!db) {
        showSendError("This survey is not connected to its database yet. Please let the person who sent you the link know.");
        console.error("assets/env.js is missing or empty. Fill in .env and run npm run build.");
        return;
      }
      btn.disabled = true; btn.textContent = "Sending...";
      let error = null;
      try {
        ({ error } = await db.from(CONFIG.table).insert(toRow()));
      } catch (e) { error = e; }
      // 23505 = duplicate id: an earlier attempt already saved this response.
      if (error && error.code !== "23505") {
        console.error("Survey insert failed:", error);
        btn.disabled = false; btn.textContent = "Send my answers";
        showSendError("Your answers did not send. Check your connection and press Send again. Your answers are kept on this device.");
        return;
      }
    }

    clearDraft();
    $("bar").style.width = "100%";
    $("wizard").classList.add("hidden"); $("done").classList.remove("hidden");
    const c = answers.contact || {};
    $("done-msg").textContent = c.how
      ? "Your answers are in. We will use the details you gave to follow up."
      : "Your answers are in. It will help shape what we build for practices like yours.";
    $("done").setAttribute("tabindex", "-1"); $("done").focus();
  }

  /* ===== Wiring ===== */
  function startWizard() {
    $("intro").classList.add("hidden"); $("wizard").classList.remove("hidden"); show();
  }

  if (!configured) $("config-warning").classList.remove("hidden");

  const draft = loadDraft();
  if (draft && draft.responseId) {
    answers = draft.answers || {};
    idx = Math.min(Math.max(draft.idx || 0, 0), SECTIONS.length - 1);
    responseId = draft.responseId;
    $("consent").checked = true;
    $("resume-note").classList.remove("hidden");
  }

  $("start").addEventListener("click", () => {
    if (!$("consent").checked) { $("consent-err").classList.remove("hidden"); $("consent").focus(); return; }
    if (!responseId) { responseId = uuid(); saveDraft(); }
    startWizard();
  });
  $("restart").addEventListener("click", () => {
    clearDraft(); answers = {}; idx = 0; responseId = null;
    $("resume-note").classList.add("hidden");
  });
  $("back").addEventListener("click", () => { collect(); idx--; saveDraft(); show(); });
  $("next").addEventListener("click", () => {
    collect();
    if (!validate()) return;
    if (idx < SECTIONS.length - 1) { idx++; saveDraft(); show(); } else { submit(); }
  });
  $("survey").addEventListener("submit", e => e.preventDefault());
})();
