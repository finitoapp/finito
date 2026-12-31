// Signs and publishes an exported update (.github/workflows/ota.yml, ota/0008).
// It runs beside the pinned eoas sources rather than through `eoas publish`,
// which would run Expo's config and Metro, and so the app's code and
// dependencies, in the process that holds the key. After Linky's
// .github/ota/publish.ts (github.com/linky-fit/linky, 0BSD).
import { createPrivateKey, type KeyObject, X509Certificate } from "node:crypto"
import { appendFileSync, readFileSync } from "node:fs"
import { basename, dirname, join } from "node:path"
import { isDeepStrictEqual } from "node:util"
import mime from "mime"
import {
  buildSourcemapUpload,
  buildUploadFiles,
  computeFilesRequests,
  NoChangesDetectedError,
  requestUploadUrls,
  resolveUploadRequests,
} from "./src/lib/assets"
import { RequestedPlatform } from "./src/lib/expoConfig"
import {
  expectManifestOf,
  postWithPublisherSignature,
} from "./src/lib/publisherSigning"
import { readUpdateUUID } from "./src/lib/updateMetadata"

// Finito on the server of ota.finito.fit, under the host it hands its upload
// URLs out on (apps/native-app/scripts/ota.sh).
const finito = "https://ota.linky.fit/87451634-f18c-4439-bc47-005fb102ee73"
const platform = RequestedPlatform.Android

/** The published update's id, or null when the channel already serves this bundle. */
export async function publish({
  base,
  channel,
  token,
  runtime,
  commit,
  message,
  dir,
  privateKey,
}: {
  readonly base: string
  readonly channel: "edge" | "production"
  readonly token: string
  readonly runtime: string
  readonly commit: string
  readonly message: string
  readonly dir: string
  readonly privateKey: KeyObject
}): Promise<string | null> {
  const manifest = await computeFilesRequests(
    dirname(dir),
    basename(dir),
    platform
  )
  const files = buildUploadFiles(manifest, platform)
  // Each channel serves the branch of its name.
  const upload = await requestUploadUrls({
    requestUploadUrl: `${base}/requestUploadUrl/${channel}`,
    auth: { token },
    body: { files, sourcemap: buildSourcemapUpload(manifest, platform) },
    runtimeVersion: runtime,
    platform,
    commitHash: commit,
    message,
    branch: channel,
  }).catch((error) => {
    if (error instanceof NoChangesDetectedError) return null
    throw error
  })
  if (upload === null) return null

  const auth = { Authorization: `Bearer ${token}` }
  const requests = await resolveUploadRequests({
    uploadRequests: upload.uploadRequests,
    exportDir: dir,
    manifest,
  })
  for (const { item, absolutePath, manifestEntry } of requests) {
    const file = Bun.file(absolutePath)
    // The token goes to the server itself only, never to its file storage.
    const local = item.requestUploadUrl.startsWith(`${base}/uploadLocalFile`)
    const form = new FormData()
    if (local) form.append(item.fileName, file, item.fileName)
    const response = await fetch(item.requestUploadUrl, {
      method: "PUT",
      redirect: "error",
      headers: local
        ? { ...item.headers, ...auth }
        : {
            "Content-Type":
              mime.getType(manifestEntry.ext) ?? "application/octet-stream",
            "Cache-Control": "max-age=31556926",
            ...item.headers,
          },
      body: local ? form : file,
    }).catch(() => {
      // The error would print the signed upload URL.
      throw new Error(`Upload of ${item.fileName} failed`)
    })
    if (!response.ok)
      throw new Error(`Upload of ${item.fileName} failed (${response.status})`)
  }

  const url = new URL(`${base}/markUpdateAsUploaded/${channel}`)
  url.search = new URLSearchParams({
    platform,
    runtimeVersion: runtime,
    updateId: upload.updateId,
  }).toString()
  const expectFiles = expectManifestOf(runtime, files)
  const config = JSON.parse(readFileSync(join(dir, "expoConfig.json"), "utf8"))
  let signed = false
  // The server says what to sign, so it signs nothing but this very update.
  const response = await postWithPublisherSignature(
    url.href,
    auth,
    privateKey,
    (body) => {
      expectFiles(body)
      const { metadata, extra } = JSON.parse(body)
      if (
        metadata?.branch !== channel ||
        extra?.branch !== channel ||
        !isDeepStrictEqual(extra.expoClient, config)
      )
        throw new Error("The server asked to sign another channel or config")
      signed = true
    }
  )
  if (response.status === 406) return null
  if (!response.ok || !signed)
    throw new Error(`The server took no signed update (${response.status})`)
  const id = await readUpdateUUID(response)
  if (id === undefined) throw new Error("The server named no published update")
  return id
}

if (import.meta.main) {
  const {
    CHANNEL: channel,
    EOO_TOKEN: token,
    OTA_SIGNING_KEY: key,
    COMMIT: commit = "",
    RUNTIME: runtime = "",
    MESSAGE: message = "",
    EXPORT_DIR: dir,
    CERTIFICATE: certificate,
    GITHUB_STEP_SUMMARY: summary,
  } = process.env
  if (!token || !key)
    throw new Error(
      "Set EOO_TOKEN and OTA_SIGNING_KEY in both ota environments (docs/releases.md)"
    )
  if (
    (channel !== "edge" && channel !== "production") ||
    !/^[0-9a-f]{40}$/.test(commit) ||
    !/^[0-9a-f]{40}$/.test(runtime) ||
    !dir ||
    !certificate ||
    !summary
  )
    throw new Error("Invalid inputs")
  const privateKey = createPrivateKey(key)
  if (!new X509Certificate(readFileSync(certificate)).checkPrivateKey(privateKey))
    throw new Error("OTA_SIGNING_KEY is not the key of the app's certificate")
  const id = await publish({
    base: finito,
    channel,
    token,
    runtime,
    commit,
    message,
    dir,
    privateKey,
  })
  const result =
    id === null
      ? `Nothing published: ${channel} already serves this bundle`
      : `Published ${id} to ${channel}`
  console.log(result)
  appendFileSync(summary, `${result}\n`)
}
