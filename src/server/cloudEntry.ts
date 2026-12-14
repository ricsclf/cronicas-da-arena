import http from "node:http";
import type { AddressInfo } from "node:net";
import { createRtdbBridgeServer } from "./rtdbBridgeServer";

export interface CloudServerEnv {
  PORT?: string;
  ALLOWED_ORIGINS?: string;
  FIREBASE_AUTH_EMULATOR_HOST?: string;
  FIREBASE_DATABASE_EMULATOR_HOST?: string;
  FIREBASE_DATABASE_NAMESPACE?: string;
}

export function resolveCloudRuntimeConfig(env: CloudServerEnv = process.env) {
  const port = env.PORT !== undefined ? Number(env.PORT) : 8080;
  const authEmulatorHost = env.FIREBASE_AUTH_EMULATOR_HOST?.trim() || "127.0.0.1:9099";
  const rtdbEmulatorHost = env.FIREBASE_DATABASE_EMULATOR_HOST?.trim() || "127.0.0.1:9001";
  const namespace = env.FIREBASE_DATABASE_NAMESPACE?.trim() || "jogo-de-cartas-pvp-default-rtdb";
  const allowedOrigins = (env.ALLOWED_ORIGINS || "*")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  return {
    port: Number.isFinite(port) && port >= 0 ? port : 8080,
    authEmulatorHost,
    rtdbEmulatorHost,
    namespace,
    allowedOrigins,
    mode: env.FIREBASE_DATABASE_EMULATOR_HOST ? "emulator-bridge" : "cloud-ready-skeleton",
  };
}

export async function startCloudAuthoritativeServer(env: CloudServerEnv = process.env) {
  const cfg = resolveCloudRuntimeConfig(env);
  const bridge = createRtdbBridgeServer({
    authEmulatorHost: cfg.authEmulatorHost,
    rtdbEmulatorHost: cfg.rtdbEmulatorHost,
    namespace: cfg.namespace,
  });

  const internalUrl = await bridge.listen();
  const proxy = http.createServer((req, res) => {
    const reqOrigin = req.headers.origin;
    const allowAll = cfg.allowedOrigins.includes("*");
    if (allowAll || (reqOrigin && cfg.allowedOrigins.includes(reqOrigin))) {
      res.setHeader("Access-Control-Allow-Origin", allowAll ? "*" : reqOrigin!);
    }
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    if (req.url === "/healthz" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true, mode: cfg.mode, namespace: cfg.namespace }));
      return;
    }

    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => chunks.push(c));
    req.on("end", () => {
      void (async () => {
        try {
          const upstream = await fetch(`${internalUrl}${req.url || "/"}`, {
            method: req.method,
            headers: {
              "Content-Type": "application/json",
              ...(req.headers.authorization ? { Authorization: req.headers.authorization } : {}),
            },
            body: req.method === "POST" ? Buffer.concat(chunks).toString("utf8") : undefined,
          });
          const text = await upstream.text();
          res.writeHead(upstream.status, { "Content-Type": "application/json" });
          res.end(text);
        } catch (err) {
          res.writeHead(502, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: err instanceof Error ? err.message : "Bad gateway" }));
        }
      })();
    });
  });

  const listenHost = env.FIREBASE_DATABASE_EMULATOR_HOST ? "127.0.0.1" : "0.0.0.0";
  await new Promise<void>((resolve) => {
    proxy.listen(cfg.port, listenHost, () => resolve());
  });
  const bound = proxy.address() as AddressInfo;
  const url = `http://127.0.0.1:${bound.port}`;

  return {
    config: cfg,
    url,
    async close() {
      await new Promise<void>((resolve, reject) => proxy.close((err) => (err ? reject(err) : resolve())));
      await bridge.close();
    },
  };
}
