const { getDefaultConfig } = require("expo/metro-config")
const path = require("node:path")

const config = getDefaultConfig(__dirname)

// Workspace packages (@payky/app-shared) declare react, jotai and TanStack
// Query as peers, so Bun gives them their own copy, bound to the web app's
// React; a second copy in the bundle breaks hooks, the jotai store and the
// QueryClient context ("No QueryClient set"). Resolve every such peer from
// this app for every importer, taking the list from the package itself so a
// new peer is covered without touching this file.
const appOrigin = path.join(__dirname, "package.json")
const sharedPeers = Object.keys(
  require("../../packages/app-shared/package.json").peerDependencies
)
const isSharedPeer = (moduleName) =>
  sharedPeers.some(
    (peer) => moduleName === peer || moduleName.startsWith(`${peer}/`)
  )
// Pure-JS code the Spark SDK and Evolu run on every start and payment, which
// a payment terminal's JS thread took seconds for: the Spark SDK's
// cryptography (`@noble/curves` 1.x and `@noble/hashes`, which its
// `@scure/bip32` and `@scure/btc-signer` share), Evolu's `@noble/hashes`
// HMAC, and the `js-base64` decoding of the Spark SDK's gRPC answers. On
// Android every import that resolves to one of these modules gets its
// wrapper, which does the costly part natively (curve points on
// libsecp256k1, HMAC and base64 on Android's own code) and reaches the module
// itself, as its package resolves it, as `<origin>:<module>`.
const wrapperOrigins = {
  spark: "@buildonspark/spark-sdk",
  evolu: "@evolu/common",
}
const moduleWrappers = [
  ["spark:@noble/curves/secp256k1", "src/platform/spark-noble-secp256k1.ts"],
  ["spark:@noble/hashes/hmac", "src/platform/spark-noble-hmac.ts"],
  ["evolu:@noble/hashes/hmac.js", "src/platform/evolu-noble-hmac.ts"],
  ["spark:js-base64", "src/platform/spark-js-base64.ts"],
]
const coreOrigin = path.join(__dirname, "../../packages/core/package.json")
// `<origin>:<module>` as that origin's package resolves the module, or null
// for any other name.
const resolveFromOrigin = (context, moduleName, platform) => {
  const [origin, ...rest] = moduleName.split(":")
  const originPackage = wrapperOrigins[origin]
  if (originPackage === undefined || rest.length === 0) return null
  const entry = context.resolveRequest(
    { ...context, originModulePath: coreOrigin },
    originPackage,
    platform
  )
  return context.resolveRequest(
    { ...context, originModulePath: entry.filePath },
    rest.join(":"),
    platform
  )
}
// The wrappers by the file each module resolves to, for an ESM import and for
// a require, which resolve a package's exports to different files.
const wrapperByPath = new Map()

