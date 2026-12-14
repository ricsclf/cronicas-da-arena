import { spawnSync } from "node:child_process";
import fs from "node:fs";

const env = { ...process.env };
const brewJavaHome = "/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home";

function hasWorkingJava(curEnv) {
  const probe = spawnSync("java", ["-version"], { env: curEnv, stdio: "ignore" });
  return probe.status === 0;
}

if (!hasWorkingJava(env) && fs.existsSync(brewJavaHome)) {
  env.JAVA_HOME = brewJavaHome;
  env.PATH = `${brewJavaHome}/bin:${env.PATH ?? ""}`;
}

if (!hasWorkingJava(env)) {
  console.error("Java Runtime (OpenJDK 21+) não encontrado para o emulador oficial v2.");
  process.exit(1);
}

const cmd =
  "FIREBASE_V2_RTDB_EMULATOR=127.0.0.1:9001 FIREBASE_V2_AUTH_EMULATOR=127.0.0.1:9099 npx vitest run tests/server/authoritative-emulator.test.ts";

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
    cmd,
  ],
  {
    env,
    stdio: "inherit",
  },
);

process.exit(res.status ?? 1);
