import { defineConfig } from "vitest/config";

// The shared balance/economy configs live at the repository root, so the dev server and
// the build must be allowed to read one level up.
const workspaceRoot = new URL("..", import.meta.url).pathname;

export default defineConfig({
  base: "./",
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    fs: { allow: [workspaceRoot] },
  },
  build: {
    target: "es2022",
    outDir: "dist",
    emptyOutDir: true,
  },
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
  },
});
