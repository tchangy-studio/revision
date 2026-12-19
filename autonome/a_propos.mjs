// Prépare app/static/a_propos.js pour l'écran « À propos » de l'espace parents :
// la version, la présentation (README.md, section « Ce que fait l'appli »), le copyright et la licence (LICENSE.md)
// et toutes les nouveautés (NOUVEAUTES.md).
// Lancé au build Docker (étape tablette), donc toujours à jour avec la version construite.
// Usage : node autonome/a_propos.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = join(dirname(fileURLToPath(import.meta.url)), "..");
const lire = f => readFileSync(join(RACINE, f), "utf8").replace(/\r\n/g, "\n");

const version = lire("VERSION").trim();

// README : de « ## Ce que fait l'appli » jusqu'au titre de niveau 2 suivant, sans la ligne des liens d'installation
const readme = lire("README.md");
const debut = readme.search(/^## Ce que fait l'appli/m);
let presentation = "";
if (debut >= 0) {
  const reste = readme.slice(debut).split("\n").slice(1).join("\n");
  const fin = reste.search(/^## /m);
  presentation = (fin >= 0 ? reste.slice(0, fin) : reste)
    .split("\n").filter(l => !l.startsWith("👉")).join("\n").trim();
}

// LICENSE : la mention obligatoire (« Required Notice: Copyright (c) … ») et le nom de la licence
const licence = lire("LICENSE.md");
const mention = (licence.match(/^Required Notice:\s*(.+)$/m) || [, ""])[1].trim();
const copyright = mention.replace(/^Copyright \(c\)/i, "©").replace(/\s*\(https?:[^)]*\)\s*$/, "").trim();
const lien = (mention.match(/\((https?:[^)]*)\)/) || [, ""])[1];
const nomLicence = (licence.match(/^# (.+)$/m) || [, ""])[1].trim();
const lienLicence = (licence.match(/^<(https?:[^>]+)>$/m) || [, ""])[1];

// NOUVEAUTES : une entrée par « ## version — date »
const nouveautes = [];
for (const m of lire("NOUVEAUTES.md").matchAll(/^## (\S+)(?:\s+—\s+([^\n]*))?\n([\s\S]*?)(?=^## |(?![\s\S]))/gm)) {
  nouveautes.push({ version: m[1], date: (m[2] || "").trim(), texte: m[3].trim() });
}

// SOUTIENS.json : les soutiens Ko-fi qui ont demandé à apparaître dans RéviXP (19/12), seulement leur nom
let soutiens = [];
try {
  soutiens = (JSON.parse(lire("SOUTIENS.json")).soutiens || [])
    .map(s => (s && typeof s.nom === "string" ? s.nom.trim() : "")).filter(Boolean).slice(0, 500);
} catch (e) { soutiens = []; }
// Contributeurs (tests, retours, jeux…) : nom et rôle
let contributeurs = [];
try {
  contributeurs = (JSON.parse(lire("SOUTIENS.json")).contributeurs || [])
    .filter(c => c && typeof c.nom === "string" && c.nom.trim())
    .map(c => ({ nom: c.nom.trim(), role: typeof c.role === "string" ? c.role.trim() : "" })).slice(0, 500);
} catch (e) { contributeurs = []; }

const donnees = { version, presentation, copyright, lien, licence: nomLicence, lien_licence: lienLicence, nouveautes, soutiens, contributeurs };
writeFileSync(join(RACINE, "app", "static", "a_propos.js"),
  `// Généré par autonome/a_propos.mjs au build — ne pas modifier à la main.\nwindow.A_PROPOS = ${JSON.stringify(donnees)};\n`);
console.log(`à propos ${version} : ${nouveautes.length} versions, ${copyright}, ${nomLicence}, ${soutiens.length} soutien(s), ${contributeurs.length} contributeur(s)`);
