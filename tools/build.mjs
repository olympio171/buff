// Génère tout le site statique à partir de src/levers.json et src/meta.mjs.
// Usage : node tools/build.mjs
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import crypto from "crypto";
import { SITE, TIERS, TORDER, tl, CATS, EV, FL, STATS, CLASSES, PRESETS, DEFAULT_PRESET } from "../src/meta.mjs";
import { heroArt, miniRadar } from "./figure.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const L = JSON.parse(fs.readFileSync(path.join(ROOT, "src/levers.json"), "utf8"));
const by = Object.fromEntries(L.map(x => [x.id, x]));
// Courbe par stat : le build « tous les S, A et B sans risque » atteint 95 dans chaque stat.
const REF = L.filter(x => "SAB".includes(x.t) && !x.fl);
const K = STATS.map((_, j) => +(REF.reduce((a, x) => a + Math.max(0, x.b[j]), 0) / Math.log(20)).toFixed(2));

// Empreinte des fichiers pour forcer le rechargement après une mise à jour.
const ver = f => crypto.createHash("sha1").update(fs.readFileSync(path.join(ROOT, f))).digest("hex").slice(0, 8);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ti = t => TORDER.indexOf(t);
const byTier = (a, b) => ti(a.t) - ti(b.t) || b.ev - a.ev || a.p - b.p;
const eur = n => n.toLocaleString("fr-FR") + " €";
const first = s => { const m = String(s).match(/^.+?[.!?](\s|$)/); return (m ? m[0] : s).trim(); };
const tm = x => x.tl || (x.m ? `~${x.m} min/jour` : "Rien en plus");

// ---------- données pour le navigateur ----------
const lite = L.map(({ id, n, sh, t, cat, p, o, m, pl, dl, fx, how, b, ev }) => ({ id, n, sh, t, cat, p, o, m, pl, dl, fx, how, b, ev }));
const DATA = `window.BUFF=${JSON.stringify({
  L: lite, K,
  S: STATS.map(s => ({ k: s.k, n: s.name })),
  C: CLASSES,
  T: Object.fromEntries(Object.entries(TIERS).map(([k, v]) => [k, v.name])),
  P: PRESETS.map(p => ({ n: p.n, ids: p.ids })),
  D: DEFAULT_PRESET,
})};\n`;

// Même calcul que dans assets/app.js
function scores(ids) {
  const sum = Object.fromEntries(STATS.map(s => [s.k, 0]));
  ids.forEach(id => by[id].b.forEach((v, i) => (sum[STATS[i].k] += v)));
  const sc = {};
  STATS.forEach((s, j) => (sc[s.k] = Math.round(100 * (1 - Math.exp(-Math.max(0, sum[s.k]) / K[j])))));
  return { sum, sc };
}

const buffList = x => {
  const items = x.b.map((v, i) => [v, STATS[i]]).filter(([v]) => v);
  if (!items.length) return `<ul class="buffs"><li class="bf zero">Aucun buff prouvé</li></ul>`;
  return `<ul class="buffs">${items.map(([v, s]) => `<li class="bf ${v > 0 ? "pos" : "neg"}">${v > 0 ? "+" : "−"}${Math.abs(v)} <abbr title="${esc(s.name)}">${s.k}</abbr></li>`).join("")}</ul>`;
};
const evDots = e => `<span class="dots" aria-hidden="true">${[1, 2, 3, 4].map(i => `<i${i <= e ? ' class="f"' : ""}></i>`).join("")}</span> ${EV[e]}`;
const badges = x => [
  x.k ? `<span class="tag k">Méconnu</span>` : "",
  x.if ? `<span class="tag">${esc(x.if)}</span>` : "",
  x.fl ? `<span class="tag w">${esc(FL[x.fl])}</span>` : "",
].join("");

// ---------- gabarits communs ----------
const FONTS = "https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@500..900&family=Instrument+Sans:ital,wght@0,400..700;1,400..700&display=swap";

