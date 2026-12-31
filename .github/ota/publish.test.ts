// Run by .github/workflows/ota.yml beside the eoas sources, before signing.
import { expect, test } from "bun:test"
import { generateKeyPairSync, verify } from "node:crypto"
import { mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { publish } from "./publish"

const { privateKey, publicKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
})
const runtime = "a".repeat(40)
const channel = "production"
const config = { name: "Finito", extra: { commit: "bbbbbbbb" } }

for (const scenario of [
  "publishes",
  "unchanged",
  "wrong channel",
  "wrong bundle",
  "wrong config",
  "wrong runtime",
  "unsigned",
]) {
  test(scenario, async () => {
    const dir = await mkdtemp(join(tmpdir(), "ota-"))
    await writeFile(
      join(dir, "metadata.json"),
      JSON.stringify({
        version: 0,
        bundler: "metro",
        fileMetadata: { android: { bundle: "index.hbc", assets: [] } },
      })
    )
    await writeFile(join(dir, "index.hbc"), "test bundle")
    await writeFile(join(dir, "expoConfig.json"), JSON.stringify(config))
    let manifest = ""
    let message = ""
    let uploaded = false
    let signed = false
    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(request) {
        const { pathname, origin } = new URL(request.url)
        if (pathname === `/requestUploadUrl/${channel}`) {
          if (scenario === "unchanged")
            return new Response(null, { status: 406 })
          const body = await request.json()
          message = body.message
          const launchAsset = body.files.find(
            (file: { role: string }) => file.role === "launch"
          )
          if (scenario === "wrong bundle") launchAsset.hash = "wrong"
          const branch = scenario === "wrong channel" ? "edge" : channel
          manifest = JSON.stringify({
            runtimeVersion:
              scenario === "wrong runtime" ? "b".repeat(40) : runtime,
            launchAsset,
            assets: [],
            metadata: { branch },
            extra: {
              expoClient: scenario === "wrong config" ? {} : config,
              branch,
            },
          })
          return Response.json({
            updateId: 123,
            uploadRequests: [
              {
                requestUploadUrl: `${origin}/uploadLocalFile`,
                fileName: "index.hbc",
                originalFileName: "index.hbc",
                filePath: "index.hbc",
              },
            ],
          })
        }
        if (pathname === "/uploadLocalFile") {
          const file = (await request.formData()).get("index.hbc")
          uploaded =
            file instanceof File && (await file.text()) === "test bundle"
          return new Response()
        }
        if (pathname === `/markUpdateAsUploaded/${channel}` && uploaded) {
          if (scenario === "unsigned")
            return Response.json({ updateUUID: "test-id" })
          const text = await request.text()
          if (text === "")
            return Response.json(
              { updateId: "123", body: manifest },
              { status: 428 }
            )
          const { signature, body } = JSON.parse(text)
          signed =
            body === manifest &&
            verify(
              "sha256",
              Buffer.from(body),
              publicKey,
              Buffer.from(signature, "base64")
            )
          return Response.json({ updateUUID: "test-id" })
        }
        return new Response(null, { status: 400 })
      },
    })
    try {
      const result = publish({
        base: server.url.origin,
        channel,
        token: "test",
        runtime,
        commit: "b".repeat(40),
        message: "What changed",
        dir,
        privateKey,
      })
      if (scenario.startsWith("wrong") || scenario === "unsigned")
        await expect(result).rejects.toThrow()
      else
        expect(await result).toBe(scenario === "publishes" ? "test-id" : null)
      expect(signed).toBe(scenario === "publishes")
      if (scenario === "publishes") expect(message).toBe("What changed")
    } finally {
      server.stop(true)
      await rm(dir, { recursive: true, force: true })
    }
  })
}
