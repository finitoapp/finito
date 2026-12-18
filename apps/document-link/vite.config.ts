import path from "node:path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

// https://vite.dev/config/
export default defineConfig({
  envDir: path.resolve(import.meta.dirname, "../.."),
  plugins: [react()],
  // Evolu's workers and SQLite's WASM are loaded by `new URL(..., import.meta.url)`,
  // which the dependency prebundle would move away from them.
  optimizeDeps: { exclude: ["@evolu/web", "@evolu/common"] },
  build: {
    rolldownOptions: {
      // ponytail: the repository's own packages, taken as free of import side
      // effects in this build only, so a module the viewer imports for one
      // function does not bring the app's whole schema (the printout's
      // picture helper, the tax document's types). If a core module ever
      // needs its import for an effect, name it here.
      treeshake: {
        moduleSideEffects: (id) =>
          !/\/packages\/(?:core|app-shared)\/src\//u.test(id),
      },
    },
  },
  test: {
    name: "document-link",
    root: import.meta.dirname,
  },
})