function head({ title, desc, path: p = "", pre = "", cls = "" }) {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE.base}${p}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Buff">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE.base}${p}">
<meta property="og:image" content="${SITE.base}assets/og.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#e5170b">
<link rel="icon" href="${pre}assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONTS}">
<link rel="stylesheet" href="${pre}assets/style.css?v=${ver("assets/style.css")}">
</head>
<body class="${cls}">
<a class="skip" href="#main">Aller au contenu</a>`;
}

function header(pre, active = "", onRed = false) {
  const a = (href, label, key, extra = "") => `<a href="${pre}${href}"${active === key ? ' aria-current="page"' : ""}${extra}>${label}</a>`;
  return `<header class="top${onRed ? " on-red" : ""}"><div class="top-in">
<a class="logo" href="${pre || "./"}" aria-label="Buff, accueil">BUFF<span aria-hidden="true">+</span></a>
<nav class="menu" aria-label="Navigation principale">
${a(onRed ? "#tier-list" : "index.html#tier-list", "Tier list", "tiers")}
${a("fiches.html", "Fiches", "fiches")}
${a("build.html", `Mon build <b data-count>0</b>`, "build", ' class="buildlink"')}
${a("methode.html", "Méthode", "methode")}
</nav>
</div></header>`;
}

function footer(pre) {
  return `<footer class="foot">
<div class="wrap foot-in">
<div class="foot-main">
<p class="foot-big">Pas un avis médical.</p>
<p>Si tu prends un traitement, as une maladie chronique, es enceinte ou as moins de 18 ans, demande à ton médecin ou à ton pharmacien avant tout complément. Un bilan sanguin vaut mieux que des suppositions.</p>
</div>
<div>
<h2>Numéros utiles</h2>
<p>Urgences : <b>15</b> ou <b>112</b><br>Souffrance psychique, idées suicidaires : <b>3114</b>, gratuit, 24 h/24<br>Arrêter de fumer : Tabac Info Service, <b>39 89</b></p>
</div>
<div>
<h2>Le site</h2>
<p><a href="${pre || "./"}">Accueil</a> · <a href="${pre}fiches.html">Toutes les fiches</a> · <a href="${pre}build.html">Mon build</a> · <a href="${pre}methode.html">Méthode et sources</a></p>
<p>Zéro pub, zéro lien affilié, zéro cookie. Mis à jour en ${SITE.updated}.</p>
</div>
</div>
<div class="foot-giant" aria-hidden="true"><span>BUFF</span></div>
</footer>
<script src="${pre}assets/data.js?v=${crypto.createHash("sha1").update(DATA).digest("hex").slice(0, 8)}"></script>
<script src="${pre}assets/app.js?v=${ver("assets/app.js")}"></script>
</body>
</html>`;
}

const chip = (x, pre) => `<li><a class="chip" data-id="${x.id}" href="${pre}fiche/${x.id}.html" title="${esc(x.n)}">${esc(x.sh || x.n)}</a></li>`;

function tierBoard(pre) {
  return `<div class="board">${[...TORDER].map(t => {
    const xs = L.filter(x => x.t === t).sort((a, b) => b.ev - a.ev || a.p - b.p);
    return `<div class="trow t-${t}">
<div class="tlab"><b>${tl(t)}</b><span>${esc(TIERS[t].name)}</span></div>
<ul class="tchips">${xs.map(x => chip(x, pre)).join("")}</ul>
</div>`;
  }).join("")}</div>`;
}

function classCards(pre, goToBuild) {
  return `<div class="classes">${PRESETS.map((P, i) => {
    const { sc } = scores(P.ids);
    const p = P.ids.reduce((s, id) => s + by[id].p, 0);
    const top = STATS.slice().sort((a, b) => sc[b.k] - sc[a.k])[0];
    return `<article class="cls" data-preset-card="${i}">
${miniRadar(sc, { label: `Profil de la classe ${P.n}` })}
<h3>${esc(P.n)}</h3>
<p>${esc(P.d)}</p>
<dl><div><dt>Leviers</dt><dd>${P.ids.length}</dd></div><div><dt>Par mois</dt><dd>${eur(p)}</dd></div><div><dt>Point fort</dt><dd>${esc(top.name)}</dd></div></dl>
<button type="button" class="btn" data-preset="${i}"${goToBuild ? ` data-then="${pre}build.html"` : ""}>Équiper ce build</button>
</article>`;
  }).join("")}</div>`;
}

const out = (rel, html) => {
  const f = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, html);
};

// ---------- accueil ----------
const def = scores(PRESETS[DEFAULT_PRESET].ids).sc;
const nS = L.filter(x => x.t === "S").length, nD = L.filter(x => x.t === "D").length;

out("index.html", `${head({ title: "Buff : la tier list de l'optimisation humaine", desc: `${L.length} leviers pour ton corps et ton cerveau classés de S à D selon leur effet réel, avec le prix, le délai, le temps nécessaire et la solidité des preuves.`, cls: "home" })}
${header("", "", true)}
<main id="main">
<section class="hero">
<div class="wrap hero-in">
<div class="hero-txt">
<p class="hero-pre">${L.length} leviers classés de S à D</p>
<h1>La tier list de l'optimisation humaine</h1>
<p class="hero-lead">Sommeil, sport, nutrition, compléments, mental, prévention, gadgets : tout ce qui buffe vraiment ton corps et ton cerveau, et tout ce qui ne sert à rien. Pour chaque levier : le prix, le délai avant effet, le temps qu'il demande et la solidité des preuves.</p>
<p class="hero-cta"><a class="btn ink" href="#tier-list">Voir la tier list</a><a class="btn ghost" href="build.html">Créer mon build</a></p>
<p class="sticker" aria-hidden="true">Zéro lien affilié</p>
</div>
<figure class="hero-art">
${heroArt(def)}
<figcaption><b data-level>Niveau ${Math.max(0, Object.values(scores(PRESETS[DEFAULT_PRESET].ids).sum).reduce((a, b) => a + b, 0))}</b> <span data-build-name>Build ${esc(PRESETS[DEFAULT_PRESET].n)}</span><br>L'hexagone grandit à chaque levier ajouté.</figcaption>
</figure>
</div>
</section>

