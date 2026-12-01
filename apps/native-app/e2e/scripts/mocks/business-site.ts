// The site API of every business site an e2e build connects to, under
// `/sites/<slug>/api` (EXPO_PUBLIC_FINITO_SITES_URL is `<mock>/sites`,
// point-at-mocks.ts), as apps/business-site answers it. A flow cannot call
// the mock, so it decides by the request: the pairing code `used` is refused
// as a code already spent, any other pairs. Every site serves `manifest`,
// and remembers the last push it took, by the site's own stale rule, whose
// version `GET` answers, so the Website tab reads the site as live once the
// publish job has pushed.
import {
  isStaleSiteContent,
  type SiteContent,
  type SiteTemplateManifest,
  siteContentSchema,
} from "@payky/core/integrations/business-site/site-template-contract"
import type { MockHandler } from "./mock-handler.ts"

const TOKEN = "e2e-site-token"

const manifest: SiteTemplateManifest = {
  contract: 1,
  template: "basic",
  revision: "1",
  name: { en: "Basic" },
  fields: [
    {
      key: "name",
      type: "text",
      required: true,
      label: { en: "Business name" },
    },
    { key: "about", type: "longText", label: { en: "About the business" } },
    { key: "email", type: "email", label: { en: "Email" } },
    {
      key: "showMap",
      type: "boolean",
      default: true,
      label: { en: "Link the address to a map" },
    },
    { key: "hours", type: "openingHours", label: { en: "Opening hours" } },
    { key: "menu", type: "offer", label: { en: "Menu" } },
  ],
}

/** The last push each slug took. */
const pushes = new Map<string, SiteContent>()

export const businessSiteMock: MockHandler = async (request, url) => {
  const match = /^\/sites\/([a-z0-9-]+)\/api(?:\/(pair|content))?$/u.exec(
    url.pathname
  )
  if (match === null) return undefined
  const [, slug = "", endpoint] = match
  const siteUrl = `${url.origin}/sites/${slug}`

  if (endpoint === "pair" && request.method === "POST") {
    const { code } = (await request.json()) as { readonly code?: string }
    return Response.json(
      code === "used"
        ? { status: "invalid" }
        : { status: "paired", token: TOKEN, url: siteUrl, manifest }
    )
  }

  if (request.headers.get("authorization") !== `Bearer ${TOKEN}`)
    return new Response("unauthorized", { status: 401 })

  if (endpoint === undefined && request.method === "GET")
    return Response.json({
      status: "active",
      url: siteUrl,
      manifest,
      contentVersion: pushes.get(slug)?.version ?? null,
    })

  if (endpoint === "content" && request.method === "PUT") {
    const content = siteContentSchema(manifest).safeParse(await request.json())
    if (!content.success) return new Response("invalid", { status: 422 })
    const stored = pushes.get(slug)
    const stale =
      stored !== undefined &&
      isStaleSiteContent(content.data.versions, stored.versions)
    if (!stale) pushes.set(slug, content.data)
    return Response.json({
      status: stale ? "stale" : "saved",
      manifestRevision: manifest.revision,
    })
  }

  return undefined
}
