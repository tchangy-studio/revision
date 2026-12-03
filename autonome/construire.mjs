// Assemble la version tablette dans autonome/www : mêmes jeux et même espace parents que la version serveur,
// avec local.js à la place du serveur, chemins relatifs, code minifié et cache hors ligne.
// Usage : cd autonome && npm install terser@5.36.0 && node construire.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, copyFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { minify } from "terser";

const ICI = dirname(fileURLToPath(import.meta.url)), RACINE = join(ICI, ".."), SRC = join(RACINE, "app", "static"), OUT = join(ICI, "www");
const VERSION = readFileSync(join(RACINE, "VERSION"), "utf8").trim();
const BANNIERE = `/* Révisions ${VERSION} — licence PolyForm Noncommercial 1.0.0 : libre pour les familles et les écoles, pas d'usage commercial. */\n`;
const lire = f => readFileSync(join(SRC, f), "utf8").replace(/<!--relais-->[\s\S]*?<!--\/relais-->\n?/g, "");   // le relais ne sert qu'à la version serveur
const remplace = (s, a, b) => { if (!s.includes(a)) throw new Error(`motif introuvable : ${a}`); return s.split(a).join(b); };
const mini = async code => BANNIERE + (await minify(code, { compress: { passes: 2 }, mangle: true, format: { comments: false } })).code;

rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
const fichiers = [];
const sortir = (nom, contenu) => { writeFileSync(join(OUT, nom), contenu); fichiers.push(nom); };

// scripts des jeux et de l'appli
for (const f of readdirSync(SRC).filter(f => f.endsWith(".js"))) {
  let s = lire(f);
  if (f === "app.js") s = remplace(s, 'href="/parents"', 'href="parents.html"');
  sortir(f, await mini(s));
}
sortir("local.js", await mini(remplace(readFileSync(join(ICI, "local.js"), "utf8"), "__VERSION__", VERSION)));
copyFileSync(join(SRC, "style.css"), join(OUT, "style.css")); fichiers.push("style.css");
mkdirSync(join(OUT, "polices"), { recursive: true });   // polices de l’appli (0.10.4) : rien chargé ailleurs
for (const f of readdirSync(join(SRC, "polices"))) { copyFileSync(join(SRC, "polices", f), join(OUT, "polices", f)); if (f.endsWith(".woff2")) fichiers.push("polices/" + f); }
mkdirSync(join(OUT, "img", "recre"), { recursive: true });   // images des mini-jeux (0.10.15)
for (const f of readdirSync(join(SRC, "img", "recre"))) { copyFileSync(join(SRC, "img", "recre", f), join(OUT, "img", "recre", f)); fichiers.push("img/recre/" + f); }
for (const f of readdirSync(SRC).filter(f => f.endsWith(".webm"))) { copyFileSync(join(SRC, f), join(OUT, f)); fichiers.push(f); }   // vidéo qui garde l'écran allumé
for (const f of readdirSync(SRC).filter(f => /^icone.*\.(svg|png)$/.test(f))) { copyFileSync(join(SRC, f), join(OUT, f)); fichiers.push(f); }   // icône de l’appli

// pages : chemins relatifs, local.js chargé avant tout le reste
let index = lire("index.html");
index = remplace(index, "/static/", "");
index = remplace(index, 'href="/manifest.webmanifest"', 'href="manifest.webmanifest"');
index = index.replace(/<script src="/, '<script src="local.js"></script>\n<script src="');
sortir("index.html", `<!-- Révisions ${VERSION} — licence PolyForm Noncommercial 1.0.0 -->\n` + index);

let parents = lire("parents.html");
parents = remplace(parents, 'href="/"', 'href="index.html"');
parents = remplace(parents, "/static/", "");
const debut = parents.indexOf("<script>"), fin = parents.indexOf("</script>", debut);
const interne = await mini(parents.slice(debut + 8, fin));
parents = parents.slice(0, debut) + `<script src="local.js"></script>\n<script>${interne}</script>` + parents.slice(fin + 9);
sortir("parents.html", `<!-- Révisions ${VERSION} — licence PolyForm Noncommercial 1.0.0 -->\n` + parents);

const manifest = JSON.parse(lire("manifest.webmanifest"));
sortir("manifest.webmanifest", JSON.stringify({ ...manifest, start_url: "./index.html", scope: "./", icons: manifest.icons.map(i => ({ ...i, src: i.src.replace("/static/", "") })) }));

// cache hors ligne : toute l'appli est gardée sur l'appareil, mise à jour à chaque nouvelle version
sortir("sw.js", BANNIERE + `const C = "revisions-${VERSION}", F = ${JSON.stringify(["./", ...fichiers])};
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => c.addAll(F.map(u => new Request(u, { cache: "reload" }))))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => { if (e.request.method !== "GET") return; e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))); });
`);
console.log(`version tablette ${VERSION} : ${fichiers.length + 1} fichiers dans ${OUT}`);
