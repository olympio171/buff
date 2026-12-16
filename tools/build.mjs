// Génère tout le site statique à partir de src/levers.json et src/meta.mjs.
// Usage : node tools/build.mjs
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import crypto from "crypto";
import { SITE, TIERS, TORDER, tl, CATS, EV, FL, STATS, CLASSES, PRESETS, DEFAULT_PRESET } from "../src/meta.mjs";
import { signs, rosace, miniRose, favicon, GLASS } from "./art.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const L = JSON.parse(fs.readFileSync(path.join(ROOT, "src/levers.json"), "utf8"));
const by = Object.fromEntries(L.map(x => [x.id, x]));
const VIE = JSON.parse(fs.readFileSync(path.join(ROOT, "src/vie.json"), "utf8"));      // points et yeux des tableaux animés (tools/images/vie.py)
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
// al : mots en plus pour la recherche. si : levier pour un cas précis (badge « Si… ») ou sur ordonnance, jamais proposé d'office dans Mon build
const lite = L.map(({ id, n, sh, t, cat, p, o, m, pl, dl, fx, how, b, ev, al, if: c, fl }) => ({ id, n, sh, t, cat, p, o, m, pl, dl, fx, how, b, ev, al, si: c || fl ? 1 : undefined }));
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

// Une plume blanche par point gagné, une noire par point perdu. Même rendu que dans assets/app.js
const plumes = x => {
  const items = x.b.map((v, i) => [v, STATS[i].name]).filter(([v]) => v).sort((a, b) => b[0] - a[0]);
  if (!items.length) return `<p class="plumes vide">Aucune plume gagnée</p>`;
  return `<ul class="plumes">${items.map(([v, n]) => `<li>${esc(n)} <i class="pl${v < 0 ? " n" : ""}" style="--n:${Math.abs(v)}" role="img" aria-label="${v > 0 ? "+" : "−"}${Math.abs(v)}"></i></li>`).join("")}</ul>`;
};
const halo = (t, pre, cls = "") => `<span class="halo t-${t}${cls}"><svg aria-hidden="true"><use href="${pre}assets/signes.svg#${t}"/></svg><b>${tl(t)}</b></span>`;
const evDots = e => `${EV[e]} <span class="dots" aria-hidden="true">${[1, 2, 3, 4].map(i => `<i${i <= e ? ' class="f"' : ""}></i>`).join("")}</span>`;
const badges = x => [
  x.k ? `<span class="tag">Méconnu</span>` : "",
  x.if ? `<span class="tag">${esc(x.if)}</span>` : "",
  x.fl ? `<span class="tag w">${esc(FL[x.fl])}</span>` : "",
].join("");
// L'adresse change avec le contenu : une nouvelle peinture s'affiche tout de suite, sans attendre le cache du navigateur.
const img = name => `assets/img/${name}.webp?v=${ver(`assets/img/${name}.webp`)}`;
const pic = (pre, name, alt, { tall = false, eager = false } = {}) => `<picture>${tall ? `<source media="(max-width:860px) and (orientation:portrait)" srcset="${pre}${img(name + "-p")}">` : ""}<img src="${pre}${img(name)}" alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}></picture>`;

// Les animations (assets/vie.js) : les tableaux animés de la page, l'empreinte de leurs couches et la force du vent (0 = air calme).
const vie = (pre, noms) => {
  const scenes = Object.fromEntries(noms.map(n => [n, VIE[n]])), v = {};
  for (const f of ["plumes", ...noms.flatMap(n => [n + "-fond", n + "-carte"])]) v[`vie/${f}.webp`] = ver(`assets/img/vie/${f}.webp`);
  return `<script>window.VIE=${JSON.stringify({ base: `${pre}assets/img/`, vent: 1, densite: noms.length ? 1 : .6, v, scenes })}</script>
<script src="${pre}assets/vie.js?v=${ver("assets/vie.js")}"></script>`;
};

