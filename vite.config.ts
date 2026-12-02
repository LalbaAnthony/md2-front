import { readFileSync } from "node:fs";
import tailwindcss from "@tailwindcss/vite";
import vue from "@vitejs/plugin-vue";
import { defineConfig, loadEnv } from "vite";
import { z } from "zod";
import { parseBuildEnv } from "./src/validation/config";

const packageManifestSchema = z.object({ version: z.string().min(1) });

const readPackageVersion = (): string => {
  const manifestText = readFileSync(new URL("./package.json", import.meta.url), "utf8");
  return packageManifestSchema.parse(JSON.parse(manifestText)).version;
};

export default defineConfig(({ mode }) => {
  const version = readPackageVersion();
  const env = loadEnv(mode, import.meta.dirname, "VITE_");
  const checked = parseBuildEnv({ ...env, VITE_APP_VERSION: version });
  if (!checked.ok) {
    throw new Error(`Invalid build configuration: ${checked.issues.join("; ")}`);
  }
  return {
    plugins: [vue(), tailwindcss()],
    define: {
      "import.meta.env.VITE_APP_VERSION": JSON.stringify(version),
    },
  };
});
