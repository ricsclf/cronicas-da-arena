#!/usr/bin/env node
// DESATIVADO em 2026-12-14 (aprovado por Ricardo): src/factions/*.json passou a ser a
// fonte oficial dos dados (capangas na nova meta de valor + feiticos reformulados da
// planilha). O index.html legado esta desatualizado e este sync revertia os valores
// novos a cada build/deploy. As artes extraidas ja estao versionadas em
// public/assets/extracted. Para reativar, sincronize primeiro o legado e remova este bloco.
console.log("sync:legacy desativado — src/factions/*.json e a fonte oficial (2026-12-14).");
process.exit(0);

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const LEGACY_HTML = path.join(ROOT, "index.html");

const EXTRACTED_CARDS_DIR = path.join(ROOT, "public", "assets", "extracted", "cards");
const EXTRACTED_HEROES_DIR = path.join(ROOT, "public", "assets", "extracted", "heroes");
const EXTRACTED_MISC_DIR = path.join(ROOT, "public", "assets", "extracted", "misc");
const FACTIONS_DIR = path.join(ROOT, "src", "factions");

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function stableClone(value) {
  if (Array.isArray(value)) {
    return value.map(stableClone);
  }
  if (value && typeof value === "object") {
    const out = {};
    for (const key of Object.keys(value).sort()) {
      const v = value[key];
      if (typeof v !== "function" && v !== undefined) {
        out[key] = stableClone(v);
      }
    }
    return out;
  }
  return value;
}

function writeJson(filePath, data) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, JSON.stringify(stableClone(data), null, 2) + "\n", "utf8");
}

function decodeDataUri(uri) {
  const match = /^data:(image|audio)\/([a-z0-9+.-]+);base64,(.+)$/i.exec(uri);
  if (!match) return null;
  let ext = match[2].toLowerCase();
  if (ext === "jpeg") ext = "jpg";
  if (ext.includes("svg")) ext = "svg";
  const buffer = Buffer.from(match[3], "base64");
  return { kind: match[1].toLowerCase(), ext, buffer };
}

function sanitizeFileKey(raw) {
  return raw.replace(/[^a-zA-Z0-9._-]/g, "_");
}

function extractInlineHtmlImages(html) {
  const misc = [];
  const regex = /<img[^>]+id=["']([^"']+)["'][^>]+src=["'](data:image\/[^"']+)["']|<img[^>]+src=["'](data:image\/[^"']+)["'][^>]+id=["']([^"']+)["']/gi;
  let m;
  while ((m = regex.exec(html)) !== null) {
    const id = m[1] || m[4];
    const dataUri = m[2] || m[3];
    const decoded = decodeDataUri(dataUri);
    if (id && decoded) {
      misc.push({ id, ...decoded });
    }
  }
  return misc;
}

function extractScriptBlocks(html) {
  const artStart = html.indexOf("var ART = {");
  if (artStart === -1) throw new Error("Não foi possível localizar `var ART = {` em index.html");
  const artEndScript = html.indexOf("</script>", artStart);
  if (artEndScript === -1) throw new Error("Não foi possível localizar fechamento </script> do bloco ART");
  const artBlock = html.slice(artStart, artEndScript);

  const kwStart = html.indexOf("var KEYWORDS = {");
  if (kwStart === -1) throw new Error("Não foi possível localizar `var KEYWORDS = {` em index.html");
  const diffMarker = html.indexOf("var DIFFICULTIES = {", kwStart);
  if (diffMarker === -1) throw new Error("Não foi possível localizar `var DIFFICULTIES = {` em index.html");

  const diffEndCandidates = [
    html.indexOf("var aiDifficulty", diffMarker),
    html.indexOf("function gameDifficulty", diffMarker),
    html.indexOf("</script>", diffMarker),
  ].filter((n) => n > diffMarker);
  const dataEnd = Math.min(...diffEndCandidates);
  const dataBlock = html.slice(kwStart, dataEnd);

  return { artBlock, dataBlock };
}

