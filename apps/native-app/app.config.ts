import { spawnSync } from "node:child_process"
import { createEnv } from "@t3-oss/env-core"
import type { ExpoConfig } from "expo/config"
import { z } from "zod"
import { version } from "../../package.json"

const buildEnv = createEnv({
  server: {
    // The web export's version with its commit off a release
    // (`getAppVersion`, set by scripts/build-web.ts); the APK keeps the
    // release version, from which its versionCode is derived.
    PAYKY_APP_VERSION: z.string().default(version),
    // The e2e builds (e2e/scripts/run.ts) run against the mock server.
    EXPO_PUBLIC_PAYKY_E2E: z.stringbool().default(false),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
})

const [year, month, micro] = version.split(".").map(Number) as [
  number,
  number,
  number,
]

// Expo embeds extra in the APK and each OTA manifest, outside the native fingerprint.
const commit = spawnSync("git", ["rev-parse", "HEAD"], {
  cwd: __dirname,
  encoding: "utf8",
})
  .stdout?.trim()
  .slice(0, 8)

export default {
  extra: { commit },
  name: "Finito",
  slug: "finito",
  scheme: "finito",
  version: buildEnv.PAYKY_APP_VERSION,
  platforms: ["android", "ios", "web"],
  userInterfaceStyle: "automatic",
  // React Compiler memoizes components and hooks at build time
  // (babel-preset-expo runs `babel-plugin-react-compiler` when Metro asks it
  // to), so a parent's render passes the children whose props did not
  // change. On a PAX A920Pro a navigation spent most of its JS time
  // rendering kit components that had not changed (2026-11-17,
  // docs/plans/background-jobs-performance.md). A component that breaks the
  // rules of React is left as written.
  experiments: { reactCompiler: true },
  // The PWA icon; launchers without adaptive icons use it as is.
  icon: "./assets/app-icon.png",
  ios: {
    bundleIdentifier: "fit.finito.app",
    supportsTablet: true,
  },
  android: {
    package: "fit.finito.app",
    // The PWA coin on a transparent background, sized to fill the launcher
    // mask (the visible 72 of 108 dp), so no backdrop shows around it.
    adaptiveIcon: {
      foregroundImage: "./assets/launcher-foreground.png",
      backgroundColor: "#00000000",
    },
    allowBackup: false,
    // Removed from the merged manifest: the prebuild template's storage and
    // overlay permissions, and screenshot detection, which Finito never does
    // (account/0010; `modules/finito-secure-screen` only sets FLAG_SECURE).
    // Files are picked through the system picker and shared through a
    // FileProvider, so nothing reads or writes shared storage.
    // Never block a permission a dependency's native module needs at start:
    // expo-screen-capture, since replaced, crashed v26.11.5 and v26.11.6 at
    // launch on Android 14+ without DETECT_SCREEN_CAPTURE.
    blockedPermissions: [
      "android.permission.READ_MEDIA_IMAGES",
      "android.permission.DETECT_SCREEN_CAPTURE",
      "android.permission.READ_EXTERNAL_STORAGE",
      "android.permission.WRITE_EXTERNAL_STORAGE",
      "android.permission.SYSTEM_ALERT_WINDOW",
    ],
    versionCode: year * 1_000_000 + month * 10_000 + micro,
  },
  // Over-the-air JS updates from our xprem server (ota/0002). The runtime is
  // the fingerprint of the native side (fingerprint.config.cjs), so an
  // update reaches every APK whose native code it was built for, whatever
  // its version. The server holds no key: each update is signed in CI after an
  // approval, or by `bun run ota`, with the private key of certs/certificate.pem,
  // and the app takes nothing that does not verify against the certificate.
  runtimeVersion: { policy: "fingerprint" },
  updates: {
    // The e2e builds must run the bundle they were built with.
    enabled: !buildEnv.EXPO_PUBLIC_PAYKY_E2E,
    url: "https://ota.finito.fit/manifest",
    codeSigningCertificate: "./certs/certificate.pem",
    codeSigningMetadata: { keyid: "main", alg: "rsa-v1_5-sha256" },
    // expo-updates sends only the headers a build declares. Every build asks
    // for production; Settings > About > Over-the-air updates switches a
    // device to edge (src/platform/ota-updates.ts). A per-build channel would
    // change the fingerprint and so split the runtime.
    requestHeaders: {
      "expo-app-id": "87451634-f18c-4439-bc47-005fb102ee73",
      "expo-channel-name": "production",
      "xprem-branch": "",
    },
  },
  plugins: [
    "expo-router",
    "expo-updates",
    [
      "expo-font",
      {
        // Manrope, Linky's typeface (its `packages/ui` config), built into
        // the APK under the family names tamagui.config.ts uses, so the first
        // render needs no font loading (useFonts took ~45 ms). The files are
        // Google Fonts' static faces (OFL) from `@expo-google-fonts/manrope`,
        // which Bun links into this app's node_modules as a direct dependency.
        android: {
          fonts: [
            ["Manrope", "400Regular", 400],
            ["ManropeSemiBold", "600SemiBold", 600],
            ["ManropeBold", "700Bold", 700],
          ].map(([fontFamily, face, weight]) => ({
            fontFamily: String(fontFamily),
            fontDefinitions: [
              {
                path: `./node_modules/@expo-google-fonts/manrope/${face}/Manrope_${face}.ttf`,
                weight: Number(weight),
              },
            ],
          })),
        },
      },
    ],
    [
      "expo-camera",
      {
        cameraPermission:
          "Finito uses the camera to scan payment, pairing and product codes.",
        microphonePermission: false,
        recordAudioAndroid: false,
      },
    ],
    [
      "react-native-nano-icons",
      {
        // The lucide icons a screen draws many of at once, as one font: each
        // icon is one native glyph view instead of an SVG view tree
        // (`src/components/lucide-glyph.tsx`). The `.woff2` is the PWA's.
        iconSets: [{ inputDir: "./assets/icons/lucide", web: true }],
      },
    ],
    // No organization/project/auth token: builds upload no source maps.
    "@sentry/react-native/expo",
    [
      "expo-splash-screen",
      {
        // The app icon on the theme's `background` (src/theme/themes.ts),
        // as AppLoader draws it. The app holds this splash until its first
        // screen is ready (app/_layout.tsx).
        image: "./assets/app-icon.png",
        imageWidth: 140,
        backgroundColor: "#f3f2ee",
        dark: { image: "./assets/app-icon.png", backgroundColor: "#0a0b0d" },
      },
    ],
    "./plugins/with-no-data-extraction.cjs",
    "./plugins/with-optional-hardware-features.cjs",
    "./plugins/with-hardware-key-events.cjs",
    "./plugins/with-cxx-native-animated.cjs",
    "./plugins/with-switchio-result-capture.cjs",
    "./plugins/with-library-compile-sdk.cjs",
    "./plugins/with-release-proguard-rules.cjs",
    "./plugins/with-release-signing.cjs",
    "./plugins/with-debug-app-id.cjs",
    "./plugins/with-e2e-cleartext.cjs",
  ],
} satisfies ExpoConfig
