// Génère l'illustration : un corps humain façon planche anatomique sérigraphiée,
// posé dans l'hexagone des stats. Tout est calculé ici, au moment du build.

const R2 = n => Math.round(n * 10) / 10;

// Courbe lisse (Catmull-Rom → Bézier) passant par tous les points.
function smooth(pts, closed = false) {
  const p = closed ? [pts[pts.length - 1], ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts[pts.length - 1]];
  let d = `M${R2(p[1][0])} ${R2(p[1][1])}`;
  for (let i = 1; i < p.length - 2; i++) {
    const [p0, p1, p2, p3] = [p[i - 1], p[i], p[i + 1], p[i + 2]];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${R2(c1[0])} ${R2(c1[1])} ${R2(c2[0])} ${R2(c2[1])} ${R2(p2[0])} ${R2(p2[1])}`;
  }
  return closed ? d + "Z" : d;
}
const mir = pts => pts.map(([x, y]) => [400 - x, y]);

// Demi-silhouette droite (axe x = 200), du cou à l'entrejambe.
const RIGHT = [
  [216, 104], [219, 130], [246, 140], [278, 148], [297, 160], [307, 184], [309, 214],
  [308, 250], [309, 286], [312, 318], [318, 354], [323, 392], [325, 422],
  [332, 448], [335, 474], [327, 496], [313, 492], [308, 466], [306, 430],
  [300, 390], [293, 350], [290, 316], [286, 274], [279, 240], [267, 218],
  [263, 246], [259, 284], [249, 320], [246, 346], [254, 376], [263, 408],
  [266, 444], [261, 492], [252, 536], [247, 562], [249, 588], [256, 622], [252, 666],
  [241, 704], [240, 726], [252, 744], [256, 758], [240, 766], [216, 764],
  [212, 736], [213, 704], [215, 664], [212, 620], [210, 582], [212, 550],
  [210, 506], [206, 466], [200, 450]
];
const OUT = [...RIGHT, ...mir(RIGHT).reverse().slice(1)];

const sym = (d1, d2) => [d1, d2];
// Lignes anatomiques (côté droit, puis miroir).
const LINES_R = [
  [[206, 146], [238, 150], [272, 154]],                 // clavicule
  [[202, 230], [230, 240], [252, 232], [262, 214]],     // pectoral
  [[281, 164], [293, 200], [289, 228]],                 // deltoïde
  [[285, 238], [296, 264], [293, 298]],                 // biceps
  [[305, 356], [311, 394]],                             // avant-bras
  [[214, 262], [228, 260]],                             // abdos
  [[214, 290], [228, 289]],
  [[214, 318], [226, 318]],
  [[244, 352], [230, 392], [208, 424]],                 // pli de l'aine
  [[254, 440], [242, 486], [234, 540]],                 // quadriceps
  [[236, 600], [245, 634], [238, 676]]                  // mollet
];
const LINES = LINES_R.flatMap(l => [l, mir(l)]).concat([[[200, 236], [200, 344]]]);

// Organes qui « s'allument » selon les stats.
const BRAIN = smooth([[200, 30], [220, 33], [232, 46], [232, 62], [222, 74], [204, 76], [196, 76], [178, 74], [168, 62], [168, 46], [180, 33]], true);
const BRAIN_GYRI = ["M184 44 Q192 50 186 58", "M200 34 Q196 48 202 62 Q206 70 200 76", "M216 44 Q208 52 214 60", "M176 60 Q184 64 190 70", "M224 60 Q216 64 210 70"];
const HEART = smooth([[214, 196], [226, 188], [236, 194], [236, 208], [226, 226], [212, 238], [204, 226], [200, 210], [204, 198]], true);
const GUT = "M184 352 Q184 338 200 338 Q216 338 216 352 Q216 366 200 366 Q190 366 190 356 Q190 348 200 348 Q208 348 208 356";

export function figure(sc = {}) {
  const lines = LINES.map(l => `<path d="${smooth(l)}"/>`).join("");
  const o = k => R2(0.08 + 0.92 * Math.min(1, (sc[k] || 0) / 100));
  return `<g class="fig">
<ellipse class="fig-shadow" cx="200" cy="772" rx="92" ry="12"/>
<path class="fig-body" d="${smooth(OUT, true)}"/>
<ellipse class="fig-body" cx="200" cy="62" rx="38" ry="47"/>
<path class="fig-hatch" d="${smooth(OUT, true)}"/>
<ellipse class="fig-hatch" cx="200" cy="62" rx="38" ry="47"/>
<g class="fig-lines">${lines}</g>
<path class="org" data-org="CER" style="fill-opacity:${o("CER")}" d="${BRAIN}"/>
<g class="fig-lines thin">${BRAIN_GYRI.map(d => `<path d="${d}"/>`).join("")}</g>
<path class="org" data-org="END" style="fill-opacity:${o("END")}" d="${HEART}"/>
<path class="org" data-org="ENE" style="fill-opacity:${o("ENE")}" d="${GUT}"/>
</g>`;
}

// Hexagone des stats : 6 axes, pointe en haut.
export const AX = ["CER", "MEN", "ENE", "LON", "END", "FOR"];
const corner = (cx, cy, r, i, k) => {
  const a = (-90 + i * 60) * Math.PI / 180;
  return [R2(cx + Math.cos(a) * r * k), R2(cy + Math.sin(a) * r * k)];
};
export const polyPoints = (sc, cx, cy, r) => AX.map((s, i) => corner(cx, cy, r, i, Math.max(0.04, Math.min(1, (sc[s] || 0) / 100))).join(",")).join(" ");

export function radar(sc = {}, { cx = 450, cy = 480, r = 350 } = {}) {
  const ring = k => AX.map((_, i) => corner(cx, cy, r, i, k).join(",")).join(" ");
  const rings = [0.25, 0.5, 0.75, 1].map(k => `<polygon class="rd-ring${k === 1 ? " outer" : ""}" points="${ring(k)}"/>`).join("");
  const axes = AX.map((_, i) => { const [x, y] = corner(cx, cy, r, i, 1); return `<line class="rd-axis" x1="${cx}" y1="${cy}" x2="${x}" y2="${y}"/>`; }).join("");
  const labels = AX.map((s, i) => {
    const [x, y] = corner(cx, cy, r, i, 1.07);
    const side = Math.abs(x - cx) < 5 ? 0 : x > cx ? 1 : -1;
    const anchor = side === 0 ? "middle" : side > 0 ? "start" : "end";
    const top = y < cy - r * 0.9, bot = y > cy + r * 0.9;
    const yn = top ? y - 110 : bot ? y + 14 : y - 36;
    return `<g class="rd-label"><text x="${x}" y="${yn + 26}" text-anchor="${anchor}" class="rd-name">${s}</text><text x="${x}" y="${yn + 86}" text-anchor="${anchor}" class="rd-val" data-val="${s}">${sc[s] || 0}</text></g>`;
  }).join("");
  return `<g class="rd">${rings}${axes}<polygon class="rd-poly" data-poly="${cx},${cy},${r}" points="${polyPoints(sc, cx, cy, r)}"/></g><g class="rd-labels">${labels}</g>`;
}

export function heroArt(sc = {}, { cls = "" } = {}) {
  return `<svg class="art ${cls}" viewBox="0 0 900 960" role="img" aria-label="Un corps humain dans l'hexagone de tes six stats : cerveau, mental, énergie, longévité, endurance et force. L'hexagone grandit avec ton build.">
<defs>
<pattern id="dots" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="3.5" cy="3.5" r="1.7"/></pattern>
<linearGradient id="shade" x1="0" x2="1" y1="0" y2="0"><stop offset=".52" stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff"/></linearGradient>
<mask id="shadeMask" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#shade)"/></mask>
</defs>
${radar(sc)}
<g transform="translate(450 480) scale(.93) translate(-200 -393)">${figure(sc)}</g>
</svg>`;
}

// Petit hexagone sans corps (presets, fiches). vals : { FOR: 0..100, ... }
export function miniRadar(sc = {}, { label = "", names = true } = {}) {
  const cx = 120, cy = 120, r = 84;
  const ring = k => AX.map((_, i) => corner(cx, cy, r, i, k).join(",")).join(" ");
  const txt = names ? AX.map((s, i) => { const [x, y] = corner(cx, cy, r, i, 1.27); return `<text x="${x}" y="${y + 6}" text-anchor="middle">${s}</text>`; }).join("") : "";
  return `<svg class="mini" viewBox="0 0 240 240" role="img" aria-label="${label}">
<polygon class="mr-ring" points="${ring(1)}"/><polygon class="mr-ring in" points="${ring(0.5)}"/>
<polygon class="mr-poly" points="${polyPoints(sc, cx, cy, r)}"/>${txt}</svg>`;
}
