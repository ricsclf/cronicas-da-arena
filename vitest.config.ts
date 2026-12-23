import { defineConfig } from "vitest/config";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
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
      "@server": path.resolve(__dirname, "src/server"),
    },
  },
  test: {
    environment: "node",
    include: ["tests/engine/**/*.test.ts", "tests/server/**/*.test.ts", "tests/unit/**/*.test.ts"],
  },
});
