import type { FetchDep } from "../../deps.ts"
import {
  type SiteContent,
  type SiteTemplateManifest,
  SiteTemplateManifestSchema,
} from "../../integrations/business-site/site-template-contract.ts"

export const sitesUrl = "https://sites.finito.fit"

export const siteUrl = (slug = "bistro") => `${sitesUrl}/${slug}`

export const pairingLink = (slug = "bistro", code = "pairing-code") =>
  `${siteUrl(slug)}#pair=${code}`

/** The `basic`-like manifest at `revision`, with `extraFields` at its end. */
export const siteManifest = (
  revision = "1",
  extraFields: ReadonlyArray<object> = []
): SiteTemplateManifest =>
  SiteTemplateManifestSchema.parse({
    contract: 1,
    template: "basic",
    revision,
    name: { en: "Basic" },
    fields: [
      { key: "name", type: "text", label: { en: "Name" }, required: true },
      { key: "showMap", type: "boolean", label: { en: "Map" } },
      {
        key: "colorScheme",
        type: "select",
        label: { en: "Colours" },
        options: [
          { value: "light", label: { en: "Light" } },
          { value: "dark", label: { en: "Dark" } },
        ],
      },
      { key: "menu", type: "offer", label: { en: "Menu" } },
      { key: "hours", type: "openingHours", label: { en: "Hours" } },
      ...extraFields,
    ],
  })

/**
 * The site API of every site under `sitesUrl`, in memory: pairing hands out
 * `token` and `manifest`, a push is recorded and answered by `publish`
 * (throw for a network failure), and a read answers `manifest`.
 */
export const createFakeSites = () => {
  const sites = {
    token: "site-token-1",
    manifest: siteManifest(),
    pairing: "paired" as "paired" | "invalid",
    publish: (): Response =>
      Response.json({
        status: "saved",
        manifestRevision: sites.manifest.revision,
      }),
    pushes: [] as Array<{
      readonly slug: string
      readonly authorization: string | null
      readonly content: SiteContent
    }>,
    reads: [] as Array<string>,
  }

  const fetch: FetchDep["fetch"] = async (input, init) => {
    const url = new URL(String(input))
    const [, slug, api, endpoint] = url.pathname.split("/")
    if (url.origin !== sitesUrl || slug === undefined || api !== "api")
      return new Response("not found", { status: 404 })

    if (endpoint === "pair")
      return Response.json(
        sites.pairing === "invalid"
          ? { status: "invalid" }
          : {
              status: "paired",
              token: sites.token,
              url: siteUrl(slug),
              manifest: sites.manifest,
            }
      )
    if (endpoint === "content") {
      sites.pushes.push({
        slug,
        authorization: new Headers(init?.headers).get("authorization"),
        content: JSON.parse(String(init?.body)),
      })
      return sites.publish()
    }
    sites.reads.push(slug)
    return Response.json({
      status: "active",
      url: siteUrl(slug),
      manifest: sites.manifest,
      contentVersion: null,
    })
  }

  return { sites, deps: { fetch } satisfies FetchDep }
}
