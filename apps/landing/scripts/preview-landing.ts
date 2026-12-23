import { createReadStream } from "node:fs"
import { stat } from "node:fs/promises"
import { createServer } from "node:http"
import { extname, resolve, sep } from "node:path"

/**
 * Serves the static export (`out/`) as the Vercel project does
 * (`vercel.json`): `/landing/...` from the export's root, addresses without
 * `.html`, and `/landing.txt` as the export's `index.txt`. The e2e run and the web app's dev proxy reach it on port 5175.
 */
const root = resolve(import.meta.dirname, "../out")

const contentTypes: Readonly<Record<string, string>> = {
  ".html": "text/html; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".xml": "application/xml",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
}

const candidates = (pathname: string): ReadonlyArray<string> => {
  // `/landing.txt` is Payky's home page's payload, which the router asks
  // for outside the `basePath`.
  if (pathname === "/landing.txt") return ["/index.txt"]
  const path = pathname.replace(/^\/landing(?=\/|$)/u, "") || "/"
  return path === "/"
    ? ["/index.html"]
    : [path, `${path}.html`, `${path}/index.html`]
}

const isFile = async (path: string) =>
  (await stat(path).catch(() => undefined))?.isFile() === true

createServer(async (request, response) => {
  const { pathname } = new URL(request.url ?? "/", "http://127.0.0.1")
  for (const candidate of candidates(decodeURIComponent(pathname))) {
    const file = resolve(root, `.${candidate}`)
    if (file.startsWith(`${root}${sep}`) && (await isFile(file))) {
      response.writeHead(200, {
        "content-type":
          contentTypes[extname(file)] ?? "application/octet-stream",
      })
      createReadStream(file).pipe(response)
      return
    }
  }
  // As Vercel answers a miss (landing/0024).
  response.writeHead(404, { "content-type": contentTypes[".html"] })
  createReadStream(resolve(root, "404.html")).pipe(response)
}).listen(5175, "127.0.0.1", () => {
  console.log("Landing preview on http://127.0.0.1:5175")
})
