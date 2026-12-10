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
  const ALL_QS = SECTIONS.flatMap(s => s.qs);
  const Q = id => ALL_QS.find(q => q.id === id);
  const NUM = Object.fromEntries(ALL_QS.map((q, i) => [q.id, i + 1]));
  const TEXT_MAX = 2000;
  const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const behavior = () => (reduceMotion() ? "auto" : "smooth");
  const boxFor = id => document.querySelector(`[data-q="${id}"]`);
  // A tiny tap on phones that support it (Android). Silent everywhere else.
  const buzz = () => { try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) { /* not allowed */ } };
  const restartAnim = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

  function isAnswered(q) {
    if (q.type === "contact") { const c = answers.contact || {}; return !!(c.name || c.firm || c.how); }
    const a = answers[q.id];
    return Array.isArray(a) ? a.length > 0 : !!a;
  }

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
    const num = `<span class="qnum" aria-hidden="true">${NUM[q.id]}</span>`;
    const req = q.required ? "" : ` <span class="pill">Optional</span>`;
    if (q.type === "contact") {
      box.innerHTML = `<legend>${num}<span class="qtext">${esc(q.text)}</span></legend><p class="hint">${esc(CONFIG.incentive)} Needed if you answered yes or maybe above.</p>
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
    let html = `<legend>${num}<span class="qtext">${esc(q.text)}${req}</span></legend>`;
    if (q.hint) html += `<p class="hint">${esc(q.hint)}</p>`;
    if (q.type === "text") {
      html += `<textarea name="${q.id}" aria-label="${esc(q.text)}" maxlength="${TEXT_MAX}" placeholder="A sentence or two is plenty">${esc(answers[q.id] || "")}</textarea>`;
      html += `<p class="counter" data-counter aria-hidden="true"></p>`;
    } else {
      const kind = q.type === "single" ? "radio" : "checkbox";
      const cur = answers[q.id] || (q.type === "multi" ? [] : "");
      q.options.forEach(o => {
        const on = q.type === "multi" ? cur.includes(o) : cur === o;
        html += `<label class="opt"><input type="${kind}" name="${q.id}" value="${esc(o)}" ${on ? "checked" : ""}><span>${esc(o)}</span></label>`;
      });
      if (q.max) html += `<p class="counter" data-counter aria-live="polite"></p>`;
    }
    html += `<p class="err hidden"></p>`;
    box.innerHTML = html;
    return box;
  }

  // Section pills at the top. Finished sections can be tapped to go back.
  function renderSteps() {
    $("steps").innerHTML = SECTIONS.map((s, i) => {
      const cls = i < idx ? "done" : (i === idx ? "current" : "");
      const label = `Section ${i + 1}: ${s.title}${i < idx ? " (go back)" : ""}`;
      return `<li><button type="button" class="${cls}" data-step="${i}" aria-label="${esc(label)}" ${i < idx ? "" : "disabled"}${i === idx ? ' aria-current="step"' : ""}>${i < idx ? "✓" : i + 1}</button></li>`;
    }).join("");
  }

  // Progress counts every question in earlier sections plus the ones answered in this one.
  function updateProgress(finished) {
    const before = SECTIONS.slice(0, idx).reduce((n, s) => n + s.qs.length, 0);
    const here = SECTIONS[idx].qs.filter(isAnswered).length;
    const pct = finished ? 100 : Math.round((before + here) / ALL_QS.length * 100);
    $("bar").style.width = pct + "%";
    $("pct").textContent = `${pct}% done`;
    SECTIONS[idx].qs.forEach(q => { const b = boxFor(q.id); if (b) b.classList.toggle("answered", isAnswered(q)); });
  }

  // Live counters and the "pick up to N" limit.
  function refreshBox(q) {
    const box = boxFor(q.id);
    if (!box) return;
    const counter = box.querySelector("[data-counter]");
    if (q.type === "multi" && q.max) {
      const n = box.querySelectorAll("input:checked").length;
      const full = n >= q.max;
      box.querySelectorAll("input").forEach(i => {
        if (i.checked) { i.disabled = false; i.closest(".opt").classList.remove("off"); return; }
        i.disabled = full; i.closest(".opt").classList.toggle("off", full);
      });
      counter.textContent = full ? `${n} of ${q.max} selected. Untick one to change.` : `${n} of ${q.max} selected`;
      counter.classList.toggle("full", full);
    }
    if (q.type === "text") counter.textContent = `${box.querySelector("textarea").value.length} / ${TEXT_MAX}`;
  }

  function show(direction) {
    const s = SECTIONS[idx];
    $("step").textContent = `Section ${idx + 1} of ${SECTIONS.length}: ${s.title}`;
    const wrap = $("qs");
    wrap.innerHTML = "";
    s.qs.forEach(q => wrap.appendChild(renderQuestion(q)));
    s.qs.forEach(refreshBox);
    renderSteps();
    updateProgress();
    $("back").style.visibility = idx === 0 ? "hidden" : "visible";
    const last = idx === SECTIONS.length - 1;
    $("next").textContent = last ? "Send my answers" : "Next";
    $("next").classList.toggle("btn-arrow", !last);
    if (direction && !reduceMotion()) restartAnim(wrap, direction === "back" ? "slide-back" : "slide-fwd");
    $("survey").scrollIntoView({ behavior: behavior(), block: "start" });
  }

  // Scroll so an element sits just below the sticky progress header (its height changes with screen width).
  function scrollBelowHeader(el) {
    const header = document.querySelector(".progress").offsetHeight;
    const top = el.getBoundingClientRect().top + window.scrollY - header - 12;
    window.scrollTo({ top: Math.max(0, top), behavior: behavior() });
  }

  // After a single-choice tap, glide to the next question that still needs an answer.
  function advanceFrom(box) {
    let next = box.nextElementSibling;
    while (next && next.dataset.q && isAnswered(Q(next.dataset.q))) next = next.nextElementSibling;
    setTimeout(() => {
      if (next && next.dataset.q) scrollBelowHeader(next);
      else $("next").scrollIntoView({ behavior: behavior(), block: "nearest" });
    }, 260);
  }

  function onAnswer(e) {
    const box = e.target.closest("fieldset[data-q]");
    if (!box) return;
    const isChoice = e.target.type === "radio" || e.target.type === "checkbox";
    if (e.type === "input" && isChoice) return;   // choices are handled on "change"
    const q = Q(box.dataset.q);
    collect();
    refreshBox(q);
    updateProgress();
    if (box.classList.contains("invalid")) {
      box.classList.remove("invalid");
      box.querySelector(".err").classList.add("hidden");
    }
    if (e.type === "change" && isChoice) buzz();
    if (e.type === "change" && e.target.type === "radio") advanceFrom(box);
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
    if (first) {
      const target = first.querySelector("input:not(:disabled),textarea");
      if (target) target.focus({ preventScroll: true });
      first.scrollIntoView({ behavior: behavior(), block: "center" });
      if (!reduceMotion()) restartAnim(first, "shake");
      if (navigator.vibrate) try { navigator.vibrate([12, 40, 12]); } catch (e) { /* not allowed */ }
    }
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
        if (!reduceMotion()) restartAnim(boxFor("contact"), "shake");
        showSendError("Your answers did not send. Check your connection and press Send again. Your answers are kept on this device.");
        return;
      }
    }

    clearDraft();
    updateProgress(true);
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
  $("back").addEventListener("click", () => { collect(); idx--; saveDraft(); show("back"); });
  $("next").addEventListener("click", () => {
    collect();
    if (!validate()) return;
    if (idx < SECTIONS.length - 1) { idx++; saveDraft(); show("forward"); } else { submit(); }
  });
  $("qs").addEventListener("change", onAnswer);
  $("qs").addEventListener("input", onAnswer);
  $("steps").addEventListener("click", e => {
    const b = e.target.closest("[data-step]");
    if (!b || b.disabled) return;
    collect(); idx = Number(b.dataset.step); saveDraft(); show("back");
  });
  $("consent").addEventListener("change", () => { if ($("consent").checked) $("consent-err").classList.add("hidden"); });

  // Share and copy always hand out the configured live link, never the address this page was opened from.
  function shareLink() {
    let url = CONFIG.shareUrl || `${location.origin}${location.pathname}`;
    if (CONFIG.shareTag) url += (url.includes("?") ? "&" : "?") + "src=" + encodeURIComponent(CONFIG.shareTag);
    return url;
  }
  const say = t => { const m = $("share-msg"); m.textContent = t; m.classList.remove("hidden"); };

  // Fallback for in-app browsers (e.g. WhatsApp, LinkedIn) where the Clipboard API is blocked.
  function legacyCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }

  $("share-url").textContent = shareLink();
  if (navigator.share) $("share").classList.remove("hidden");

  $("share").addEventListener("click", async () => {
    try {
      await navigator.share({ title: document.title, text: "A 4-minute survey on compliance deadlines for small accounting practices.", url: shareLink() });
    } catch (e) {
      if (e && e.name === "AbortError") return;   // share sheet closed
      say("Sharing did not open. Use Copy link instead.");
    }
  });

  $("copy-link").addEventListener("click", async () => {
    const url = shareLink();
    let ok = false;
    try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(url); ok = true; } } catch (e) { ok = false; }
    if (!ok) ok = legacyCopy(url);
    say(ok ? "Link copied. Paste it into WhatsApp, LinkedIn or an email." : "Press and hold the link above to copy it.");
    if (ok) buzz();
  });
})();