// ---------- gabarits communs ----------
const FONTS = "https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400..600;1,400..600&family=Grenze+Gotisch:wght@400..600&display=swap";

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
<meta property="og:image" content="${SITE.base}assets/og.jpg?v=${ver("assets/og.jpg")}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#14110f">
<link rel="icon" href="${pre}assets/favicon.svg?v=2" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONTS}">
<link rel="stylesheet" href="${pre}assets/style.css?v=${ver("assets/style.css")}">
<link rel="stylesheet" href="${pre}assets/vie.css?v=${ver("assets/vie.css")}">
</head>
<body class="${cls}">
<a class="skip" href="#main">Aller au contenu</a>`;
}

function header(pre, active = "", home = false) {
  const a = (href, label, key) => `<a href="${pre}${href}"${active === key ? ' aria-current="page"' : ""}>${label}</a>`;
  return `<header class="top${home ? " ciel-clair" : ""}"><div class="wrap top-in">
<a class="logo" href="${pre || "./"}" aria-label="Buff, accueil">Buff</a>
<nav class="menu" aria-label="Navigation principale">
${a(home ? "#tier-list" : "index.html#tier-list", "Tier list", "tiers")}
${a("fiches.html", "Fiches", "fiches")}
${a("build.html", `Mon build <b data-count>0</b>`, "build")}
${a("methode.html", "Méthode", "methode")}
</nav>
</div></header>`;
}

function footer(pre, tableaux = []) {
  return `<footer class="foot">