<section class="figs" aria-label="En bref">
<div class="wrap figs-in">
<div><b>0 €</b><span>pour le buff n°1 : <a href="fiche/sleep.html">dormir 7 à 9 h</a></span></div>
<div><b>5 €</b><span>par mois pour le meilleur complément : <a href="fiche/creatine.html">la créatine</a></span></div>
<div><b>${nS}</b><span>leviers indispensables, classés S</span></div>
<div><b>${nD}</b><span>trucs à oublier, classés D</span></div>
</div>
</section>

<section id="tier-list" class="sec">
<div class="wrap">
<div class="sec-head"><h2>La tier list</h2><p>Clique un levier pour ouvrir sa fiche. Une coche = il est dans ton build.</p></div>
${tierBoard("")}
</div>
</section>

<section class="sec stairs-sec" id="commencer">
<div class="wrap">
<div class="sec-head"><h2>Par où commencer</h2><p>Monte les marches dans l'ordre. Les quatre premières font l'essentiel du résultat ; compléments et gadgets ne rattrapent jamais une base qui manque.</p></div>
<ol class="stairs">
${[
  ["Dormir", "7 à 9 h à horaires fixes, chambre froide et noire, lumière du jour le matin, caféine coupée tôt.", ["sleep", "regular", "morning"], "S"],
  ["Arrêter ce qui te détruit", "Tabac, alcool, prises de risque : enlever un gros malus rapporte plus que n'importe quel bonus.", ["smoke", "alcohol", "safety"], "S"],
  ["Bouger", "Musculation 2 à 3 fois par semaine, 150 min de cardio, 7 000 pas par jour.", ["strength", "cardio", "steps"], "A"],
  ["Manger", "Protéines à 1,6 g/kg, aliments bruts, fibres, zéro sucre liquide, tour de taille sous la moitié de ta taille.", ["protein", "food", "waist"], "A"],
  ["Le mental et les autres", "Des relations en vrai, un outil anti-stress, et soigner ce qui doit l'être : apnée, TDAH, anxiété.", ["social", "therapy", "apnea"], "B"],
  ["Prévenir", "Bilan sanguin avec Lp(a), tension, dents, crème solaire, audition, vaccins.", ["blood", "lpa", "hearing"], "B"],
  ["Compléter", "Créatine, vitamine D l'hiver, whey si besoin, oméga-3 si peu de poisson. Le reste est optionnel.", ["creatine", "vitd", "omega3"], "C"],
  ["Gadgets", "Trackers, sauna, lumière rouge : seulement quand tout le reste tourne.", ["tracker", "sauna", "redlight"], "D"],
].map(([h, p, ids, t], i) => `<li class="t-${t}" style="--w:${100 - i * 6}%"><div><h3>${esc(h)}</h3><p>${esc(p)}</p></div><p class="go">${ids.map(id => `<a href="fiche/${id}.html">${esc(by[id].sh)}</a>`).join("")}</p></li>`).join("\n")}
</ol>
</div>
</section>