config.resolver.assetExts.push("wasm")
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const fromOrigin =
    platform === "android"
      ? resolveFromOrigin(context, moduleName, platform)
      : null
  if (fromOrigin !== null) return fromOrigin
  // Unlinked on Android (`react-native.config.js`), so no JS may reach it;
  // react-native-nitro-modules then finds it missing, as it allows for.
  if (
    platform === "android" &&
    (moduleName === "react-native-worklets" ||
      moduleName.startsWith("react-native-worklets/"))
  )
    return { type: "empty" }
  // @evolu/sqlite-wasm finds its binary at `new URL("../wasm/sqlite3.wasm",
  // import.meta.url)`, which Metro neither emits nor can resolve in a worker.
  // On web its WasmUrl.js is swapped for one that requires the binary as an
  // asset, which Metro emits and returns the URL of.
  if (
    platform === "web" &&
    moduleName === "./WasmUrl.js" &&
    context.originModulePath.includes(
      `${path.sep}@evolu${path.sep}sqlite-wasm${path.sep}`
    )
  )
    return {
      type: "sourceFile",
      filePath: path.join(__dirname, "src/platform/sqlite-wasm-url.web.ts"),
    }
  if (moduleName === "@evolu/sqlite-wasm/sqlite3.wasm") {
    const entry = context.resolveRequest(
      context,
      "@evolu/sqlite-wasm",
      platform
    )
    return {
      type: "assetFiles",
      filePaths: [
        path.join(path.dirname(entry.filePath), "../wasm/sqlite3.wasm"),
      ],
    }
  }
  const fromApp = isSharedPeer(moduleName)
    ? { ...context, originModulePath: appOrigin }
    : context
  // @evolu/web names its workers `new URL("Db.worker.js", import.meta.url)`,
  // which a browser and Vite read as relative and Metro as a package name.
  const evoluWorker =
    /^(Db|Shared)\.worker\.js$/.test(moduleName) &&
    context.originModulePath.includes(
      `${path.sep}@evolu${path.sep}web${path.sep}`
    )
  const resolution = fromApp.resolveRequest(
    fromApp,
    evoluWorker ? `./${moduleName}` : moduleName,
    platform
  )
  if (platform === "android") {
    const isESMImport = context.isESMImport === true
    if (!wrapperByPath.has(isESMImport))
      wrapperByPath.set(
        isESMImport,
        new Map(
          moduleWrappers.map(([name, wrapper]) => [
            resolveFromOrigin(context, name, platform).filePath,
            path.join(__dirname, wrapper),
          ])
        )
      )
    const wrapper = wrapperByPath.get(isESMImport).get(resolution.filePath)
    if (wrapper) return { type: "sourceFile", filePath: wrapper }
  }
  return resolution
}

// Evaluates a module where it is first used rather than when the bundle
// loads: a cold start otherwise ran every route's module graph before the
// first screen (~0.2 s on the test phone). Side-effect imports, such as the
// polyfills entry.ts loads first, keep their place.
//
// Except in `@noble/hashes`, whose SHA-256 and RIPEMD-160 rounds call a helper
// from another of its modules (`rotr`, `Maj`) each time: inlined, every call
// went through `require`, a third of the time the Spark SDK and Evolu spend
// hashing (~0.1 s of a payment terminal's JS thread at start and again after
// each payment). Its modules import nothing else, so loading them up front
// costs nothing.
config.transformer.getTransformOptions = async () => ({
  transform: {
    experimentalImportSupport: true,
    inlineRequires: {
      blockList: Object.fromEntries(
        require("./metro-noble-hashes.cjs").map((file) => [file, true])
      ),
    },
  },
})

// Tamagui's compiler flattens styled views at build time. Its native style
// engine (`setNativeStyleEngine`) stays off: with it the kit's sheets and
// dialogs opened invisible on a device. Its options are tamagui.build.ts,
// found from `root` rather than the working directory Gradle bundles from.
// Only Android takes it: the PWA keeps the transformer it had, since only the
// terminal's build was measured and checked with it.
const babelTransformerPath = require.resolve(
  config.transformer.babelTransformerPath ?? "metro-babel-transformer"
)
const { withTamagui } = require("@tamagui/metro-plugin")
const compiled = withTamagui(config, { root: __dirname })
const nativeOnlyTransformer = path.join(
  __dirname,
  "node_modules/.cache/finito/native-only-babel-transformer.cjs"
)
require("node:fs").mkdirSync(path.dirname(nativeOnlyTransformer), {
  recursive: true,
})
require("node:fs").writeFileSync(
  nativeOnlyTransformer,
  `'use strict'
const web = require(${JSON.stringify(babelTransformerPath)})
const native = require(${JSON.stringify(compiled.transformer.babelTransformerPath)})
module.exports = {
  ...native,
  transform: (args) =>
    (args.options.platform === "web" ? web : native).transform(args),
  getCacheKey: () =>
    [web.getCacheKey?.() ?? "", native.getCacheKey?.() ?? ""].join(":"),
}
`
)
compiled.transformer.babelTransformerPath = nativeOnlyTransformer

module.exports = compiled