<div class="wrap foot-in">
<div>
<h2>Pas un avis médical</h2>
<p>Si tu prends un traitement, as une maladie chronique, es enceinte ou as moins de 18 ans, demande à ton médecin ou à ton pharmacien avant tout complément. Un bilan sanguin vaut mieux que des suppositions.</p>
</div>
<div>
<h2>Numéros utiles</h2>
<p>Urgences : <b>15</b> ou <b>112</b><br>Souffrance psychique, idées suicidaires : <b>3114</b>, gratuit, 24 h/24<br>Arrêter de fumer : Tabac Info Service, <b>39 89</b></p>
</div>
<div>
<h2>Le site</h2>
<ul><li><a href="${pre || "./"}">Accueil</a></li><li><a href="${pre}fiches.html">Toutes les fiches</a></li><li><a href="${pre}build.html">Mon build</a></li><li><a href="${pre}methode.html">Méthode et sources</a></li><li><button type="button" class="linkbtn" data-fige hidden>Figer les animations</button></li></ul>
</div>
</div>
<p class="wrap foot-fin">Zéro pub, zéro lien affilié, zéro cookie. Mis à jour en ${SITE.updated}.</p>
</footer>
<script src="${pre}assets/data.js?v=${crypto.createHash("sha1").update(DATA).digest("hex").slice(0, 8)}"></script>
<script src="${pre}assets/app.js?v=${ver("assets/app.js")}"></script>
${vie(pre, tableaux)}
</body>
</html>`;
}

const TILT = [-3, 2.4, -1.6, 3.4, -2.2, 4], DROP = [0, 7, -3, 10, 3, 12];
// Vitrail : bords penchés, teinte et reflet de chaque verre (toujours les mêmes d'une construction à l'autre).
const verres = (n, seed) => {
  let s = seed;
  const g = () => (s = (s * 16807) % 2147483647) / 2147483647, v = () => +(g() * 2 - 1).toFixed(2), bords = Array.from({ length: n + 1 }, v);
  return Array.from({ length: n }, (_, i) => `--a:${bords[i]};--b:${bords[i + 1]};--l:${v()};--px:${Math.round(g() * 100)}%`);
};
const names = (t, pre) => `<ul class="lvs">${L.filter(x => x.t === t).sort((a, b) => b.ev - a.ev || a.p - b.p).map((x, i, A) => `<li style="${verres(A.length, t.charCodeAt(0) * 997)[i]}${t === "D" ? `;--r:${TILT[i % 6]}deg;--y:${DROP[i % 6]}px` : ""}"><a class="lv" data-id="${x.id}" href="${pre}fiche/${x.id}.html" title="${esc(x.n)}">${esc(x.sh || x.n)}</a></li>`).join("")}</ul>`;
const choir = t => `<div class="choeur t-${t}"><div class="sceau">${halo(t, "")}<div><h3>${esc(TIERS[t].choir)}</h3><p>${esc(TIERS[t].word)}</p></div></div>${names(t, "")}</div>`;

function classCards(pre, goToBuild) {
  return `<div class="poly">${PRESETS.map((P, i) => {
    const { sc } = scores(P.ids);
    const p = P.ids.reduce((s, id) => s + by[id].p, 0);
    const top = STATS.slice().sort((a, b) => sc[b.k] - sc[a.k])[0];
    return `<article class="volet" data-preset-card="${i}">
${miniRose(STATS, sc, `Rosace de la classe ${P.n}`)}
<h3>${esc(P.n)}</h3>
<p>${esc(P.d)}</p>
<dl><div><dt>Leviers</dt><dd>${P.ids.length}</dd></div><div><dt>Par mois</dt><dd>${eur(p)}</dd></div><div><dt>Point fort</dt><dd>${esc(top.name)}</dd></div></dl>
<button type="button" class="btn" data-preset="${i}"${goToBuild ? ` data-then="${pre}build.html"` : ""}>Équiper ce build</button>
</article>`;
  }).join("")}</div>`;
}

// Rosace + chiffres, sur l'accueil et sur la page « Mon build »
const noms = sc => `<ul class="noms">${STATS.map((s, i) => `<li><i style="--c:${GLASS[i]}"></i>${esc(s.name)}<b data-val="${s.k}">${sc[s.k]}</b></li>`).join("")}</ul>`;

// Apostrophes typographiques et espaces insécables dans le texte visible (jamais dans les balises, scripts ou styles).
const typo = html => html.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>)/)
  .map((s, i) => i % 2 ? s : s.replace(/(\p{L})(?:'|&#39;)(?=[\p{L}\d«])/gu, "$1’").replace(/ (?=[:;?!»%€])/g, "\u00a0").replace(/« /g, "«\u00a0")).join("");
const out = (rel, html) => {
  const f = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, rel.endsWith(".html") ? typo(html) : html);
};

// ---------- accueil ----------
const DEF = PRESETS[DEFAULT_PRESET], def = scores(DEF.ids).sc;
const defLevel = Object.values(scores(DEF.ids).sum).reduce((a, b) => a + b, 0);
const nS = L.filter(x => x.t === "S").length, nD = L.filter(x => x.t === "D").length;
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

out("index.html", `${head({ title: "Buff : la tier list de l'optimisation humaine", desc: `${L.length} leviers pour ton corps et ton cerveau classés de S à D selon leur effet réel, avec le prix, le délai, le temps nécessaire et la solidité des preuves.`, cls: "home" })}
${header("", "", true)}
<main id="main">
<section class="ciel">
${pic("", "ciel", "Un séraphin sans visage : masque d'or couronné, six ailes blanches couvertes d'yeux, dans une trouée de nuages dorés", { tall: true, eager: true })}
<div class="titre wrap">
<h1>La tier list de l'optimisation humaine</h1>
<p>${L.length} leviers pour ton corps et ton cerveau : ce qui t'élève vraiment, ce que ça coûte, en combien de temps. Et tout en bas, ce qui promet le ciel et ne donne rien.</p>
<p class="cta"><a class="btn" href="#tier-list">Descendre la tier list</a><a class="btn creux" href="build.html">Voir mon build</a></p>
</div>
</section>

<section class="desc" id="tier-list">
<div class="wrap">
<div class="tete"><h2>Du plus haut des cieux jusqu'à la chute</h2>
<p>${nS} leviers indispensables tout en haut, ${nD} à oublier tout en bas. Le plus puissant est gratuit : <a href="fiche/sleep.html">dormir 7 à 9 h</a>. Le meilleur complément coûte 5 € par mois : <a href="fiche/creatine.html">la créatine</a>. Clique un morceau de vitrail pour ouvrir sa fiche ; ceux de ton build s'allument et portent une plume.</p></div>
${[..."SABC"].map(choir).join("\n")}
</div>
</section>