<section class="sec classes-sec" id="classes">
<div class="wrap">
<div class="sec-head"><h2>Choisis ta classe</h2><p>Cinq builds de départ. Équipe-en un, puis ajuste levier par levier.</p></div>
${classCards("", true)}
</div>
</section>
</main>
${footer("")}`);

// ---------- fiches ----------
const fcard = (x, pre) => `<article class="fcard t-${x.t}" data-id="${x.id}" data-cat="${x.cat}" data-t="${x.t}" data-k="${x.k ? 1 : 0}" data-free="${!x.p && !x.o ? 1 : 0}" data-p="${x.p + x.o / 24}" data-dd="${/^(Aucun|Non |Inconnu|Incertain|Peu |Surtout|Effet|—)/.test(x.dl) ? 9999 : x.dd}" data-m="${x.m}" data-ev="${x.ev}">
<a class="fc-link" href="${pre}fiche/${x.id}.html">
<span class="fc-tier" title="${esc(TIERS[x.t].name)}">${tl(x.t)}</span>
<h3>${esc(x.n)}</h3>
<p class="fc-meta">${esc(CATS[x.cat])}${badges(x)}</p>
<p class="fc-fx">${esc(first(x.fx))}</p>
<dl class="fc-stats"><div><dt>Prix</dt><dd>${esc(x.pl)}</dd></div><div><dt>Effet visible</dt><dd>${esc(x.dl)}</dd></div></dl>
${buffList(x)}
</a>
<button type="button" class="add" data-add="${x.id}" aria-pressed="false">Ajouter au build</button>
</article>`;

out("fiches.html", `${head({ title: `Les ${L.length} fiches : prix, délai, preuves | Buff`, desc: `Toutes les fiches de l'optimisation humaine, filtrables par catégorie, tier, prix et délai : sommeil, sport, nutrition, compléments, mental, prévention, gadgets.`, path: "fiches.html", cls: "page-fiches" })}
${header("", "fiches")}
<main id="main">
<section class="phead t-B">
<div class="wrap"><h1>Toutes les fiches</h1><p>${L.length} leviers, du plus utile au plus inutile. Filtre, cherche, trie, et ajoute ce qui te parle à ton build.</p></div>
</section>
<section class="filters" id="filters" aria-label="Filtres">
<div class="wrap filters-in">
<input id="q" type="search" placeholder="Chercher : créatine, testostérone, concentration, peau…" aria-label="Chercher une fiche" autocomplete="off">
<div class="frow scroll" role="group" aria-label="Catégories"><button type="button" class="pill on" data-cat="all">Tout</button>${Object.entries(CATS).map(([k, v]) => `<button type="button" class="pill" data-cat="${k}">${esc(v)}</button>`).join("")}</div>
<div class="frow">
<span class="tiersel" role="group" aria-label="Tiers">${[...TORDER].map(t => `<button type="button" class="tb t-${t}" data-tier="${t}" aria-pressed="false" aria-label="Tier ${tl(t)} : ${esc(TIERS[t].name)}">${tl(t)}</button>`).join("")}</span>
<label class="ck"><input type="checkbox" id="kOnly"> Méconnus</label>
<label class="ck"><input type="checkbox" id="freeOnly"> Gratuits</label>
<label class="ck"><input type="checkbox" id="mineOnly"> Dans mon build</label>
<select id="sort" aria-label="Trier par"><option value="tier">Trier par tier</option><option value="prix">Trier par prix</option><option value="delai">Trier par délai</option><option value="temps">Trier par temps/jour</option><option value="preuves">Trier par preuves</option></select>
<span id="count" role="status">${L.length} fiches</span>
</div>
</div>
</section>
<section class="sec grid-sec">
<div class="wrap">
<div class="grid" id="grid">
${L.slice().sort(byTier).map(x => fcard(x, "")).join("\n")}
</div>
<p class="none" id="none" hidden>Aucune fiche ne correspond. <button type="button" class="linkbtn" id="reset">Tout afficher</button></p>
</div>
</section>
</main>
${footer("")}`);

// ---------- une page par fiche ----------
const ORDER = L.slice().sort(byTier);
ORDER.forEach((x, i) => {
  const prev = ORDER[(i - 1 + ORDER.length) % ORDER.length], next = ORDER[(i + 1) % ORDER.length];
  const rel = L.filter(y => y.cat === x.cat && y.id !== x.id).sort(byTier);
  const sc = {};
  STATS.forEach((s, j) => (sc[s.k] = Math.max(0, x.b[j]) * 33.4));
  const pre = "../";
  out(`fiche/${x.id}.html`, `${head({ title: `${x.n} : tier ${tl(x.t)}, prix, délai, preuves | Buff`, desc: first(x.fx), path: `fiche/${x.id}.html`, pre, cls: "page-fiche" })}
