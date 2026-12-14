#!/usr/bin/env node
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const VIDEO_PATH = path.join(ROOT, "assets", "arena-ciclo-24h.mp4");
const OUT_DIR = path.join(ROOT, "public", "assets", "arena");

// Timestamps oficiais de syncSceneCycleVideo(hour) em index.html (L5205)
const KEYFRAMES = [
  { hour: 0, code: "00h", label: "Meia-noite", timestampSec: 4.7 },
  { hour: 3, code: "03h", label: "Madrugada", timestampSec: 0.26 },
  { hour: 6, code: "06h", label: "Alvorada", timestampSec: 0.75 },
  { hour: 9, code: "09h", label: "Manhã", timestampSec: 1.125 },
  { hour: 12, code: "12h", label: "Meio-dia", timestampSec: 1.5 },
  { hour: 15, code: "15h", label: "Tarde", timestampSec: 2.5 },
  { hour: 18, code: "18h", label: "Crepúsculo", timestampSec: 3.375 },
  { hour: 21, code: "21h", label: "Noite", timestampSec: 4.125 },
];

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".mp4": "video/mp4",
  ".webp": "image/webp",
  ".json": "application/json",
};

function startStaticServer(rootDir) {
  const server = http.createServer((req, res) => {
    const cleanUrl = (req.url || "/").split("?")[0];
    if (cleanUrl === "/__extract.html") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(`<!doctype html>
<html>
<body style="margin:0;background:#000">
<video id="v" src="/assets/arena-ciclo-24h.mp4" muted playsinline preload="auto"></video>
<canvas id="c" width="1920" height="1080"></canvas>
</body>
</html>`);
      return;
    }

    const filePath = path.join(rootDir, decodeURIComponent(cleanUrl));
    if (!filePath.startsWith(rootDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }

    const stat = fs.statSync(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME[ext] || "application/octet-stream";
    const range = req.headers.range;

    if (range) {
      const [startStr, endStr] = range.replace(/bytes=/, "").split("-");
      const start = parseInt(startStr, 10);
      const end = endStr ? parseInt(endStr, 10) : stat.size - 1;
      res.writeHead(206, {
        "Content-Range": `bytes ${start}-${end}/${stat.size}`,
        "Accept-Ranges": "bytes",
        "Content-Length": end - start + 1,
        "Content-Type": contentType,
      });
      fs.createReadStream(filePath, { start, end }).pipe(res);
    } else {
      res.writeHead(200, {
        "Content-Length": stat.size,
        "Accept-Ranges": "bytes",
        "Content-Type": contentType,
      });
      fs.createReadStream(filePath).pipe(res);
    }
  });

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

async function launchBrowser() {
  // O build Chromium padrão do Playwright pode não trazer codec H.264; priorizamos Chrome se disponível.
  for (const opts of [
    { channel: "chrome", headless: true },
    { headless: true },
  ]) {
    try {
      return await chromium.launch(opts);
    } catch {
      // tenta próxima opção
    }
  }
  throw new Error("Nenhum navegador Chromium/Chrome disponível para o Playwright.");
}

async function main() {
  if (!fs.existsSync(VIDEO_PATH)) {
    throw new Error(`Vídeo não encontrado: ${VIDEO_PATH}`);
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const { server, port } = await startStaticServer(ROOT);
  const browser = await launchBrowser();

  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    await page.goto(`http://127.0.0.1:${port}/__extract.html`, { waitUntil: "domcontentloaded" });

    const videoMeta = await page.evaluate(async () => {
      const v = document.getElementById("v");
      await new Promise((resolve, reject) => {
        if (v.readyState >= 1) return resolve();
        v.addEventListener("loadedmetadata", resolve, { once: true });
        v.addEventListener("error", () => reject(new Error("Erro ao carregar metadata do MP4 (codec H.264?)")), { once: true });
      });
      return {
        videoWidth: v.videoWidth,
        videoHeight: v.videoHeight,
        duration: v.duration,
      };
    });

    const manifest = [];
    const distinctHashes = new Set();

    for (const kf of KEYFRAMES) {
      const dataUrl = await page.evaluate(async (t) => {
        const v = document.getElementById("v");
        const c = document.getElementById("c");
        const ctx = c.getContext("2d");

        await new Promise((resolve, reject) => {
          const onSeeked = () => {
            requestAnimationFrame(() => requestAnimationFrame(resolve));
          };
          v.addEventListener("seeked", onSeeked, { once: true });
          v.addEventListener("error", () => reject(new Error("Falha no seek em t=" + t)), { once: true });
          v.currentTime = t;
          if (Math.abs(v.currentTime - t) < 0.01 && v.readyState >= 2) {
            v.removeEventListener("seeked", onSeeked);
            requestAnimationFrame(() => requestAnimationFrame(resolve));
          }
        });

        // Preserva proporção sem distorção (cover 16:9 no canvas 1920x1080)
        const vw = v.videoWidth || 1920;
        const vh = v.videoHeight || 1080;
        const scale = Math.max(c.width / vw, c.height / vh);
        const dw = vw * scale;
        const dh = vh * scale;
        const dx = (c.width - dw) / 2;
        const dy = (c.height - dh) / 2;
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.drawImage(v, dx, dy, dw, dh);

        // Checar pixel médio para evitar frame preto/vazio
        const sample = ctx.getImageData(0, 0, c.width, c.height).data;
        let sum = 0;
        for (let i = 0; i < sample.length; i += 400) {
          sum += sample[i] + sample[i + 1] + sample[i + 2];
        }
        if (sum === 0) throw new Error("Frame preto detectado em t=" + t);

        return c.toDataURL("image/webp", 0.9);
      }, kf.timestampSec);

      const base64 = dataUrl.replace(/^data:image\/webp;base64,/, "");
      const buf = Buffer.from(base64, "base64");
      if (buf.length <= 20 * 1024) {
        throw new Error(`Frame ${kf.code} muito pequeno (${buf.length} bytes) — provável erro de decodificação.`);
      }

      const filename = `cycle-${kf.code}.webp`;
      const outPath = path.join(OUT_DIR, filename);
      fs.writeFileSync(outPath, buf);
      distinctHashes.add(buf.subarray(0, 256).toString("hex"));

      manifest.push({
        hour: kf.hour,
        code: kf.code,
        label: kf.label,
        timestampSec: kf.timestampSec,
        path: `/assets/arena/${filename}`,
        bytes: buf.length,
      });
    }

    if (distinctHashes.size < 4) {
      throw new Error(`Frames extraídos idênticos demais (${distinctHashes.size} distintos).`);
    }

    fs.writeFileSync(
      path.join(OUT_DIR, "cycle-manifest.json"),
      JSON.stringify(manifest, null, 2) + "\n",
      "utf8"
    );

    const mp4Bytes = fs.statSync(VIDEO_PATH).size;
    const webpTotal = manifest.reduce((acc, m) => acc + m.bytes, 0);
    console.log("=== extract-arena-frames concluído ===");
    console.log(`Vídeo fonte: ${videoMeta.videoWidth}x${videoMeta.videoHeight} (${videoMeta.duration.toFixed(2)}s, ${(mp4Bytes / 1048576).toFixed(2)} MB)`);
    console.log(`8 WebPs gerados (1920x1080): ${(webpTotal / 1048576).toFixed(2)} MB total (economia de ${(((mp4Bytes - webpTotal) / mp4Bytes) * 100).toFixed(1)}%)`);
    for (const m of manifest) {
      console.log(`  ${m.code} (${m.label}, t=${m.timestampSec}s): ${(m.bytes / 1024).toFixed(1)} KB -> ${m.path}`);
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