<section class="scene chute t-D">
${pic("", "chute", "L'ange déchu tombe la tête en bas, ailes noires, auréole brisée ; son masque d'or éclate et découvre un visage humain", { tall: true })}
<div class="wrap"><div class="txt">
<h2>Les déchus</h2>
<p>Tier D, inutile. Ils promettaient le paradis : pas d'effet démontré, souvent du marketing, parfois des risques.</p>
${names("D", "")}
</div></div>
</section>

<section class="scene fruit t-X">
${pic("", "eclipse", "Lucifer, mi-ange mi-démon, une moitié du corps noircie et fissurée de braise, tend une pomme d'or devant une éclipse", { tall: true })}
<div class="wrap"><div class="txt">
<h2>Le fruit défendu</h2>
<p>Tier Spé, à part : médicaments, produits illégaux ou risqués. La question n'est pas « est-ce que ça marche » mais « dans quel cadre médical ».</p>
${names("X", "")}
</div></div>
</section>

<section class="remonter" id="commencer">
<div class="wrap">
<div class="tete"><h2>Par où commencer pour remonter</h2><p>Huit barreaux, à prendre dans l'ordre. Les quatre premiers font l'essentiel du résultat ; compléments et gadgets ne rattrapent jamais une base qui manque.</p></div>
<ol class="echelle">
${[
  ["Dormir", "7 à 9 h à horaires fixes, chambre froide et noire, lumière du jour le matin, caféine coupée tôt.", ["sleep", "regular", "morning"]],
  ["Arrêter ce qui te détruit", "Tabac, alcool, prises de risque : enlever un gros malus rapporte plus que n'importe quel bonus.", ["smoke", "alcohol", "safety"]],
  ["Bouger", "Musculation 2 à 3 fois par semaine, 150 min de cardio, 7 000 pas par jour.", ["strength", "cardio", "steps"]],
  ["Manger", "Protéines à 1,6 g/kg, aliments bruts, fibres, zéro sucre liquide, tour de taille sous la moitié de ta taille.", ["protein", "food", "waist"]],
  ["Le mental et les autres", "Des relations en vrai, un outil anti-stress, et soigner ce qui doit l'être : apnée, TDAH, anxiété.", ["social", "therapy", "apnea"]],
  ["Prévenir", "Bilan sanguin avec Lp(a), tension, dents, crème solaire, audition, vaccins.", ["blood", "lpa", "hearing"]],
  ["Compléter", "Créatine, vitamine D l'hiver, whey si besoin, oméga-3 si peu de poisson. Le reste est optionnel.", ["creatine", "vitd", "omega3"]],
  ["Gadgets", "Trackers, sauna, lumière rouge : seulement quand tout le reste tourne.", ["tracker", "sauna", "redlight"]],
].map(([h, p, ids], i) => `<li><span class="num" aria-hidden="true">${ROMAN[i]}</span><div><h3>${esc(h)}</h3><p>${esc(p)}</p></div><p class="go">${ids.map(id => `<a class="lv" data-id="${id}" href="fiche/${id}.html">${esc(by[id].sh)}</a>`).join("")}</p></li>`).join("\n")}
</ol>
</div>
</section>

<section class="classes" id="classes">
<div class="wrap">
<div class="tete"><h2>Choisis ta classe</h2><p>Cinq builds de départ. Équipe-en un, puis ajuste levier par levier.</p></div>
${classCards("", true)}
</div>
</section>

