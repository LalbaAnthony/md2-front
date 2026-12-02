import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vitest/config";

const STRICT_THRESHOLDS = { lines: 95, branches: 95 };

export default defineConfig({
  plugins: [vue()],
  define: {
    "import.meta.env.VITE_APP_VERSION": JSON.stringify("0.1.0"),
  },
  test: {
    environment: "happy-dom",
    include: ["tests/{unit,component,architecture}/**/*.test.ts"],
    env: {
      VITE_API_BASE_URL: "http://localhost:3000",
      VITE_MAX_REQUEST_BYTES: "2000000",
      VITE_APP_COMMIT: "local",
    },
    restoreMocks: true,
    unstubGlobals: true,
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,vue}"],
      exclude: ["src/types/**", "src/main.ts"],
      thresholds: {
        lines: 85,
        branches: 85,
        "src/validation/**": STRICT_THRESHOLDS,
        "src/api/**": STRICT_THRESHOLDS,
        "src/conversion/**": STRICT_THRESHOLDS,
        "src/import/**": STRICT_THRESHOLDS,
      },
    },
  },
});
