import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";

async function runInsideEmulators() {
  const { createServer } = await import("vite");
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: "custom",
    logLevel: "silent",
  });

  let srv = null;
  try {
    const mod = await vite.ssrLoadModule("/src/server/cloudEntry.ts");
    srv = await mod.startCloudAuthoritativeServer({
      PORT: "0",
      ALLOWED_ORIGINS: "http://127.0.0.1:4173",
      FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
      FIREBASE_DATABASE_EMULATOR_HOST: "127.0.0.1:9001",
      FIREBASE_DATABASE_NAMESPACE: "jogo-de-cartas-pvp-default-rtdb",
    });

    const childEnv = {
      ...process.env,
      FIREBASE_V2_RTDB_EMULATOR: "127.0.0.1:9001",
      FIREBASE_V2_AUTH_EMULATOR: "127.0.0.1:9099",
      AUTHORITATIVE_BRIDGE_URL: srv.url,
    };

    const exitCode = await new Promise((resolve, reject) => {
      const child = spawn("npx", ["playwright", "test", "tests/e2e/pvp-authoritative-ui.spec.ts"], {
        env: childEnv,
        stdio: "inherit",
      });
      child.on("error", reject);
      child.on("exit", (code) => resolve(code ?? 1));
    });

    process.exitCode = exitCode;
  } finally {
    if (srv) await srv.close().catch(() => {});
    await vite.close().catch(() => {});
  }
}

if (process.argv.includes("--run-ui")) {
  await runInsideEmulators();
} else {
  const env = { ...process.env };
  const brewJavaHome = "/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home";

  const hasWorkingJava = (curEnv) =>
    spawnSync("java", ["-version"], { env: curEnv, stdio: "ignore" }).status === 0;

  if (!hasWorkingJava(env) && fs.existsSync(brewJavaHome)) {
    env.JAVA_HOME = brewJavaHome;
    env.PATH = `${brewJavaHome}/bin:${env.PATH ?? ""}`;
  }

  if (!hasWorkingJava(env)) {
    console.error("Java Runtime (OpenJDK 21+) não encontrado para o emulador oficial v2.");
    process.exit(1);
  }

  const res = spawnSync(
    "firebase",
    [
      "emulators:exec",
      "--config",
      "firebase.emulators.v2.local.json",
      "--project",
      "jogo-de-cartas-pvp",
      "--only",
      "auth,database",
      "node scripts/run-authoritative-ui-e2e.mjs --run-ui",
    ],
    {
      env,
      stdio: "inherit",
    },
  );

  process.exit(res.status ?? 1);
}
