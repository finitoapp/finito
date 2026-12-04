import type { TamaguiBuildOptions } from "tamagui"

export default {
  components: ["tamagui"],
  config: "./tamagui.config.ts",
  experimental: { nativeFastPath: true },
} satisfies TamaguiBuildOptions
