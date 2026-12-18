/**
 * The digital receipt viewer, https://uctenka.finito.fit (document-link/0004):
 * a static page that opens the receipt a link's fragment names. The fragment
 * carries the receipt's owner secret and never reaches a server; the page
 * reads the receipt from the relays itself, in an in-memory Evolu.
 *
 * Deploy: a Vercel project with root `apps/document-link` and outside
 * workspace inputs enabled; `vercel.json` builds it from the repository root
 * (`bun run build:document-link`) and serves `dist` as a single page.
 * Locally: `bun run dev:document-link`; `VITE_DOCUMENT_LINK_RELAY_URLS` points
 * the read at other relays (see `src/core/app-env.ts`).
 */
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { App } from "./app.tsx"
import { applyLanguageToDocument } from "./i18n.ts"
import "./styles.css"

applyLanguageToDocument()

const root = document.getElementById("root")
if (root === null) throw new Error("No #root element")

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>
)
