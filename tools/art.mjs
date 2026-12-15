// Auréoles, rosace de vitrail et favicon : tout est calculé ici, au moment du build.

const R = n => Math.round(n * 10) / 10;
const pt = (r, a) => `${R(Math.cos(a) * r)} ${R(Math.sin(a) * r)}`;
const TAU = 2 * Math.PI;

// Couronne de rayons : un sur trois est plus long.
const rays = (n, a, b, c, w) => {
  let d = "";
  for (let i = 0; i < n; i++) {
    const t = i / n * TAU - Math.PI / 2, r = i % 3 ? b : c;
    d += `M${pt(a, t - w)}L${pt(r, t)}L${pt(a, t + w)}Z`;
  }
  return d;
};

// L'auréole perd ses rayons à chaque tier, se brise en D, devient une éclipse en Spé.
const HALO = {
  S: `<circle r="62" fill="none" stroke="currentColor" stroke-width="4"/><circle r="54" fill="none" stroke="currentColor" stroke-opacity=".5"/><path fill="currentColor" d="${rays(48, 67, 82, 99, .03)}"/>`,
  A: `<circle r="62" fill="none" stroke="currentColor" stroke-width="3"/><path fill="currentColor" d="${rays(24, 67, 74, 88, .035)}"/>`,
  B: `<circle r="62" fill="none" stroke="currentColor" stroke-width="3"/><circle r="71" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-dasharray="1 8" stroke-width="4" stroke-linecap="round"/>`,
  C: `<circle r="62" fill="none" stroke="currentColor" stroke-width="2"/>`,
  D: `<g fill="none" stroke="currentColor" stroke-width="3"><path d="M${pt(62, -2.6)}A62 62 0 0 1 ${pt(62, -.5)}"/><path transform="translate(9 12) rotate(9)" d="M${pt(62, -.2)}A62 62 0 0 1 ${pt(62, 1.2)}"/><path transform="translate(-8 16) rotate(-8)" d="M${pt(62, 1.7)}A62 62 0 0 1 ${pt(62, 3)}"/></g>`,
  X: `<circle r="64" fill="#07070a"/><path fill="currentColor" d="${rays(30, 65, 70, 84, .05)}"/>`,
};
export const signs = () => `<svg xmlns="http://www.w3.org/2000/svg">${Object.entries(HALO).map(([k, v]) => `<symbol id="${k}" viewBox="-100 -100 200 200">${v}</symbol>`).join("")}</svg>`;

// Couleurs du verre, dans l'ordre FOR, END, CER, MEN, ENE, LON.
export const GLASS = ["#c98a63", "#b7707d", "#5f82b8", "#8a79b5", "#dcb15f", "#7fa47c"];
const mix = (a, b, k) => "#" + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");
const tint = (i, k, j) => { const v = ((i * 7 + k * 5 + j * 3) % 5 - 2) * 7; return mix(GLASS[i], v > 0 ? "#fff6dd" : "#1a1014", (Math.abs(v) + 6) / 100); };
const cell = (a, b, t, u) => `M${pt(a, t)}L${pt(b, t)}A${R(b)} ${R(b)} 0 0 1 ${pt(b, u)}L${pt(a, u)}A${R(a)} ${R(a)} 0 0 0 ${pt(a, t)}Z`;

// Un morceau de verre par dizaine de points. data-ring="FOR,3" : allumé à partir de 33.
function petals(stats, sc, { r0, step, n, split }) {
  let g = "";
  stats.forEach((s, i) => {
    const m = -Math.PI / 2 + i * Math.PI / 3, h = Math.PI / 6;
    for (let k = 0; k < n; k++) {
      const a = r0 + k * step, b = a + step, q = split(k), min = R(100 / n * (k + .25));
      let p = "";
      for (let j = 0; j < q; j++) p += `<path style="--g:${tint(i, k, j)}" d="${cell(a, b, m - h + j * 2 * h / q, m - h + (j + 1) * 2 * h / q)}"/>`;
      g += `<g class="vr${(sc[s.k] || 0) >= min ? " on" : ""}" data-ring="${s.k},${min}" style="--k:${k}">${p}</g>`;
    }
  });
  return g;
}