${header(pre, "fiches")}
<main id="main">
<section class="fhero t-${x.t}">
<div class="wrap fh-in">
<div class="fh-txt">
<p class="crumb"><a href="../fiches.html">Fiches</a> / ${esc(CATS[x.cat])}</p>
<h1>${esc(x.n)}</h1>
<p class="fh-tags"><span class="tag tier">Tier ${tl(x.t)} : ${esc(TIERS[x.t].name.toLowerCase())}</span>${badges(x)}</p>
<p class="fh-lead">${esc(x.fx)}</p>
<button type="button" class="add big" data-add="${x.id}" aria-pressed="false">Ajouter au build</button>
</div>
<div class="fh-letter" aria-hidden="true">${tl(x.t)}</div>
</div>
</section>
<section class="sec">
<div class="wrap fbody">
<div class="fmain">
<h2>Comment faire</h2>
<p>${esc(x.how)}</p>
${x.w ? `<h2>Attention</h2>\n<p class="warn">${esc(x.w)}</p>` : ""}
<h2>Sources</h2>
<p class="src">${x.src && x.src !== "—" ? esc(x.src) : "Pas d'étude de référence solide : c'est justement le problème."}</p>
</div>
<aside class="fside" aria-label="En chiffres">
<dl class="sheet">
<div><dt>Prix</dt><dd>${esc(x.pl)}</dd></div>
<div><dt>Effet visible</dt><dd>${esc(x.dl)}</dd></div>
<div><dt>Temps</dt><dd>${esc(tm(x))}</dd></div>
<div><dt>Preuves</dt><dd>${evDots(x.ev)}</dd></div>
</dl>
<div class="fbuffs">
<h2>Buffs</h2>
${miniRadar(sc, { label: "Les stats que ce levier améliore" })}
${buffList(x)}
<p class="small">Sur 3 par stat, pour quelqu'un qui le fait sérieusement. <a href="../methode.html#stats">Comment on note</a></p>
</div>
</aside>
</div>
</section>
${rel.length ? `<section class="sec rel">
<div class="wrap">
<h2>Aussi dans ${esc(CATS[x.cat])}</h2>
<ul class="tchips">${rel.map(y => `<li><a class="chip t-${y.t}" data-id="${y.id}" href="${y.id}.html"><i>${tl(y.t)}</i> ${esc(y.sh || y.n)}</a></li>`).join("")}</ul>
</div>
</section>` : ""}
<nav class="fnav wrap" aria-label="Fiche précédente et suivante">
<a href="${prev.id}.html" rel="prev"><span>Précédente</span><b>${esc(prev.n)}</b></a>
<a href="${next.id}.html" rel="next"><span>Suivante</span><b>${esc(next.n)}</b></a>
</nav>
</main>
${footer(pre)}`);
});

// ---------- build ----------
out("build.html", `${head({ title: "Mon build : ta fiche de perso | Buff", desc: "Compose ton build d'optimisation : six stats, ton niveau, ta classe, le coût par mois et le temps par jour. Enregistré dans ton navigateur.", path: "build.html", cls: "page-build" })}
${header("", "build")}
<main id="main">
<section class="btop" id="sheet">
<div class="wrap btop-in">
<figure class="hero-art b-art">${heroArt(def)}</figure>
<div class="bpanel">
<p class="hero-pre">Ta fiche de perso</p>
<h1 class="lv"><span>Niveau</span> <b data-lv>0</b></h1>
<p class="bclass">Classe : <b data-class>Recrue</b></p>
<ul class="sbars">
${STATS.map(s => `<li><span class="sn">${esc(s.name)} <small>${s.k}</small></span><span class="sbar"><i data-bar="${s.k}"></i></span><b data-val="${s.k}">0</b></li>`).join("\n")}
</ul>
<dl class="btotals">
<div><dt>Leviers</dt><dd data-tot="n">0</dd></div>
<div><dt>Par mois</dt><dd data-tot="p">0 €</dd></div>
<div><dt>Achats uniques</dt><dd data-tot="o">0 €</dd></div>
<div><dt>Par jour</dt><dd data-tot="m">0 min</dd></div>
</dl>
<p class="debuff" data-debuff hidden></p>
<div class="bact"><button type="button" class="btn ink" id="copy">Copier mon build</button><button type="button" class="btn ghost" id="clear">Vider</button><button type="button" class="btn ghost" id="undo" hidden>Annuler</button></div>
<p id="msg" class="msg" role="status"></p>
<textarea id="fallback" hidden aria-label="Texte du build à copier"></textarea>
</div>
</div>
</section>
<section class="sec">
<div class="wrap">
<div class="sec-head"><h2>Classes de départ</h2><p>Équiper une classe remplace ton build actuel (tu peux annuler).</p></div>
${classCards("", false)}
</div>
</section>
<section class="sec">
<div class="wrap">
<div class="sec-head"><h2>Ton build</h2><p>Les totaux ne comptent pas les courses alimentaires. Ta sélection reste dans ce navigateur, nulle part ailleurs.</p></div>
<div id="blist" class="blist"></div>
</div>
</section>
<section class="sec recos-sec">
<div class="wrap">
<div class="sec-head"><h2>Prochains buffs à débloquer</h2><p>Les leviers les mieux classés qui ne sont pas encore dans ton build, les moins chers d'abord.</p></div>
<div id="recos" class="recos"></div>
</div>
</section>
</main>
${footer("")}`);

// ---------- méthode ----------
const srcs = [...new Set(L.filter(x => x.src && x.src !== "—").map(x => x.id))].map(id => by[id]).sort((a, b) => a.src.localeCompare(b.src, "fr"));
out("methode.html", `${head({ title: "Méthode et sources | Buff", desc: "Comment Buff classe les leviers d'optimisation humaine : tiers, niveaux de preuve, stats, prix et sources scientifiques.", path: "methode.html", cls: "page-methode" })}
${header("", "methode")}
<main id="main">
<section class="phead t-C">
<div class="wrap"><h1>Méthode et sources</h1><p>Comment on classe, ce que veulent dire les tiers, les preuves et les stats, et d'où viennent les chiffres.</p></div>
</section>
<section class="sec">
<div class="wrap">
<div class="sec-head"><h2>Les tiers</h2><p>Le tier combine la taille de l'effet, la solidité des preuves et le rapport effet/prix.</p></div>
<div class="defs">${[...TORDER].map(t => `<div class="def t-${t}"><b>${tl(t)}</b><div><h3>${esc(TIERS[t].name)}</h3><p>${esc(TIERS[t].long)}</p></div></div>`).join("")}</div>
</div>
</section>
<section class="sec" id="stats">
<div class="wrap two">
<div>
<h2>Les six stats</h2>
<p>Chaque levier donne des points dans une ou plusieurs stats, de 1 à 3, quand il est fait sérieusement. Certains cas à part donnent aussi des malus. Ton score par stat monte vite au début puis plafonne : les premiers leviers comptent le plus, comme dans la vraie vie.</p>
<p>Ton niveau est la somme de tous tes points. Ta classe vient de ta stat la plus haute.</p>
</div>
<dl class="statdefs">${STATS.map(s => `<div><dt><b>${s.k}</b> ${esc(s.name)}</dt><dd>${esc(s.d)} Classe : ${esc(CLASSES[s.k])}.</dd></div>`).join("")}</dl>
</div>
</section>
<section class="sec">
<div class="wrap three">
<div><h3>Les preuves</h3><p><b>Fortes</b> : méta-analyses d'essais randomisés concordantes. <b>Modérées</b> : quelques bons essais ou de grosses études cohérentes. <b>Faibles</b> : petits essais ou études d'observation. <b>Très faibles</b> : animaux, anecdotes, mécanisme théorique.</p></div>
<div><h3>Prix, délai, temps</h3><p>Prix indicatifs en France (${SITE.updated}) pour des produits de qualité correcte. Le délai, c'est le temps avant de sentir ou de mesurer un effet si tu es régulier. Le temps par jour est une moyenne : 3 h de muscu par semaine font environ 25 min par jour.</p></div>
<div><h3>Ce qu'on ne fait pas</h3><p>Pas de pub, pas de lien affilié, pas de marque recommandée. Pas de dosage pour les produits illégaux. Quand une étude est petite ou financée par le fabricant, la fiche le dit.</p></div>
</div>
</section>
<section class="sec">
<div class="wrap">
<div class="sec-head"><h2>Toutes les sources</h2><p>La référence principale de chaque fiche, par ordre alphabétique.</p></div>
<ul class="biblio">${srcs.map(x => `<li><span>${esc(x.src)}</span><a href="fiche/${x.id}.html">${esc(x.n)}</a></li>`).join("")}</ul>
</div>
</section>
</main>
${footer("")}`);

// ---------- 404 ----------
out("404.html", `${head({ title: "Page introuvable | Buff", desc: "Cette page n'existe pas.", path: "404.html", pre: "/buff/", cls: "page-404" })}
${header("/buff/")}
<main id="main" class="nf">
<div class="wrap"><p class="nf-big">404</p><h1>Ce levier n'existe pas</h1><p>Même pas en tier D. Retourne à la <a href="/buff/">tier list</a> ou parcours <a href="/buff/fiches.html">toutes les fiches</a>.</p></div>
</main>
${footer("/buff/")}`);

out("assets/data.js", DATA);

// ---------- SEO ----------
const urls = ["", "fiches.html", "build.html", "methode.html", ...L.map(x => `fiche/${x.id}.html`)];
out("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE.base}${u}</loc></url>`).join("\n")}\n</urlset>\n`);
out("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${SITE.base}sitemap.xml\n`);
out(".nojekyll", "");

console.log(`OK : ${L.length} fiches, ${urls.length} pages`);