<section class="build">
<div class="wrap build-in">
${rosace(STATS, def)}
<div>
<h2>Six stats, six pétales de lumière</h2>
<p>Un séraphin a six ailes, ton build a six stats. Chaque levier ajouté allume un morceau du vitrail ; quand la rosace est pleine, tu es au sommet.</p>
${noms(def)}
<dl class="faits"><div><dt>Niveau</dt><dd data-lv>${defLevel}</dd></div><div><dt>Leviers</dt><dd data-tot="n">${DEF.ids.length}</dd></div><div><dt>Par mois</dt><dd data-tot="p">${eur(DEF.ids.reduce((s, id) => s + by[id].p, 0))}</dd></div></dl>
<p class="cta"><a class="btn" href="build.html">Ouvrir mon build</a></p>
</div>
</div>
</section>
</main>
${footer("", ["ciel", "ciel-p", "chute", "chute-p", "eclipse", "eclipse-p"])}`);

// ---------- fiches ----------
const fcard = (x, pre) => `<article class="niche t-${x.t}" data-id="${x.id}" data-cat="${x.cat}" data-t="${x.t}" data-k="${x.k ? 1 : 0}" data-free="${!x.p && !x.o ? 1 : 0}" data-p="${x.p + x.o / 24}" data-dd="${/^(Aucun|Non |Inconnu|Incertain|Peu |Surtout|Effet|—)/.test(x.dl) ? 9999 : x.dd}" data-m="${x.m}" data-ev="${x.ev}">
<a class="n-link" href="${pre}fiche/${x.id}.html">
${halo(x.t, pre)}
<h3>${esc(x.n)}</h3>
<p class="n-cat">${esc(CATS[x.cat])}</p>
<p class="n-fx">${esc(first(x.fx))}</p>
<p class="tags">${badges(x)}</p>
<dl><div><dt>Prix</dt><dd>${esc(x.pl)}</dd></div><div><dt>Avant l'effet</dt><dd>${esc(x.dl)}</dd></div></dl>
${plumes(x)}
</a>
<button type="button" class="add" data-add="${x.id}" aria-pressed="false">Ajouter au build</button>
</article>`;

out("fiches.html", `${head({ title: `Les ${L.length} fiches : prix, délai, preuves | Buff`, desc: `Toutes les fiches de l'optimisation humaine, filtrables par catégorie, tier, prix et délai : sommeil, sport, nutrition, compléments, mental, apparence, sexe et hormones, prévention, gadgets.`, path: "fiches.html", cls: "page-fiches" })}
${header("", "fiches")}
<main id="main">
<section class="phead haut">
${pic("", "aile", "Le masque d'or du séraphin et une immense aile blanche où s'ouvrent des yeux", { eager: true })}
<div class="wrap"><h1>Toutes les fiches</h1><p>${L.length} leviers, du plus utile au plus inutile. Filtre, cherche, trie, et ajoute ce qui te parle à ton build.</p></div>
</section>
<section class="filters" id="filters" aria-label="Filtres">
<div class="wrap filters-in">
<div class="frow cats" role="group" aria-label="Catégories"><button type="button" class="pill on" data-cat="all">Tout</button>${Object.entries(CATS).map(([k, v]) => `<button type="button" class="pill" data-cat="${k}">${esc(v)}</button>`).join("")}</div>
<input id="q" type="search" placeholder="Chercher : créatine, testostérone, concentration, peau…" aria-label="Chercher une fiche" autocomplete="off">
<div class="frow">
<span class="tiersel" role="group" aria-label="Tiers">${[...TORDER].map(t => `<button type="button" class="tb t-${t}" data-tier="${t}" aria-pressed="false" aria-label="Tier ${tl(t)} : ${esc(TIERS[t].name)}">${halo(t, "")}</button>`).join("")}</span>
<label class="ck"><input type="checkbox" id="kOnly"> Méconnus</label>
<label class="ck"><input type="checkbox" id="freeOnly"> Gratuits</label>
<label class="ck"><input type="checkbox" id="mineOnly"> Dans mon build</label>
<select id="sort" aria-label="Trier par"><option value="tier">Trier par tier</option><option value="prix">Trier par prix</option><option value="delai">Trier par délai</option><option value="temps">Trier par temps/jour</option><option value="preuves">Trier par preuves</option></select>
<span id="count" role="status">${L.length} fiches</span>
</div>
</div>
</section>
<section class="grid-sec">
<div class="wrap">
<div class="grid" id="grid">
${L.slice().sort(byTier).map(x => fcard(x, "")).join("\n")}
</div>
<p class="none" id="none" hidden>Aucune fiche ne correspond. <button type="button" class="linkbtn" id="reset">Tout afficher</button></p>
</div>
</section>
</main>
${footer("", ["aile"])}`);

// ---------- une page par fiche ----------
const ORDER = L.slice().sort(byTier);
ORDER.forEach((x, i) => {
  const prev = ORDER[(i - 1 + ORDER.length) % ORDER.length], next = ORDER[(i + 1) % ORDER.length];
  const rel = L.filter(y => y.cat === x.cat && y.id !== x.id).sort(byTier);
  const pre = "../";
  const sky = { S: "ciel-or", A: "ciel-or", B: "ciel-argent", C: "ciel-argent", D: "ciel-nuit", X: "ciel-nuit" }[x.t];
  out(`fiche/${x.id}.html`, `${head({ title: `${x.n} : tier ${tl(x.t)}, prix, délai, preuves | Buff`, desc: first(x.fx), path: `fiche/${x.id}.html`, pre, cls: "page-fiche" })}
