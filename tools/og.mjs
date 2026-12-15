// Génère tools/_og.html : ouvre-le via le serveur local (node tools/serve.mjs)
// pour dessiner assets/og.png (1200×630), l'image affichée quand on partage le lien.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { heroArt } from "./figure.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sc = { FOR: 85, END: 71, CER: 65, MEN: 67, ENE: 71, LON: 79 };
const css = `.rd-ring{fill:none;stroke:#0d0d0d;stroke-opacity:.22;stroke-width:1.5}.rd-ring.outer{stroke-opacity:.7;stroke-width:3}.rd-axis{stroke:#0d0d0d;stroke-opacity:.2;stroke-width:1.5;stroke-dasharray:4 6}.rd-poly{fill:#ffd200;stroke:#0d0d0d;stroke-width:3.5;stroke-linejoin:round}.fig-shadow{fill:#0d0d0d;opacity:.3}.fig-body{fill:#fff;stroke:#0d0d0d;stroke-width:3.5;stroke-linejoin:round}.fig-hatch{fill:url(#dots);mask:url(#shadeMask);opacity:.5}.fig-lines path{fill:none;stroke:#0d0d0d;stroke-width:2.4;stroke-linecap:round}.fig-lines.thin path{stroke-width:1.6}.org{fill:#ffd200;stroke:#0d0d0d;stroke-width:2.4}`;
const svg = heroArt(sc)
  .replace(/<g class="rd-labels">[\s\S]*?<\/g><\/g>|<g class="rd-labels">[\s\S]*?(?=<g transform)/, "")
  .replace('<svg class="art "', `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="960"`)
  .replace("<defs>", `<defs><style>${css}</style>`);
const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@800;900&family=Instrument+Sans:wght@600&display=swap">
<style>body{margin:0;background:#333}canvas{display:block;width:600px}</style></head><body>
<canvas id="c" width="1200" height="630"></canvas><p id="s">…</p>
<script>
const SVG = ${JSON.stringify(svg)};
(async () => {
  await document.fonts.load('900 100px "Big Shoulders Display"');
  await document.fonts.load('800 30px "Big Shoulders Display"');
  await document.fonts.load('600 26px "Instrument Sans"');
  const c = document.getElementById("c"), x = c.getContext("2d");
  x.fillStyle = "#e5170b"; x.fillRect(0, 0, 1200, 630);
  // trame de points en haut à droite
  x.fillStyle = "rgba(13,13,13,.35)";
  for (let i = 0; i < 1200; i += 14) for (let j = 0; j < 630; j += 14) {
    const d = Math.hypot(i - 1150, j - 20) / 520; if (d < 1) { x.beginPath(); x.arc(i, j, 2.6 * (1 - d), 0, 7); x.fill(); }
  }
  const img = new Image();
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(SVG);
  await img.decode();
  x.drawImage(img, 640, 20, 560, 597);
  // logo
  x.font = '900 58px "Big Shoulders Display"'; x.fillStyle = "#0d0d0d"; x.textBaseline = "alphabetic";
  x.fillText("BUFF", 60, 100);
  const w = x.measureText("BUFF").width;
  x.save(); x.translate(60 + w + 26, 80); x.rotate(-8 * Math.PI / 180);
  x.fillStyle = "#ffd200"; x.fillRect(-17, -17, 34, 34); x.lineWidth = 4; x.strokeRect(-17, -17, 34, 34);
  x.fillStyle = "#0d0d0d"; x.fillRect(-3, -11, 6, 22); x.fillRect(-11, -3, 22, 6); x.restore();
  // titre
  x.font = '900 104px "Big Shoulders Display"';
  ["LA TIER LIST DE", "L'OPTIMISATION", "HUMAINE"].forEach((l, i) => x.fillText(l, 56, 238 + i * 94));
  // pastille
  x.font = '800 30px "Big Shoulders Display"';
  const t = "132 LEVIERS CLASSÉS DE S À D", tw = x.measureText(t).width;
  x.fillStyle = "#0d0d0d"; x.fillRect(58, 470, tw + 28, 46);
  x.fillStyle = "#ffd200"; x.fillText(t, 72, 504);
  x.font = '600 26px "Instrument Sans"'; x.fillStyle = "#0d0d0d";
  x.fillText("Prix, délai, temps et preuves de chaque levier.", 60, 568);
  const blob = await new Promise(r => c.toBlob(r, "image/png"));
  const res = await fetch("/__og", { method: "PUT", body: blob });
  document.getElementById("s").textContent = res.ok ? "og.png enregistré" : "échec " + res.status;
})();
</script></body></html>`;
fs.writeFileSync(path.join(ROOT, "tools/_og.html"), html);
console.log("tools/_og.html écrit");
