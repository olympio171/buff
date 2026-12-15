// Petit serveur local pour prévisualiser le site sous /buff/ comme sur GitHub Pages.
import http from "http";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".xml": "application/xml", ".txt": "text/plain" };
const PORT = +process.env.PORT || 4173;
http.createServer((req, res) => {
  let u = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (req.method === "PUT" && u === "/__og") {
    // Réservé à tools/_og.html : enregistre l'image de partage.
    const chunks = [];
    req.on("data", c => chunks.push(c));
    req.on("end", () => { fs.writeFileSync(path.join(ROOT, "assets/og.jpg"), Buffer.concat(chunks)); res.writeHead(204); res.end(); });
    return;
  }
  if (u === "/" ) { res.writeHead(302, { Location: "/buff/" }); return res.end(); }
  if (!u.startsWith("/buff/")) u = "/buff/404.html";
  let f = path.join(ROOT, u.slice(6));
  if (!f.startsWith(ROOT)) f = path.join(ROOT, "404.html");
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  const ok = fs.existsSync(f);
  if (!ok) f = path.join(ROOT, "404.html");
  res.writeHead(ok ? 200 : 404, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
}).listen(PORT, () => console.log(`http://localhost:${PORT}/buff/`));