function main() {
  if (!fs.existsSync(LEGACY_HTML)) {
    throw new Error(`Arquivo legado não encontrado: ${LEGACY_HTML}`);
  }

  ensureDir(EXTRACTED_CARDS_DIR);
  ensureDir(EXTRACTED_HEROES_DIR);
  ensureDir(EXTRACTED_MISC_DIR);
  ensureDir(FACTIONS_DIR);

  const html = fs.readFileSync(LEGACY_HTML, "utf8");
  const { artBlock, dataBlock } = extractScriptBlocks(html);

  const sandbox = {
    window: { matchMedia: () => ({ matches: false }) },
    document: {},
    prog: { heroes: {} },
    raceName: (r) => r,
    humanBcBonus: () => 0,
    artUrl: (k) => k,
    cardNameById: (id) => id,
    spellMotifSVG: () => "",
    console,
  };

  vm.createContext(sandbox);
  vm.runInContext(artBlock, sandbox, { filename: "legacy-art.js" });
  vm.runInContext(dataBlock, sandbox, { filename: "legacy-data.js" });

  const ART = sandbox.ART || {};
  const HERO_LIST = sandbox.HERO_LIST || {};
  const artManifest = {};
  let totalSavedBytes = 0;
  let totalFilesWritten = 0;

  // 1. Extrair entradas de ART para public/assets/extracted/cards/
  for (const [key, dataUri] of Object.entries(ART)) {
    if (typeof dataUri !== "string" || !dataUri.startsWith("data:")) continue;
    const decoded = decodeDataUri(dataUri);
    if (!decoded) continue;
    const filename = `${sanitizeFileKey(key)}.${decoded.ext}`;
    const outPath = path.join(EXTRACTED_CARDS_DIR, filename);
    fs.writeFileSync(outPath, decoded.buffer);
    const publicPath = `/assets/extracted/cards/${filename}`;
    artManifest[key] = {
      kind: "art",
      publicPath,
      bytes: decoded.buffer.length,
      ext: decoded.ext,
    };
    totalSavedBytes += dataUri.length;
    totalFilesWritten++;
  }

  // 2. Extrair imagens base64 declaradas diretamente em HERO_LIST e limpar os objetos
  const cleanedHeroes = {};
  for (const [heroId, heroObj] of Object.entries(HERO_LIST)) {
    const copy = { ...heroObj };
    if (typeof copy.img === "string" && copy.img.startsWith("data:")) {
      const decoded = decodeDataUri(copy.img);
      if (decoded) {
        const filename = `${sanitizeFileKey(heroId)}.${decoded.ext}`;
        const outPath = path.join(EXTRACTED_HEROES_DIR, filename);
        fs.writeFileSync(outPath, decoded.buffer);
        const publicPath = `/assets/extracted/heroes/${filename}`;
        artManifest[`hero:${heroId}`] = {
          kind: "hero",
          publicPath,
          bytes: decoded.buffer.length,
          ext: decoded.ext,
        };
        totalSavedBytes += copy.img.length;
        totalFilesWritten++;
        copy.img = publicPath;
      }
    } else {
      // Heróis que referenciavam ART["hero-..."] — apontar para a chave extraída correspondente
      const matchedArtKey = Object.entries(ART).find(([, val]) => val === heroObj.img)?.[0];
      if (matchedArtKey && artManifest[matchedArtKey]) {
        copy.img = artManifest[matchedArtKey].publicPath;
        artManifest[`hero:${heroId}`] = {
          ...artManifest[matchedArtKey],
          aliasOf: matchedArtKey,
        };
      }
    }
    cleanedHeroes[heroId] = copy;
  }

  // 3. Extrair placeholders inline de <img> (auditoria)
  const miscImgs = extractInlineHtmlImages(html);
  for (const item of miscImgs) {
    const filename = `${sanitizeFileKey(item.id)}.${item.ext}`;
    const outPath = path.join(EXTRACTED_MISC_DIR, filename);
    fs.writeFileSync(outPath, item.buffer);
    artManifest[`misc:${item.id}`] = {
      kind: "misc",
      publicPath: `/assets/extracted/misc/${filename}`,
      bytes: item.buffer.length,
      ext: item.ext,
    };
    totalFilesWritten++;
  }

  // 4. Anexar caminho público de arte em cada carta (mantendo campos originais intocados)
  function attachCardArt(cards) {
    return (cards || []).map((c) => {
      const artKey = `art-${c.id}`;
      return {
        ...c,
        artPath: artManifest[artKey] ? artManifest[artKey].publicPath : null,
      };
    });
  }

  const humans = attachCardArt(sandbox.HUMAN_CARDS);
  const elves = attachCardArt(sandbox.ELF_CARDS);
  const vampires = attachCardArt(sandbox.VAMPIRE_CARDS);
  const werewolves = attachCardArt(sandbox.WEREWOLF_CARDS);
  const dwarves = attachCardArt(sandbox.DWARF_CARDS);

  writeJson(path.join(FACTIONS_DIR, "humans.json"), humans);
  writeJson(path.join(FACTIONS_DIR, "elves.json"), elves);
  writeJson(path.join(FACTIONS_DIR, "vampires.json"), vampires);
  writeJson(path.join(FACTIONS_DIR, "werewolves.json"), werewolves);
  writeJson(path.join(FACTIONS_DIR, "dwarves.json"), dwarves);

  writeJson(path.join(FACTIONS_DIR, "heroes.json"), {
    heroes: cleanedHeroes,
    originalHero: sandbox.ORIGINAL_HERO,
    secondHero: sandbox.SECOND_HERO,
    raceHeroes: sandbox.RACE_HEROES,
  });

  writeJson(path.join(FACTIONS_DIR, "keywords.json"), sandbox.KEYWORDS || {});
  writeJson(path.join(FACTIONS_DIR, "difficulties.json"), sandbox.DIFFICULTIES || {});
  writeJson(path.join(FACTIONS_DIR, "visual-defs.json"), {
    figures: sandbox.FIGURES || {},
    spellArt: sandbox.SPELL_ART || {},
  });
  writeJson(path.join(FACTIONS_DIR, "art-manifest.json"), artManifest);

  const totalCards =
    humans.length + elves.length + vampires.length + werewolves.length + dwarves.length;
  console.log("=== sync-from-legacy concluído ===");
  console.log(`Arquivos de imagem extraídos: ${totalFilesWritten}`);
  console.log(`Base64 removido do bundle JS/HTML: ${(totalSavedBytes / (1024 * 1024)).toFixed(2)} MB`);
  console.log(
    `Cartas: ${totalCards} (human:${humans.length}, elf:${elves.length}, vampire:${vampires.length}, werewolf:${werewolves.length}, dwarf:${dwarves.length})`
  );
  console.log(`Heróis: ${Object.keys(cleanedHeroes).length}`);
  console.log(`Keywords: ${Object.keys(sandbox.KEYWORDS || {}).length}`);
}

main();
