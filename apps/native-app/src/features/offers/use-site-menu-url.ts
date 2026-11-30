import { businessSiteQuery } from "@payky/core/modules/business-site/business-site-queries"
import { useAtomValue } from "jotai"
import { businessSiteOwnerAtom } from "../../atoms/business-site.ts"
import { nativeEnv } from "../../core/native-env.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useSiteRegistration } from "../../hooks/use-site-registration.ts"

/**
 * Where guests read the offers: `<sites>/<slug>/menu` once the website is
 * saved and registered, `null` while it is not (no slug yet, or the site
 * refused or could not be reached), `undefined` while the registration is
 * still being asked. It reads the registration the Website tab and
 * `AppEvoluConsumers` run, so it adds no request of its own once one is
 * cached. Call it only while the website switch is on: reading the site
 * owner starts its sync.
 */
export function useSiteMenuUrl(): string | null | undefined {
  const owner = useAtomValue(businessSiteOwnerAtom)
  const [site] = useEvoluQuery(businessSiteQuery(owner.id)).data
  const slug = site?.slug ?? null
  const registration = useSiteRegistration({
    owner,
    slug,
    updatedAt: site?.updatedAt ?? null,
  })
  if (slug === null) return null
  if (registration.data === undefined)
    return registration.isError ? null : undefined
  return registration.data.status === "live"
    ? `${nativeEnv.EXPO_PUBLIC_FINITO_SITES_URL}/${slug}/menu`
    : null
}
