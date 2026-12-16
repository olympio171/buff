// Génère tools/_og.html : ouvre-le via le serveur local (node tools/serve.mjs)
// pour dessiner assets/og.jpg (1200×630), l'image affichée quand on partage le lien.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
const N = JSON.parse(fs.readFileSync(new URL("../src/levers.json", import.meta.url), "utf8")).length;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=EB+Garamond:wght@400;500&family=Grenze+Gotisch:wght@500;600&display=swap">
<style>body{margin:0;background:#333}canvas{display:block;width:600px}</style></head><body>
<canvas id="c" width="1200" height="630"></canvas><p id="s">…</p>
<script>
(async () => {
  await Promise.all(['600 60px "Grenze Gotisch"', '500 60px "Grenze Gotisch"', '400 30px "EB Garamond"'].map(f => document.fonts.load(f)));
  const x = document.getElementById("c").getContext("2d");
  const img = new Image();
  img.src = "../assets/img/ciel.webp";
  await img.decode();
  // le séraphin remplit l'image, la tête et l'auréole restent visibles
  const k = 1200 / img.width, h = img.height * k;
  x.drawImage(img, 0, Math.min(0, (630 - h) * .1), 1200, h);
  const g = x.createLinearGradient(0, 290, 0, 630);
  g.addColorStop(0, "rgba(20,17,15,0)"); g.addColorStop(.5, "rgba(20,17,15,.78)"); g.addColorStop(1, "#14110f");
  x.fillStyle = g; x.fillRect(0, 290, 1200, 340);
  x.textAlign = "center"; x.textBaseline = "alphabetic"; x.shadowColor = "rgba(0,0,0,.7)"; x.shadowBlur = 26;
  x.fillStyle = "#ece1cb";
  x.font = '500 80px "Grenze Gotisch"'; x.fillText("La tier list de l’optimisation humaine", 600, 528, 1120);
  x.font = '400 32px "EB Garamond"'; x.fillStyle = "#e6dac2";
  x.fillText("${N} leviers : prix, délai, temps et preuves de chacun", 600, 582);
  x.textAlign = "left"; x.shadowBlur = 0; x.fillStyle = "#2a1c10";
  x.font = '600 64px "Grenze Gotisch"'; x.fillText("Buff", 48, 78);
  const blob = await new Promise(r => document.getElementById("c").toBlob(r, "image/jpeg", .88));
  const res = await fetch("/__og", { method: "PUT", body: blob });
  document.getElementById("s").textContent = res.ok ? "og.jpg enregistré" : "échec " + res.status;
})();
</script></body></html>`;
fs.writeFileSync(path.join(ROOT, "tools/_og.html"), html);
console.log("tools/_og.html écrit");