${header(pre, "fiches")}
<main id="main">
<section class="autel t-${x.t}">
${pic(pre, sky, "", { eager: true })}
<div class="wrap">
<p class="crumb"><a href="../fiches.html">Fiches</a> / <a href="../fiches.html#cat=${x.cat}">${esc(CATS[x.cat])}</a></p>
<div class="ret">
<dl class="pan l"><div><dt>Le prix</dt><dd>${esc(x.pl)}</dd></div><div><dt>Le temps</dt><dd>${esc(tm(x))}</dd></div></dl>
<div class="pan c">
${halo(x.t, pre)}
<h1>${esc(x.n)}</h1>
<p class="tags"><span class="tag tier">Tier ${tl(x.t)}, ${esc(TIERS[x.t].name.toLowerCase())}</span>${badges(x)}</p>
${plumes(x)}
<button type="button" class="add big" data-add="${x.id}" aria-pressed="false">Ajouter au build</button>
</div>
<dl class="pan r"><div><dt>Avant l'effet</dt><dd>${esc(x.dl)}</dd></div><div><dt>Les preuves</dt><dd>${evDots(x.ev)}</dd></div></dl>
<div class="pre">
<div><h2>Ce que ça fait</h2><p>${esc(x.fx)}</p></div>
<div><h2>Comment faire</h2><p>${esc(x.how)}</p></div>
${x.w ? `<div class="warn"><h2>Attention</h2><p>${esc(x.w)}</p></div>` : ""}
<div${x.w ? "" : ' class="plein"'}><h2>Source</h2><p class="src">${x.src && x.src !== "—" ? esc(x.src) : "Pas d'étude de référence solide : c'est justement le problème."}</p></div>
</div>
</div>
<p class="note">Une plume blanche = un point gagné, sur 3 par stat, pour quelqu'un qui le fait sérieusement. Une plume noire = un point perdu. <a href="../methode.html#stats">Comment on note</a></p>
</div>
</section>
${rel.length ? `<section class="rel">
<div class="wrap">
<h2>Aussi dans ${esc(CATS[x.cat])}</h2>
<ul class="lvs">${rel.map((y, i) => `<li class="t-${y.t}" style="${verres(rel.length, 4999 + x.id.length * 131)[i]}"><a class="lv" data-id="${y.id}" href="${y.id}.html"><i>${tl(y.t)}</i> ${esc(y.sh || y.n)}</a></li>`).join("")}</ul>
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
<section class="build haut" id="sheet">
<div class="wrap build-in">
${rosace(STATS, def)}
<div class="bpanel">
<h1>Mon build, niveau <span data-lv>${defLevel}</span></h1>
<p class="bclass">Classe : <b data-class>Recrue</b></p>
${noms(def)}
<dl class="faits quatre">
<div><dt>Leviers</dt><dd data-tot="n">0</dd></div>
<div><dt>Par mois</dt><dd data-tot="p">0 €</dd></div>
<div><dt>Achats uniques</dt><dd data-tot="o">0 €</dd></div>
<div><dt>Par jour</dt><dd data-tot="m">0 min</dd></div>
</dl>
<p class="debuff" data-debuff hidden></p>
<div class="cta"><button type="button" class="btn" id="copy">Copier mon build</button><button type="button" class="btn creux" id="clear">Vider</button><button type="button" class="btn creux" id="undo" hidden>Annuler</button></div>
<p id="msg" class="msg" role="status"></p>
<textarea id="fallback" hidden aria-label="Texte du build à copier"></textarea>
</div>
</div>
</section>
<section class="classes">
<div class="wrap">
<div class="tete"><h2>Classes de départ</h2><p>Équiper une classe remplace ton build actuel (tu peux annuler).</p></div>
${classCards("", false)}
</div>
</section>
<section class="sec">
<div class="wrap">
<div class="tete"><h2>Dans ton build</h2><p>Les totaux ne comptent pas les courses alimentaires. Ta sélection reste dans ce navigateur, nulle part ailleurs.</p></div>
<div id="blist" class="blist"></div>
</div>
</section>
<section class="sec recos-sec">
<div class="wrap">
<div class="tete"><h2>Prochains buffs à débloquer</h2><p>Les leviers les mieux classés qui ne sont pas encore dans ton build, les moins chers d'abord.</p></div>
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
<section class="phead haut">
${pic("", "ciel-argent", "", { eager: true })}
<div class="wrap"><h1>Méthode et sources</h1><p>Comment on classe, ce que veulent dire les tiers, les preuves et les stats, et d'où viennent les chiffres.</p></div>
</section>
<section class="sec">
<div class="wrap">
<div class="tete"><h2>Les tiers</h2><p>Le tier combine la taille de l'effet, la solidité des preuves et le rapport effet/prix. Plus l'auréole rayonne, plus le levier compte.</p></div>
<div class="defs">${[...TORDER].map(t => `<div class="def t-${t}">${halo(t, "")}<div><h3>${esc(TIERS[t].choir)} : ${esc(TIERS[t].name.toLowerCase())}</h3><p>${esc(TIERS[t].long)}</p></div></div>`).join("")}</div>
</div>
</section>
<section class="sec" id="stats">
<div class="wrap two">
<div>
<h2>Les six stats</h2>
<p>Chaque levier donne des points dans une ou plusieurs stats, de 1 à 3, quand il est fait sérieusement : ce sont les plumes blanches des fiches. Certains cas à part en retirent : les plumes noires. Ton score par stat monte vite au début puis plafonne : les premiers leviers comptent le plus, comme dans la vraie vie.</p>
<p>Ton niveau est la somme de tous tes points. Ta classe vient de ta stat la plus haute.</p>
</div>
<dl class="statdefs">${STATS.map((s, i) => `<div><dt><i style="--c:${GLASS[i]}"></i>${esc(s.name)}</dt><dd>${esc(s.d)} Classe : ${esc(CLASSES[s.k])}.</dd></div>`).join("")}</dl>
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
<div class="tete"><h2>Toutes les sources</h2><p>La référence principale de chaque fiche, par ordre alphabétique.</p></div>
<ul class="biblio">${srcs.map(x => `<li><span>${esc(x.src)}</span><a href="fiche/${x.id}.html">${esc(x.n)}</a></li>`).join("")}</ul>
</div>
</section>
</main>
${footer("")}`);

