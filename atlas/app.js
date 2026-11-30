/* Atlas Rush · name every country on the map */
(() => {
  const A = window.ATLAS;
  const W = A.w, H = A.h, N = A.countries.length;
  const NS = "http://www.w3.org/2000/svg";
  const $ = (id) => document.getElementById(id);
  const CONT = { NA: "N. America", SA: "S. America", EU: "Europe", AF: "Africa", AS: "Asia", OC: "Oceania" };

  /* ── storage (same "toka:" namespace as the arcade, so the home card can show the best) ── */
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem("toka:" + k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem("toka:" + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
  };

  /* ── name matching ── */
  const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim()
    .replace(/^the /, "").replace(/\bsaint\b/g, "st").replace(/\s+/g, " ");
  const lookup = new Map();
  A.countries.forEach((c, i) => {
    for (const n of [c.n, ...c.a]) {
      const k = norm(n);
      if (lookup.has(k) && lookup.get(k) !== i) console.warn("alias clash", k);
      lookup.set(k, i);
    }
  });

  /* ── build the map ── */
  const svg = $("map");
  const el = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  el("path", { class: "sphere", d: A.sphere }, svg);
  el("path", { class: "grat", d: A.grat }, svg);
  el("path", { class: "rest", d: A.rest }, svg);
  const gC = el("g", {}, svg), gD = el("g", {}, svg), gFx = el("g", {}, svg);
  const shapes = A.countries.map((c, i) => (c.d ? el("path", { class: "c", d: c.d, "data-i": i }, gC) : null));
  const dots = A.countries.map((c, i) => (c.s ? el("circle", { class: "dot", cx: c.c[0], cy: c.c[1], r: 3, "data-i": i }, gD) : null));
  const mark = (i, cls, on) => { shapes[i]?.classList.toggle(cls, on); dots[i]?.classList.toggle(cls, on); };

  /* continent progress bars */
  const contTotal = {}, contEls = {};
  A.countries.forEach((c) => (contTotal[c.k] = (contTotal[c.k] || 0) + 1));
  for (const k in CONT) {
    const d = document.createElement("div");
    d.className = "cont";
    d.innerHTML = `<div><span>${CONT[k]}</span><b>0/${contTotal[k]}</b></div><i><u></u></i>`;
    $("conts").appendChild(d);
    contEls[k] = d;
  }

  /* ── zoom & pan (viewBox based) ── */
  const view = { x: 0, y: 0, w: W };
  const MAXK = 18;
  function applyView() {
    const h = view.w * H / W;
    svg.setAttribute("viewBox", `${view.x} ${view.y} ${view.w} ${h}`);
    const k = W / view.w;
    const r = 3.2 / Math.pow(k, 0.8);
    dots.forEach((d) => d && d.setAttribute("r", r));
  }
  function clampView() {
    view.w = Math.min(W, Math.max(W / MAXK, view.w));
    const h = view.w * H / W;
    view.x = Math.min(W - view.w, Math.max(0, view.x));
    view.y = Math.min(H - h, Math.max(0, view.y));
  }
  function toSvg(cx, cy) {
    const p = svg.createSVGPoint();
    p.x = cx; p.y = cy;
    return p.matrixTransform(svg.getScreenCTM().inverse());
  }
  function zoomAt(p, f) {
    const nw = Math.min(W, Math.max(W / MAXK, view.w / f));
    const s = nw / view.w;
    view.x = p.x - (p.x - view.x) * s;
    view.y = p.y - (p.y - view.y) * s;
    view.w = nw;
    clampView();
    applyView();
  }
  let tween = 0;
  function animateTo(x, y, w) {
    cancelAnimationFrame(tween);
    const from = { ...view }, t0 = performance.now(), dur = 420;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      view.x = from.x + (x - from.x) * e;
      view.y = from.y + (y - from.y) * e;
      view.w = from.w + (w - from.w) * e;
      clampView();
      applyView();
      if (p < 1) tween = requestAnimationFrame(step);
    };
    tween = requestAnimationFrame(step);
  }
  function zoomButton(f) {
    const h = view.w * H / W, nw = Math.min(W, Math.max(W / MAXK, view.w / f));
    const cx = view.x + view.w / 2, cy = view.y + h / 2;
    animateTo(cx - nw / 2, cy - (nw * H / W) / 2, nw);
  }
  function focusCountry(i) {
    const c = A.countries[i];
    let b = shapes[i] ? shapes[i].getBBox() : { x: c.c[0], y: c.c[1], width: 0, height: 0 };
    // countries split by the map edge (Russia, Fiji, Kiribati) have a huge bbox; centre on the main body instead
    if (b.width > W * 0.6) b = { x: c.c[0] - 40, y: c.c[1] - 20, width: 80, height: 40 };
    const w = Math.min(W, Math.max(W / 12, b.width * 2.6, b.height * 2.6 * W / H, 60));
    const h = w * H / W;
    animateTo(b.x + b.width / 2 - w / 2, b.y + b.height / 2 - h / 2, w);
    mark(i, "hl", true);
    setTimeout(() => mark(i, "hl", false), 900);
    setTimeout(() => { mark(i, "hl", true); setTimeout(() => mark(i, "hl", false), 500); }, 1300);
  }

  svg.addEventListener("wheel", (e) => {
    e.preventDefault();
    cancelAnimationFrame(tween);
    const f = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0012));
    zoomAt(toSvg(e.clientX, e.clientY), f);
  }, { passive: false });

  const ptrs = new Map();
  let pinch = null;
  svg.addEventListener("pointerdown", (e) => {
    cancelAnimationFrame(tween);
    svg.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    svg.classList.add("drag");
    pinch = null;
  });
  svg.addEventListener("pointermove", (e) => {
    showTip(e);
    if (!ptrs.has(e.pointerId)) return;
    const prev = ptrs.get(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) {
      const a = toSvg(prev.x, prev.y), b = toSvg(e.clientX, e.clientY);
      view.x -= b.x - a.x;
      view.y -= b.y - a.y;
      clampView();
      applyView();
    } else if (ptrs.size === 2) {
      const [p1, p2] = [...ptrs.values()];
      const d = Math.hypot(p1.x - p2.x, p1.y - p2.y);
      const m = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
      if (pinch) {
        const a = toSvg(pinch.m.x, pinch.m.y), b = toSvg(m.x, m.y);
        view.x -= b.x - a.x;
        view.y -= b.y - a.y;
        zoomAt(toSvg(m.x, m.y), d / pinch.d);
      }
      pinch = { d, m };
    }
  });
  const up = (e) => {
    ptrs.delete(e.pointerId);
    pinch = null;
    if (!ptrs.size) svg.classList.remove("drag");
  };
  svg.addEventListener("pointerup", up);
  svg.addEventListener("pointercancel", up);
  // keep the text box focused while playing when the map is clicked
  svg.addEventListener("mousedown", (e) => { if (state.running) e.preventDefault(); });

  document.querySelector(".zoom").addEventListener("click", (e) => {
    const z = e.target.closest("button")?.dataset.z;
    if (z === "in") zoomButton(1.8);
    else if (z === "out") zoomButton(1 / 1.8);
    else if (z === "reset") animateTo(0, 0, W);
  });

  /* tooltip: only for countries you've found (or missed, once the game is over) */
  const tip = $("tip");
  function showTip(e) {
    const i = e.target.dataset?.i;
    if (ptrs.size || i == null) { tip.hidden = true; return; }
    const got = state.got.has(+i), miss = !state.running && state.played && !got;
    if (!got && !miss) { tip.hidden = true; return; }
    tip.textContent = A.countries[i].n;
    tip.className = "tip" + (miss ? " miss" : "");
    tip.style.left = e.clientX + "px";
    tip.style.top = e.clientY + "px";
    tip.hidden = false;
  }
  svg.addEventListener("pointerleave", () => (tip.hidden = true));

  /* ── game state ── */
  const state = { mode: store.get("atlas-mode") || "5", dur: null, t0: 0, elapsed: 0, running: false, played: false, got: new Set(), tick: 0 };
  const input = $("guess"), flashEl = $("flash");

  const fmtTime = (ms) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(r).padStart(2, "0");
  };

  function bump(node, html) {
    node.innerHTML = html;
    node.classList.remove("bump");
    void node.offsetWidth;
    node.classList.add("bump");
  }
  function renderProgress() {
    const per = {};
    state.got.forEach((i) => (per[A.countries[i].k] = (per[A.countries[i].k] || 0) + 1));
    for (const k in CONT) {
      const n = per[k] || 0;
      contEls[k].querySelector("b").textContent = n + "/" + contTotal[k];
      contEls[k].querySelector("u").style.width = (n / contTotal[k]) * 100 + "%";
      contEls[k].classList.toggle("done", n === contTotal[k]);
    }
    return per;
  }

  let flashT = 0;
  function flash(text, kind) {
    clearTimeout(flashT);
    flashEl.textContent = text;
    flashEl.className = "flash show " + (kind || "");
    $("entry").classList.add("msg");
    input.classList.remove("ok", "bad");
    void input.offsetWidth;
    if (kind) input.classList.add(kind);
    flashT = setTimeout(() => {
      flashEl.classList.remove("show");
      $("entry").classList.remove("msg");
      input.classList.remove("ok", "bad");
    }, 1400);
  }

  function ping(i) {
    const c = A.countries[i], k = W / view.w;
    const r = el("circle", { class: "ping", cx: c.c[0], cy: c.c[1], r: 22 / Math.pow(k, 0.8) }, gFx);
    setTimeout(() => r.remove(), 1200);
  }

  $("entry").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!state.running) return;
    const raw = input.value.trim();
    if (!raw) return;
    const i = lookup.get(norm(raw));
    if (i == null) { flash("not a country", "bad"); input.select(); return; }
    input.value = "";
    if (state.got.has(i)) { flash("already got " + A.countries[i].n, ""); return; }
    state.got.add(i);
    mark(i, "got", true);
    mark(i, "new", true);
    setTimeout(() => mark(i, "new", false), 1200);
    ping(i);
    flash("✓ " + A.countries[i].n, "ok");
    bump($("score"), state.got.size + "<i>/" + N + "</i>");
    renderProgress();
    if (state.got.size === N) end("world");
  });

  function tick() {
    state.elapsed = performance.now() - state.t0;
    const clock = $("clock");
    if (state.dur) {
      const rem = state.dur - state.elapsed;
      clock.textContent = fmtTime(rem);
      clock.classList.toggle("low", rem <= 30000);
      if (rem <= 0) end("time");
    } else {
      clock.textContent = fmtTime(state.elapsed - 999);
    }
  }

  /* ── start screen ── */
  const modes = document.querySelectorAll(".mode");
  const customBox = $("custom"), customIn = $("custom-min");
  const savedCustom = store.get("atlas-custom");
  if (savedCustom) customIn.value = savedCustom;
  function pickMode(m) {
    state.mode = m;
    modes.forEach((b) => b.setAttribute("aria-checked", String(b.dataset.mode === m)));
    customBox.hidden = m !== "custom";
  }
  modes.forEach((b) => b.addEventListener("click", () => pickMode(b.dataset.mode)));
  document.querySelectorAll(".step").forEach((b) => b.addEventListener("click", () => {
    customIn.value = Math.min(120, Math.max(1, (parseInt(customIn.value, 10) || 15) + +b.dataset.step));
  }));
  function renderBests() {
    for (const m of ["5", "10"]) {
      const b = store.get("atlas-" + m);
      document.querySelector(`[data-best-mode="${m}"]`).textContent = b ? "best " + b.v : "";
    }
    const w = store.get("atlas-world");
    document.querySelector('[data-best-mode="inf"]').textContent = w ? "best " + fmtTime(w.v) : "";
  }

  function showStart() {
    $("end").hidden = true;
    $("menu").hidden = true;
    $("start").hidden = false;
    renderBests();
    pickMode(state.mode);
    $("play").focus({ preventScroll: true });
  }

  function play() {
    let mins = null;
    if (state.mode === "custom") {
      mins = Math.min(120, Math.max(1, parseInt(customIn.value, 10) || 15));
      customIn.value = mins;
      store.set("atlas-custom", mins);
    } else if (state.mode !== "inf") mins = +state.mode;
    store.set("atlas-mode", state.mode);
    state.dur = mins ? mins * 60000 : null;
    state.got.clear();
    A.countries.forEach((_, i) => { mark(i, "got", false); mark(i, "miss", false); });
    state.running = true;
    state.played = true;
    state.t0 = performance.now();
    $("clock-label").textContent = state.dur ? "Time left" : "Time";
    $("score").innerHTML = "0<i>/" + N + "</i>";
    renderProgress();
    $("start").hidden = true;
    $("end").hidden = true;
    $("menu").hidden = true;
    $("giveup").hidden = false;
    $("giveup").disabled = false;
    document.body.classList.add("playing");
    document.body.classList.remove("over");
    input.disabled = false;
    input.value = "";
    input.focus();
    animateTo(0, 0, W);
    clearInterval(state.tick);
    tick();
    state.tick = setInterval(tick, 200);
  }
  $("play").addEventListener("click", play);
  customIn.addEventListener("keydown", (e) => { if (e.key === "Enter") play(); });

  /* ── end of a round ── */
  function end(why) {
    if (!state.running) return;
    state.running = false;
    clearInterval(state.tick);
    tick();
    if (why === "time") $("clock").textContent = "0:00";
    $("clock").classList.remove("low");
    input.value = "";
    input.disabled = true;
    input.blur();
    $("giveup").hidden = true;
    document.body.classList.remove("playing");
    document.body.classList.add("over");

    const n = state.got.size;
    const missed = [];
    A.countries.forEach((c, i) => { if (!state.got.has(i)) { missed.push(i); mark(i, "miss", true); } });

    let isBest = false;
    if (state.mode === "5" || state.mode === "10") {
      const cur = store.get("atlas-" + state.mode);
      if (n > 0 && (!cur || n > cur.v)) { store.set("atlas-" + state.mode, { v: n }); isBest = true; }
    }
    if (why === "world") {
      const cur = store.get("atlas-world");
      if (!cur || state.elapsed < cur.v) { store.set("atlas-world", { v: Math.round(state.elapsed) }); isBest = true; }
    }

    $("end-kicker").textContent = why === "world" ? "World complete" : why === "time" ? "Time's up" : "Round over";
    $("end-score").textContent = n;
    const pct = Math.round((n / N) * 100);
    const span = state.dur && why === "time" ? fmtTime(state.dur) : fmtTime(state.elapsed);
    let sub = why === "world"
      ? `Every single country, in <b>${span}</b>.`
      : `You named <b>${n}</b> of ${N} countries (${pct}%) in <b>${span}</b>.`;
    if (isBest) sub += ' <span class="new">New best!</span>';
    $("end-sub").innerHTML = sub;

    const per = renderProgress();
    $("end-cont").innerHTML = Object.keys(CONT).map((k) => `<div><small>${CONT[k]}</small><b>${per[k] || 0}<i>/${contTotal[k]}</i></b></div>`).join("");

    $("missed-n").textContent = missed.length;
    $("missed-wrap").hidden = !missed.length;
    $("missed-wrap").open = false;
    $("missed").innerHTML = Object.keys(CONT).map((k) => {
      const list = missed.filter((i) => A.countries[i].k === k).sort((a, b) => A.countries[a].n.localeCompare(A.countries[b].n));
      if (!list.length) return "";
      return `<h4>${CONT[k]}</h4><ul>${list.map((i) => `<li><button type="button" data-i="${i}">${A.countries[i].n}</button></li>`).join("")}</ul>`;
    }).join("");

    $("start").hidden = true;
    $("end").hidden = false;
    $("again").focus({ preventScroll: true });
  }
  $("giveup").addEventListener("click", () => end("quit"));
  $("again").addEventListener("click", showStart);
  $("review").addEventListener("click", () => {
    $("end").hidden = true;
    $("menu").hidden = false;
    $("menu").textContent = "Results";
  });
  $("menu").addEventListener("click", () => {
    $("end").hidden = false;
    $("menu").hidden = true;
  });
  $("missed").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-i]");
    if (!b) return;
    $("end").hidden = true;
    $("menu").hidden = false;
    $("menu").textContent = "Results";
    focusCountry(+b.dataset.i);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("end").hidden) $("review").click();
    else if (e.key === "Escape" && !$("menu").hidden) $("menu").click();
  });

  applyView();
  renderProgress();
  $("score").innerHTML = "0<i>/" + N + "</i>";
  showStart();
})();
