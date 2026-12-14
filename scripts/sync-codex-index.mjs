#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const defaultSource = path.resolve(rootDir, "../../../../cinco-coroas-archive/src/data/canon.sanitized.json");
const sourcePath = process.env.CANON_SANITIZED_PATH ? path.resolve(process.env.CANON_SANITIZED_PATH) : defaultSource;
const outPath = path.join(rootDir, "src", "editorial", "codex-public-ids.json");

if (!fs.existsSync(sourcePath)) {
  console.error(`❌ Arquivo canon.sanitized.json não encontrado: ${sourcePath}`);
  process.exit(1);
}

const raw = JSON.parse(fs.readFileSync(sourcePath, "utf-8"));
const entries = (raw.entries ?? [])
  .filter((e) => e.visibility === "public" && e.status !== "descontinuado")
  .map((e) => ({
    id: e.id,
    title: e.title,
    category: e.category,
    status: e.status,
    era: e.era ?? null,
    summary: e.summary,
  }))
  .sort((a, b) => a.id.localeCompare(b.id, "pt-BR"));

fs.writeFileSync(
  outPath,
  JSON.stringify(
    {
      source: "hellopaulovitor-arch/cinco-coroas-archive",
      baseUrl: "https://hellopaulovitor-arch.github.io/cinco-coroas-archive",
      count: entries.length,
      entries,
    },
    null,
    2,
  ) + "\n",
  "utf-8",
);

console.log(`✅ Índice Codex atualizado: ${entries.length} verbetes públicos gravados em ${path.relative(rootDir, outPath)}`);