// ---------- 404 ----------
out("404.html", `${head({ title: "Page introuvable | Buff", desc: "Cette page n'existe pas.", path: "404.html", pre: "/buff/", cls: "page-404" })}
${header("/buff/")}
<main id="main">
<section class="scene chute perdu">
${pic("/buff/", "chute", "L'ange déchu tombe la tête en bas, ailes noires, auréole brisée", { tall: true, eager: true })}
<div class="wrap"><div class="txt"><h1>Cette page est tombée du ciel</h1><p>Erreur 404 : ce levier n'existe pas, même pas en tier D. Remonte à la <a href="/buff/">tier list</a> ou parcours <a href="/buff/fiches.html">toutes les fiches</a>.</p></div></div>
</section>
</main>
${footer("/buff/", ["chute", "chute-p"])}`);

out("assets/data.js", DATA);
out("assets/signes.svg", signs());
out("assets/favicon.svg", favicon());

// ---------- SEO ----------
const urls = ["", "fiches.html", "build.html", "methode.html", ...L.map(x => `fiche/${x.id}.html`)];
out("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE.base}${u}</loc></url>`).join("\n")}\n</urlset>\n`);
out("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${SITE.base}sitemap.xml\n`);
out(".nojekyll", "");

console.log(`OK : ${L.length} fiches, ${urls.length} pages`);
