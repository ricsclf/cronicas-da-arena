import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin, type ViteDevServer } from "vite";
import react from "@vitejs/plugin-react";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const MEDIA_MIME: Record<string, string> = {
  ".mp3": "audio/mpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
};

function resolveBridgeFile(urlPath: string): string | null {
  const clean = decodeURIComponent(urlPath.split("?")[0] || "");
  if (/^\/assets\/trilha-[a-z0-9-]+\.mp3$/i.test(clean)) {
    return path.join(__dirname, clean.slice(1));
  }
  if (/^\/assets\/ui\/ui-[a-z0-9._-]+\.(png|svg)$/i.test(clean)) {
    return path.join(__dirname, clean.slice(1));
  }
  if (clean === "/previa/marca.png") {
    return path.join(__dirname, "previa", "marca.png");
  }
  if (/^\/previa\/(scenarios|heroes-full|art)\/[a-z0-9._-]+\.(webp|png|jpg|jpeg|svg)$/i.test(clean)) {
    return path.join(__dirname, clean.slice(1));
  }
  return null;
}

function attachMediaMiddleware(middlewares: ViteDevServer["middlewares"]) {
  middlewares.use((req, res, next) => {
    const filePath = resolveBridgeFile(req.url || "");
    if (!filePath || !fs.existsSync(filePath)) {
      next();
      return;
    }
    const stat = fs.statSync(filePath);
    if (!stat.isFile()) {
      next();
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MEDIA_MIME[ext] || "application/octet-stream";
    const range = req.headers.range;

    if (range && ext === ".mp3") {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (match) {
        const start = match[1] ? Number(match[1]) : 0;
        const end = match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
        if (start <= end && start < stat.size) {
          res.writeHead(206, {
            "Content-Type": contentType,
            "Content-Range": `bytes ${start}-${end}/${stat.size}`,
            "Accept-Ranges": "bytes",
            "Content-Length": String(end - start + 1),
            "Cache-Control": "public, max-age=3600",
          });
          fs.createReadStream(filePath, { start, end }).pipe(res);
          return;
        }
      }
    }

    res.writeHead(200, {
      "Content-Type": contentType,
      "Content-Length": String(stat.size),
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=3600",
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

function copyFilteredDir(srcDir: string, dstDir: string, exts: Set<string>) {
  if (!fs.existsSync(srcDir)) return;
  fs.mkdirSync(dstDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const ext = path.extname(entry.name).toLowerCase();
    if (!exts.has(ext)) continue;
    fs.copyFileSync(path.join(srcDir, entry.name), path.join(dstDir, entry.name));
  }
}

function attachRootRewrite(middlewares: ViteDevServer["middlewares"]) {
  middlewares.use((req, _res, next) => {
    const raw = req.url || "/";
    const [pathname, query] = raw.split("?");
    if (pathname === "/" || pathname === "") {
      req.url = query ? `/v2.html?${query}` : "/v2.html";
    }
    next();
  });
}

function legacyMediaBridge(): Plugin {
  return {
    name: "c5c-legacy-media-bridge",
    configureServer(server) {
      attachRootRewrite(server.middlewares);
      attachMediaMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMediaMiddleware(server.middlewares);
    },
    closeBundle() {
      const distDir = path.resolve(__dirname, "dist");
      if (!fs.existsSync(distDir)) return;

      const v2Html = path.join(distDir, "v2.html");
      const rootHtml = path.join(distDir, "index.html");
      if (fs.existsSync(v2Html)) {
        fs.copyFileSync(v2Html, rootHtml);
      }

      const assetsSrc = path.resolve(__dirname, "assets");
      const assetsDst = path.join(distDir, "assets");
      if (fs.existsSync(assetsSrc)) {
        fs.mkdirSync(assetsDst, { recursive: true });
        for (const entry of fs.readdirSync(assetsSrc)) {
          if (/^trilha-[a-z0-9-]+\.mp3$/i.test(entry)) {
            fs.copyFileSync(path.join(assetsSrc, entry), path.join(assetsDst, entry));
          }
        }
      }

      const marcaSrc = path.resolve(__dirname, "previa", "marca.png");
      if (fs.existsSync(marcaSrc)) {
        fs.mkdirSync(path.join(distDir, "previa"), { recursive: true });
        fs.copyFileSync(marcaSrc, path.join(distDir, "previa", "marca.png"));
      }

      const imgExts = new Set([".webp", ".png", ".jpg", ".jpeg", ".svg"]);
      copyFilteredDir(
        path.resolve(__dirname, "previa", "scenarios"),
        path.join(distDir, "previa", "scenarios"),
        imgExts,
      );
      copyFilteredDir(
        path.resolve(__dirname, "previa", "heroes-full"),
        path.join(distDir, "previa", "heroes-full"),
        imgExts,
      );
      copyFilteredDir(
        path.resolve(__dirname, "previa", "art"),
        path.join(distDir, "previa", "art"),
        imgExts,
      );
      copyFilteredDir(
        path.resolve(__dirname, "assets", "ui"),
        path.join(distDir, "assets", "ui"),
        new Set([".png", ".svg"]),
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), legacyMediaBridge()],
  publicDir: "public",
  resolve: {
    alias: {
      "@engine": path.resolve(__dirname, "src/engine"),
      "@factions": path.resolve(__dirname, "src/factions"),
      "@editorial": path.resolve(__dirname, "src/editorial"),
      "@services": path.resolve(__dirname, "src/services"),
      "@components": path.resolve(__dirname, "src/components"),
      "@screens": path.resolve(__dirname, "src/screens"),
      "@animations": path.resolve(__dirname, "src/animations"),
      "@vfx": path.resolve(__dirname, "src/vfx"),
      "@styles": path.resolve(__dirname, "src/styles"),
      "@multiplayer": path.resolve(__dirname, "src/multiplayer"),
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        v2: path.resolve(__dirname, "v2.html"),
      },
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/react") || id.includes("node_modules/react-dom")) {
            return "vendor-react";
          }
          if (id.includes("node_modules/gsap")) {
            return "vendor-gsap";
          }
          return undefined;
        },
      },
    },
  },
});
