import path from "node:path"
import { defineConfig } from "vitest/config"

export default defineConfig({
  // A Next build imports an image as its `StaticImageData`, not a URL.
  plugins: [
    {
      name: "landing-static-image",
      enforce: "pre",
      load(id) {
        if (!/\.(?:webp|png|jpg|svg)$/u.test(id)) return null
        const src = `/_next/static/media/${path.basename(id)}`
        return `export default ${JSON.stringify({ src, width: 1, height: 1 })}`
      },
    },
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      // Next's router outside Next (`src/testing/next-router.tsx`).
      "next/link": path.resolve(
        import.meta.dirname,
        "src/testing/next-router.tsx"
      ),
      "next/navigation": path.resolve(
        import.meta.dirname,
        "src/testing/next-router.tsx"
      ),
    },
  },
  test: {
    name: "landing",
    root: import.meta.dirname,
    setupFiles: ["../../packages/core/src/testing/setup.ts"],
  },
})
