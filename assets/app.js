/* Buff : build, filtres, radar. Aucune dépendance, aucune donnée envoyée. */
(() => {
  "use strict";
  const B = window.BUFF;
  if (!B) return;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const byId = Object.fromEntries(B.L.map(x => [x.id, x]));
  const KEYS = B.S.map(s => s.k);
  const AX = ["CER", "MEN", "ENE", "LON", "END", "FOR"];
  const ORDER = "SABCDX";
  const tl = t => (t === "X" ? "Spé" : t);
  const ROOT = (document.currentScript && document.currentScript.src || "").replace(/assets\/app\.js.*$/, "");
  const STORE = "buff.build.v1";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const eur = n => Math.round(n).toLocaleString("fr-FR") + " €";
  const fold = s => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

  // ---------- état ----------
  let build = load();
  let undo = null;
  function load() {
    try {
      const v = JSON.parse(localStorage.getItem(STORE));
      if (Array.isArray(v)) return v.filter(id => byId[id]);
    } catch (e) { /* stockage indisponible */ }
    return B.P[B.D].ids.slice();
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(build)); } catch (e) { /* navigation privée */ }
  }
  const has = id => build.includes(id);

  function stats(ids) {
    const sum = Object.fromEntries(KEYS.map(k => [k, 0]));
    ids.forEach(id => byId[id].b.forEach((v, i) => (sum[KEYS[i]] += v)));
    const sc = {};
    KEYS.forEach((k, j) => (sc[k] = Math.round(100 * (1 - Math.exp(-Math.max(0, sum[k]) / B.K[j])))));
    const level = Math.max(0, KEYS.reduce((a, k) => a + sum[k], 0));
    const sorted = KEYS.slice().sort((a, b) => sc[b] - sc[a]);
    let cls = "Sans classe";
    if (ids.length) cls = sc[sorted[0]] - sc[sorted[2]] <= 8 ? "Polyvalent" : B.C[sorted[0]];
    return { sum, sc, level, cls };
  }
  const samePreset = () => B.P.findIndex(p => p.ids.length === build.length && p.ids.every(has));

  // ---------- radar animé ----------
  function corner(cx, cy, r, i, k) {
    const a = (-90 + i * 60) * Math.PI / 180;
    return [cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k];
  }
  function drawPoly(el, ks) {
    const [cx, cy, r] = el.dataset.poly.split(",").map(Number);
    el.setAttribute("points", AX.map((s, i) => corner(cx, cy, r, i, ks[i]).map(n => n.toFixed(1)).join(",")).join(" "));
  }
  function animatePoly(el, sc) {
    const to = AX.map(s => Math.max(0.04, Math.min(1, sc[s] / 100)));
    const from = el._ks || to.map(() => 0.04);
    el._ks = to;
    if (reduce || !el._ready) { el._ready = true; if (reduce) return drawPoly(el, to); }
    const t0 = performance.now(), D = 700;
    cancelAnimationFrame(el._raf);
    const step = now => {
      const p = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - p, 4);
      drawPoly(el, from.map((f, i) => f + (to[i] - f) * e));
      if (p < 1) el._raf = requestAnimationFrame(step);
    };
    el._raf = requestAnimationFrame(step);
  }

  // ---------- rendu commun ----------
  function render() {
    const st = stats(build);
    $$("[data-count]").forEach(e => (e.textContent = build.length));
    $$("[data-poly]").forEach(e => animatePoly(e, st.sc));
    $$("[data-val]").forEach(e => (e.textContent = st.sc[e.dataset.val]));
    $$("[data-bar]").forEach(e => (e.style.width = st.sc[e.dataset.bar] + "%"));
    $$("[data-org]").forEach(e => (e.style.fillOpacity = (0.08 + 0.92 * st.sc[e.dataset.org] / 100).toFixed(2)));
    $$("[data-level]").forEach(e => (e.textContent = "Niveau " + st.level));
    $$("[data-lv]").forEach(e => (e.textContent = st.level));
    $$("[data-class]").forEach(e => (e.textContent = st.cls));
    const pi = samePreset();
    $$("[data-build-name]").forEach(e => (e.textContent = pi >= 0 ? `Build ${B.P[pi].n}` : `Ton build, ${build.length} levier${build.length > 1 ? "s" : ""}, classe ${st.cls}`));
    $$("[data-preset-card]").forEach(e => e.classList.toggle("on", +e.dataset.presetCard === pi));
    $$(".chip[data-id]").forEach(e => e.classList.toggle("on", has(e.dataset.id)));
    $$("[data-add]").forEach(e => {
      const on = has(e.dataset.add);
      e.classList.toggle("on", on);
      e.setAttribute("aria-pressed", on);
      e.textContent = on ? "Retirer du build" : "Ajouter au build";
    });
    renderBuildPage(st);
    if (filtersReady) applyFilters();
  }

  function set(ids, keepUndo) {
    if (keepUndo) undo = build.slice();
    build = [...new Set(ids)];
    save();
    render();
    const u = $("#undo");
    if (u) u.hidden = !undo;
  }

  // ---------- toast ----------
  let toastEl, toastT;
  function toast(html) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast";
      toastEl.setAttribute("role", "status");
      document.body.append(toastEl);
    }
    toastEl.innerHTML = html;
    requestAnimationFrame(() => toastEl.classList.add("show"));
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove("show"), 3200);
  }
  const buffsHtml = x => {
    const items = x.b.map((v, i) => [v, KEYS[i]]).filter(([v]) => v);
    if (!items.length) return `<ul class="buffs"><li class="bf zero">Aucun buff prouvé</li></ul>`;
    return `<ul class="buffs">${items.map(([v, k]) => `<li class="bf ${v > 0 ? "pos" : "neg"}">${v > 0 ? "+" : "−"}${Math.abs(v)} ${k}</li>`).join("")}</ul>`;
  };

  function toggle(id) {
    const x = byId[id];
    if (has(id)) {
      set(build.filter(i => i !== id));
      toast(`Retiré : ${esc(x.sh || x.n)}`);
    } else {
      set([...build, id]);
      const onBuild = !!$("#blist");
      toast(`Ajouté : ${esc(x.sh || x.n)} ${buffsHtml(x)}${onBuild ? "" : ` <a href="${ROOT}build.html">Voir mon build</a>`}`);
    }
  }

  // ---------- clics ----------
  document.addEventListener("click", e => {
    const add = e.target.closest("[data-add]");
    if (add) { e.preventDefault(); return toggle(add.dataset.add); }
    const rm = e.target.closest("[data-rm]");
    if (rm) return toggle(rm.dataset.rm);
    const pre = e.target.closest("[data-preset]");
    if (pre) {
      const P = B.P[+pre.dataset.preset];
      set(P.ids, true);
      if (pre.dataset.then) { location.href = pre.dataset.then; return; }
      toast(`Build ${esc(P.n)} équipé : ${P.ids.length} leviers.`);
      const sheet = $("#sheet");
      if (sheet) sheet.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    }
  });

  // ---------- page build ----------
  function renderBuildPage(st) {
    const list = $("#blist");
    if (!list) return;
    const xs = build.map(id => byId[id]);
    const p = xs.reduce((a, x) => a + x.p, 0), o = xs.reduce((a, x) => a + x.o, 0), m = xs.reduce((a, x) => a + x.m, 0);
    const tot = { n: String(xs.length), p: eur(p), o: eur(o), m: m >= 90 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}` : `${m} min` };
    $$("[data-tot]").forEach(e => (e.textContent = tot[e.dataset.tot]));

    const neg = xs.filter(x => x.b.some(v => v < 0));
    const db = $("[data-debuff]");
    if (db) {
      db.hidden = !neg.length;
      db.textContent = neg.length ? `Malus actifs : ${neg.map(x => x.sh || x.n).join(", ")}. Ils font baisser une ou plusieurs stats ; lis leur fiche avant de les garder.` : "";
    }

    if (!xs.length) {
      list.innerHTML = `<p class="empty">Ton build est vide. Équipe une classe de départ plus haut, ou ajoute des leviers depuis <a href="${ROOT}fiches.html">les fiches</a>.</p>`;
    } else {
      list.innerHTML = [...ORDER].map(t => {
        const g = xs.filter(x => x.t === t);
        if (!g.length) return "";
        return `<div class="bgroup t-${t}"><h3><span class="tbox">${tl(t)}</span>${esc(B.T[t])} <small>${g.length}</small></h3><ul>${g.map(x => `<li><a href="${ROOT}fiche/${x.id}.html">${esc(x.n)}</a><span>${esc(x.pl)}, effet ${esc(x.dl.toLowerCase())}</span><button type="button" class="rm" data-rm="${x.id}" aria-label="Retirer ${esc(x.n)}">Retirer</button></li>`).join("")}</ul></div>`;
      }).join("");
    }

    const recos = $("#recos");
    if (recos) {
      const cost = x => x.p + x.o / 24;
      const r = B.L.filter(x => !has(x.id) && "SAB".includes(x.t) && x.b.some(v => v > 0))
        .sort((a, b) => ORDER.indexOf(a.t) - ORDER.indexOf(b.t) || cost(a) - cost(b) || b.ev - a.ev).slice(0, 6);
      recos.innerHTML = r.length ? r.map(x => `<article class="reco t-${x.t}"><div><span class="tbox">${tl(x.t)}</span><a href="${ROOT}fiche/${x.id}.html">${esc(x.n)}</a><p>${esc(x.pl)}, effet ${esc(x.dl.toLowerCase())}</p>${buffsHtml(x)}</div><button type="button" class="add" data-add="${x.id}" aria-pressed="false">Ajouter au build</button></article>`).join("")
        : `<p class="empty">Tu as déjà tous les leviers S, A et B. Il reste les cas particuliers : regarde les badges « Si… » dans les fiches.</p>`;
    }
  }

  const copy = $("#copy");
  if (copy) {
    copy.addEventListener("click", async () => {
      const st = stats(build);
      const xs = build.map(id => byId[id]);
      const lines = [
        `Mon build Buff : niveau ${st.level}, classe ${st.cls}`,
        B.S.map(s => `${s.k} ${st.sc[s.k]}`).join(" | "),
        "",
        ...[...ORDER].map(t => {
          const g = xs.filter(x => x.t === t);
          return g.length ? `${tl(t)} : ${g.map(x => x.n).join(", ")}` : "";
        }).filter(Boolean),
        "",
        `Environ ${eur(xs.reduce((a, x) => a + x.p, 0))} par mois, ${eur(xs.reduce((a, x) => a + x.o, 0))} d'achats uniques, ${xs.reduce((a, x) => a + x.m, 0)} min par jour.`,
        `${ROOT}build.html`,
      ];
      const txt = lines.join("\n");
      const msg = $("#msg");
      try {
        await navigator.clipboard.writeText(txt);
        msg.textContent = "Build copié. Colle-le où tu veux.";
      } catch (e) {
        const f = $("#fallback");
        f.hidden = false;
        f.value = txt;
        f.select();
        msg.textContent = "Copie automatique bloquée : sélectionne le texte ci-dessous et copie-le.";
      }
    });
  }
  const clear = $("#clear");
  if (clear) clear.addEventListener("click", () => { set([], true); $("#msg").textContent = "Build vidé. Tu peux annuler."; });
  const und = $("#undo");
  if (und) und.addEventListener("click", () => {
    if (!undo) return;
    const prev = undo; undo = null;
    set(prev);
    $("#msg").textContent = "Build restauré.";
  });

  // ---------- filtres des fiches ----------
  const grid = $("#grid");
  let filtersReady = false;
  const F = { cat: "all", tiers: new Set(), k: false, free: false, mine: false, q: "", sort: "tier" };
  let cards = [];
  if (grid) {
    cards = $$(".fcard", grid).map(el => {
      const x = byId[el.dataset.id];
      return { el, id: x.id, t: x.t, d: el.dataset, txt: fold(`${el.textContent} ${x.fx || ""} ${x.how}`) };
    });
    const q = $("#q");
    let qt;
    q.addEventListener("input", () => { clearTimeout(qt); qt = setTimeout(() => { F.q = fold(q.value.trim()); applyFilters(); }, 120); });
    $$(".pill[data-cat]").forEach(b => b.addEventListener("click", () => {
      F.cat = b.dataset.cat;
      $$(".pill[data-cat]").forEach(p => p.classList.toggle("on", p === b));
      applyFilters();
    }));
    $$(".tb[data-tier]").forEach(b => b.addEventListener("click", () => {
      const t = b.dataset.tier;
      F.tiers.has(t) ? F.tiers.delete(t) : F.tiers.add(t);
      b.setAttribute("aria-pressed", F.tiers.has(t));
      applyFilters();
    }));
    [["kOnly", "k"], ["freeOnly", "free"], ["mineOnly", "mine"]].forEach(([id, key]) => $("#" + id).addEventListener("change", e => { F[key] = e.target.checked; applyFilters(); }));
    $("#sort").addEventListener("change", e => { F.sort = e.target.value; sortCards(); });
    $("#reset").addEventListener("click", () => {
      Object.assign(F, { cat: "all", k: false, free: false, mine: false, q: "" });
      F.tiers.clear();
      q.value = "";
      $$(".pill[data-cat]").forEach(p => p.classList.toggle("on", p.dataset.cat === "all"));
      $$(".tb[data-tier]").forEach(b => b.setAttribute("aria-pressed", "false"));
      ["kOnly", "freeOnly", "mineOnly"].forEach(id => ($("#" + id).checked = false));
      applyFilters();
    });
    // filtre passé dans l'adresse : fiches.html#cat=sup ou #tier=S
    const h = new URLSearchParams(location.hash.slice(1));
    if (h.get("cat") && $(`.pill[data-cat="${h.get("cat")}"]`)) $(`.pill[data-cat="${h.get("cat")}"]`).click();
    if (h.get("tier") && $(`.tb[data-tier="${h.get("tier")}"]`)) $(`.tb[data-tier="${h.get("tier")}"]`).click();
    filtersReady = true;
  }
  function applyFilters() {
    if (!grid) return;
    const words = F.q.split(/\s+/).filter(Boolean);
    let n = 0;
    cards.forEach(c => {
      const ok = (F.cat === "all" || c.d.cat === F.cat)
        && (!F.tiers.size || F.tiers.has(c.t))
        && (!F.k || c.d.k === "1")
        && (!F.free || c.d.free === "1")
        && (!F.mine || has(c.id))
        && words.every(w => c.txt.includes(w));
      c.el.hidden = !ok;
      if (ok) n++;
    });
    $("#count").textContent = `${n} fiche${n > 1 ? "s" : ""}`;
    $("#none").hidden = n > 0;
  }
  function sortCards() {
    const ti = t => ORDER.indexOf(t);
    const f = {
      tier: (a, b) => ti(a.t) - ti(b.t) || b.d.ev - a.d.ev || a.d.p - b.d.p,
      prix: (a, b) => a.d.p - b.d.p || ti(a.t) - ti(b.t),
      delai: (a, b) => a.d.dd - b.d.dd || ti(a.t) - ti(b.t),
      temps: (a, b) => a.d.m - b.d.m || ti(a.t) - ti(b.t),
      preuves: (a, b) => b.d.ev - a.d.ev || ti(a.t) - ti(b.t),
    }[F.sort];
    cards.sort(f).forEach(c => grid.append(c.el));
  }

  // synchronise les onglets ouverts
  addEventListener("storage", e => { if (e.key === STORE) { build = load(); render(); } });

  render();
})();