// Grande rosace : accueil et page « Mon build ».
export function rosace(stats, sc) {
  let lead = "";
  stats.forEach((_, i) => {
    const m = -Math.PI / 2 + i * Math.PI / 3, q = m + Math.PI / 6;
    lead += `<path d="M${pt(60, q)}L${pt(297, q)}" stroke-width="9"/><path d="M${pt(178, m - Math.PI / 6)}Q${pt(250, m - .36)} ${pt(297, m)}Q${pt(250, m + .36)} ${pt(178, m + Math.PI / 6)}" fill="none" stroke-width="6"/>`;
  });
  const names = stats.map((s, i) => {
    const m = -Math.PI / 2 + i * Math.PI / 3, x = i % 3 ? Math.cos(m) * 352 : 0, y = Math.sin(m) * (i % 3 ? 380 : 350) + (i === 3 ? 22 : 0);
    return `<text x="${R(x)}" y="${R(y)}" text-anchor="${i % 3 ? (i < 3 ? "start" : "end") : "middle"}">${s.name} <tspan class="n" data-val="${s.k}">${sc[s.k]}</tspan></text>`;
  }).join("");
  return `<svg class="rosace" viewBox="-480 -395 960 790" role="img" aria-label="Rosace de vitrail : un pétale par stat, de plus en plus allumé quand la stat monte">
<defs><radialGradient id="lu"><stop stop-color="#fff0c8" stop-opacity=".55"/><stop offset=".5" stop-color="#fff0c8" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient></defs>
<circle r="322" fill="#3a332c"/><circle r="322" fill="none" stroke="#5a4d3d" stroke-width="3"/>
<g class="verre" stroke="#0f0c0b" stroke-width="3.2" stroke-linejoin="round">${petals(stats, sc, { r0: 62, step: 23.5, n: 10, split: k => (k < 3 ? 2 : k < 6 ? 3 : 4) })}</g>
<g stroke="#0f0c0b" stroke-linecap="round">${lead}</g>
<circle r="297" fill="none" stroke="#0f0c0b" stroke-width="10"/><circle r="62" fill="#ecd08c" stroke="#0f0c0b" stroke-width="9"/><path d="${rays(12, 18, 36, 52, .16)}" fill="#a8743c"/><circle r="17" fill="#fff0c8"/><circle r="297" fill="url(#lu)" pointer-events="none"/>
<g class="noms-r">${names}</g></svg>`;
}

// Petite rosace figée : les classes de départ.
export function miniRose(stats, sc, label) {
  const p = petals(stats, sc, { r0: 20, step: 15, n: 5, split: k => (k < 2 ? 1 : 2) }).replace(/ data-ring="[^"]*"/g, "");
  return `<svg class="mini" viewBox="-104 -104 208 208" role="img" aria-label="${label}"><circle r="102" fill="#3a332c"/><g class="verre" stroke="#0f0c0b" stroke-width="2.4" stroke-linejoin="round">${p}</g><g stroke="#0f0c0b" stroke-width="5">${stats.map((_, i) => `<path d="M${pt(19, i * Math.PI / 3)}L${pt(95, i * Math.PI / 3)}"/>`).join("")}</g><circle r="95" fill="none" stroke="#0f0c0b" stroke-width="5"/><circle r="19" fill="#ecd08c" stroke="#0f0c0b" stroke-width="5"/></svg>`;
}

// Icône d'onglet : une plume dans une auréole.
export const favicon = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200"><rect x="-100" y="-100" width="200" height="200" rx="46" fill="#1b1613"/><circle r="70" fill="none" stroke="#d8b06a" stroke-width="9"/><path d="M-34 46C-32 -2 -8 -42 42 -50C46 -2 20 32 -20 34Z" fill="#f2e4c4"/><path d="M-42 54L20 -22" stroke="#8d6a35" stroke-width="7" stroke-linecap="round"/></svg>\n`;
