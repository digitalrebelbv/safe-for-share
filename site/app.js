(() => {
  const $ = id => document.getElementById(id);
  const state = { override: new Map(), manual: [], last: null };
  const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const NOTE = "Note: this text uses placeholders like [PERSON_1] instead of private details. Please keep every placeholder exactly as written in your answer.\n\n";
  const EMPTY_STATUS = "Nothing found yet. Paste some text in step 1.";

  const EXAMPLES = {
    shelter: "Case note, 11/14/2026. Client: Jasmine Carter, 17-year-old, DOB 03/22/2009. Case #2026-0418.\n\nJasmine stayed at Northside Youth Shelter, room 12, after leaving her mom's apartment at 1452 Oak Hill Drive, Apt 3B, Grand Rapids, MI 49503. She shared that she is pregnant and worried about her ex-boyfriend Tyler Brooks, who keeps texting her at (616) 555-0142.\n\nHer caseworker Ms. Alvarez will follow up by email at j.carter09@example.com. Jasmine asked us not to contact her mother, Denise Carter.\n\nPlease help me write a short summary for our weekly team meeting.",
    stem: "Spring robotics cohort update.\n\nOur strongest coder this term is Aaliyah Johnson (age 13, 8th grade at Lincoln Park Middle School). Her dad Marcus Johnson asked if she can get a laptop because the family lost internet after their eviction in March. Mentor Dr. Priya Raman suggested we nominate Aaliyah for the summer camp scholarship ($450).\n\nAaliyah has an IEP for ADHD, so please seat her near the front. Parent contact: 616-555-0199, marcus.j@example.org. Student ID 448812.\n\nCan you turn this into a warm nomination letter?",
    food: "Intake, Tuesday 11/10. Spoke with Rosa Martinez, mother of three (Mateo 9, Lucia 6 and baby Elena). They live at 87 Division Ave S, Wyoming, MI 49509.\n\nRosa lost her job at Meijer last month and household income is now about $1,200 per month. She receives SNAP, EBT card 6011 2233 4455 6677. Her husband is undocumented, so she asked that we not share their address with anyone.\n\nBest number: 616.555.0175. Delivery note: knock twice, the dog is friendly.\n\nWhat other support could we offer this family?"
  };

  let timer;
  const schedule = () => { clearTimeout(timer); timer = setTimeout(run, 120); };

  function run() {
    const text = $("input").value;
    const list = $("list").value.split("\n").map(s => s.trim()).filter(s => s.length > 1);
    const spans = scan(text, { list, manual: state.manual, override: state.override });
    const res = buildSafe(text, spans);
    state.last = { text, spans, res };
    renderPreview(); renderStats(); renderReview(); renderOutput(); renderKey(); renderRestore(); renderChips();
  }

  function renderPreview() {
    const { text, spans, res } = state.last, el = $("preview");
    if (!text.trim()) { el.className = "preview empty"; el.textContent = "Your text will appear here with private details highlighted."; return; }
    el.className = "preview";
    const top = el.scrollTop;
    let html = "", pos = 0;
    for (const s of spans) {
      const t = TYPES[s.type], p = res.ph.get(s.group);
      const what = s.conf === "possible" ? "Possible name or place" : s.conf === "topic" ? "Sensitive topic" : t.label;
      const tip = s.active ? `${what}: hidden as ${p}. Click to keep it in the text.` : `${what}: kept in the text. Click to hide it.`;
      html += esc(text.slice(pos, s.start));
      html += `<mark class="${s.active ? "on" : "off"} f-${t.fam}" data-g="${esc(s.group)}" tabindex="0" role="button" aria-pressed="${s.active}" title="${esc(tip)}">${esc(s.text)}${s.active ? `<span class="ph">${p.slice(1, -1)}</span>` : ""}</mark>`;
      pos = s.end;
    }
    el.innerHTML = html + esc(text.slice(pos));
    el.scrollTop = top;
  }

  function renderStats() {
    const { spans, res } = state.last;
    const on = spans.filter(s => s.active).length;
    $("stats").classList.toggle("found", spans.length > 0);
    $("statsText").innerHTML = spans.length
      ? `<b>${on}</b> spot${on === 1 ? "" : "s"} hidden behind <b>${res.key.length}</b> placeholder${res.key.length === 1 ? "" : "s"}.`
      : EMPTY_STATUS;
  }

  function renderReview() {
    const { spans } = state.last, el = $("review"), seen = new Set(), items = [];
    for (const s of spans) {
      if (s.active || s.conf === "sure" || seen.has(s.group)) continue;
      seen.add(s.group); items.push(s);
    }
    if (!items.length) { el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = `<h3>Worth a second look</h3><p>We kept these in the text because we weren't sure. Click one to hide it.</p><div class="chips">${items.map(s =>
      `<button type="button" class="chip" data-g="${esc(s.group)}">${esc(s.text)} <small>${s.conf === "topic" ? "sensitive topic" : "possible name or place"}</small></button>`).join("")}</div>`;
  }

  function renderOutput() {
    const { text, res } = state.last;
    const add = $("noteToggle").checked && res.key.length && text.trim();
    $("output").value = text.trim() ? (add ? NOTE : "") + res.safe : "";
    $("copyBtn").disabled = !text.trim();
  }

  function renderKey() {
    const { res } = state.last;
    $("keyCount").textContent = res.key.length + " placeholder" + (res.key.length === 1 ? "" : "s");
    $("keyBody").innerHTML = res.key.map(k => `<tr><td><code>${esc(k.ph)}</code></td><td>${esc(k.original)}</td><td>${esc(TYPES[k.type].label)}</td></tr>`).join("") ||
      `<tr><td colspan="3" class="empty">Nothing hidden yet.</td></tr>`;
  }

  function renderRestore() {
    const a = $("answer").value;
    $("restored").value = a.trim() && state.last ? restore(a, state.last.res.key) : "";
    $("copyRestored").disabled = !$("restored").value;
  }

  function renderChips() {
    $("chips").innerHTML = state.manual.map((m, i) =>
      `<span class="chip">${esc(m.text)} <small>${esc(TYPES[m.type].label)}</small><button type="button" data-rm="${i}" aria-label="Stop hiding ${esc(m.text)}">×</button></span>`).join("");
  }

  function toggle(group) {
    const s = state.last.spans.find(x => x.group === group);
    if (!s) return;
    state.override.set(group, !s.active);
    run();
  }

  async function copy(text, toastId) {
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
      const t = document.createElement("textarea");
      t.value = text; t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select();
      try { ok = document.execCommand("copy"); } catch (e2) {}
      t.remove();
    }
    const el = $(toastId);
    el.textContent = ok ? (toastId === "restoreToast" ? "Copied." : "Copied. Paste it into your AI tool.") : "Couldn't copy. Select the text and copy it yourself.";
    setTimeout(() => { el.textContent = ""; }, 3500);
  }

  function addManual() {
    const v = $("manualText").value.trim();
    if (v.length < 2) return;
    if (!state.manual.some(m => norm(m.text) === norm(v))) state.manual.push({ text: v, type: $("manualType").value });
    $("manualText").value = "";
    run();
  }

  $("input").addEventListener("input", schedule);
  $("list").addEventListener("input", schedule);
  $("answer").addEventListener("input", renderRestore);
  $("noteToggle").addEventListener("change", renderOutput);
  $("addBtn").addEventListener("click", addManual);
  $("manualText").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); addManual(); } });
  $("chips").addEventListener("click", e => { const b = e.target.closest("[data-rm]"); if (b) { state.manual.splice(+b.dataset.rm, 1); run(); } });
  $("preview").addEventListener("click", e => { const m = e.target.closest("mark"); if (m) toggle(m.dataset.g); });
  $("preview").addEventListener("keydown", e => {
    const m = e.target.closest("mark");
    if (m && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      const g = m.dataset.g;
      toggle(g);
      const again = [...$("preview").querySelectorAll("mark")].find(x => x.dataset.g === g);
      if (again) again.focus();
    }
  });
  $("review").addEventListener("click", e => { const b = e.target.closest("[data-g]"); if (b) toggle(b.dataset.g); });
  $("copyBtn").addEventListener("click", () => copy($("output").value, "copyToast"));
  $("copyRestored").addEventListener("click", () => copy($("restored").value, "restoreToast"));
  document.querySelectorAll("[data-example]").forEach(b => b.addEventListener("click", () => {
    $("input").value = EXAMPLES[b.dataset.example];
    state.override.clear(); $("answer").value = ""; run();
  }));
  $("clearBtn").addEventListener("click", () => {
    ["input", "list", "answer", "manualText"].forEach(id => { $(id).value = ""; });
    state.override.clear(); state.manual = []; run();
  });

  run();

  // Installable app. Chromium offers a prompt; Safari needs manual steps.
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  let deferred = null;
  const installBtn = $("installBtn"), help = $("installHelp");

  function manualSteps() {
    const ua = navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (ios) return "Tap the Share button in Safari, then choose Add to Home Screen.";
    if (/Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox/.test(ua)) return "In Safari, open the File menu and choose Add to Dock.";
    if (/Firefox/.test(ua) && /Android/.test(ua)) return "Open the browser menu and choose Install or Add to Home screen.";
    if (/Firefox/.test(ua)) return "Firefox can't install apps on a computer. Open this page in Chrome or Edge and click Install app.";
    return "Open your browser menu and choose Install app or Add to Home screen.";
  }

  if (!standalone) {
    installBtn.hidden = false;
    window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e; });
    installBtn.addEventListener("click", async () => {
      if (deferred) {
        deferred.prompt();
        const choice = await deferred.userChoice;
        deferred = null;
        if (choice.outcome === "accepted") installBtn.hidden = true;
        return;
      }
      $("installSteps").textContent = manualSteps();
      help.hidden = !help.hidden;
    });
    $("installClose").addEventListener("click", () => { help.hidden = true; installBtn.focus(); });
    window.addEventListener("appinstalled", () => { installBtn.hidden = true; help.hidden = true; });
  }

  if ("serviceWorker" in navigator && window.isSecureContext) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
})();
