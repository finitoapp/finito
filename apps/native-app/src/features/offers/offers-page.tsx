import type { OwnerId } from "@evolu/common"
import { formatDateTime, formatTime } from "@payky/app-shared/format-date"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { useNow } from "@payky/app-shared/use-now"
import { businessSiteConnectionsQuery } from "@payky/core/modules/business-site/business-site-queries"
import type { OfferRow } from "@payky/core/modules/offer/offer"
import { createOffer } from "@payky/core/modules/offer/offer-actions"
import { offersQuery } from "@payky/core/modules/offer/offer-queries"
import type { OfferStatus } from "@payky/core/modules/offer/offer-types"
import { isOfferLive } from "@payky/core/modules/offer/offer-utils"
import { isSameDay } from "date-fns"
import { Redirect, router } from "expo-router"
import { useAtomValue } from "jotai"
import Plus from "lucide-react-native/icons/plus"
import Utensils from "lucide-react-native/icons/utensils"
import { Suspense, useState } from "react"
import { Text, XStack, YStack } from "tamagui"
import { evoluAtom } from "../../atoms/evolu.ts"
import { offerOwnerAtom } from "../../atoms/offer.ts"
import { EmptyState } from "../../components/empty-state.tsx"
import { FadeHeader } from "../../components/fade-header.tsx"
import { MenuBarSpacer } from "../../components/menu-nav.tsx"
import { Screen } from "../../components/screen.tsx"
import { Badge, type BadgeProps } from "../../components/ui/badge.tsx"
import { Button } from "../../components/ui/button.tsx"
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../components/ui/card.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import { VerticalNav } from "../../components/vertical-nav.tsx"
import { showMenuRoot } from "../../core/menu-navigation.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useFeatureEnabled } from "../../hooks/use-feature-enabled.ts"
import { useOpenDetail } from "../../hooks/use-open-detail.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import { someSiteShowsAnOffer } from "../shared/site-connection.ts"
import { NameDialog } from "./name-dialog.tsx"

/**
 * The Offers tab, Finito only: the business's menus (offers), each written
 * under the account's offer owner (`offerOwnerAtom`) and shown on its
 * website while published and valid. A tab's root screen, so no Back, with
 * the bar under it, and only while the account's offers switch is on
 * (settings/0009); off, or in a demo account, which never syncs
 * (demo-data/0001), it sends the user home.
 */
export function OffersPage() {
  if (!useFeatureEnabled("offerEnabled")) return <Redirect href="/" />
  return <Offers />
}

function Offers() {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const openDetail = useOpenDetail()
  const owner = useAtomValue(offerOwnerAtom)
  const [creating, setCreating] = useState(false)
  const create = () => setCreating(true)

  return (
    <Screen footer={<MenuBarSpacer />}>
      <FadeHeader
        title={t("offers.title")}
        startAddon={null}
        endAddon={
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("offers.new")}
            onPress={create}
          >
            <Icon icon={Plus} color="primary" />
          </Button>
        }
      />
      <SiteHint />
      <OfferList owner={owner.id} onCreate={create} />
      <NameDialog
        request={
          creating
            ? {
                title: t("offers.new"),
                label: t("offers.name.label"),
                placeholder: t("offers.name.placeholder"),
                submitLabel: t("offers.create"),
                initial: "",
                onSubmit: (name) =>
                  runToast(async (run) => {
                    const id = await run.ok(createOffer({ owner, name }))
                    openDetail(`/offers/${id}`)
                  }),
              }
            : null
        }
        onClose={() => setCreating(false)}
      />
    </Screen>
  )
}

/** Each status's badge; `live` is a published offer valid now (`isOfferLive`). */
const statusBadges = {
  draft: { labelKey: "offers.status.draft", variant: "outline" },
  published: { labelKey: "offers.status.published", variant: "secondary" },
  live: { labelKey: "offers.status.live", variant: "default" },
} as const satisfies Record<
  OfferStatus | "live",
  {
    readonly labelKey: TranslationKey
    readonly variant: NonNullable<BadgeProps["variant"]>
  }
>

/**
 * An offer's validity on one line, in the device's locale: both ends, the
 * second one's time alone when they share a day, or the one end set; `null`
 * when it has none.
 */
const useFormatValidity = () => {
  const { t } = useTranslation()
  const locale = useLocale()
  const dateTime = (ms: number) => formatDateTime(new Date(ms), locale)
  return ({
    validFrom,
    validTo,
  }: Pick<OfferRow, "validFrom" | "validTo">): string | null => {
    if (validFrom !== null && validTo !== null)
      return isSameDay(validFrom, validTo)
        ? `${dateTime(validFrom)}–${formatTime(new Date(validTo), locale)}`
        : `${dateTime(validFrom)} – ${dateTime(validTo)}`
    if (validFrom !== null)
      return t("offers.validity.since", { date: dateTime(validFrom) })
    if (validTo !== null)
      return t("offers.validity.until", { date: dateTime(validTo) })
    return null
  }
}

function OfferList({
  owner,
  onCreate,
}: {
  readonly owner: OwnerId
  readonly onCreate: () => void
}) {
  const { t } = useTranslation()
  const formatValidity = useFormatValidity()
  const { data: offers } = useEvoluQuery(offersQuery(owner))
  // Renders again when an offer's validity starts or ends.
  const now = useNow(
    offers.flatMap((offer) => [offer.validFrom, offer.validTo])
  ).getTime()

  if (offers.length === 0)
    return (
      <EmptyState
        icon={Utensils}
        title={t("offers.empty.title")}
        description={t("offers.empty.description")}
        action={
          <Button label={t("offers.new")} iconStart={Plus} onPress={onCreate} />
        }
      />
    )

  return (
    <VerticalNav
      items={offers.map((offer) => {
        const badge =
          statusBadges[isOfferLive(offer, now) ? "live" : offer.status]
        const status = t(badge.labelKey)
        const validity = formatValidity(offer)
        return {
          kind: "link",
          id: offer.id,
          href: `/offers/${offer.id}`,
          accessibilityLabel: [offer.name, status, validity]
            .filter((part) => part !== null)
            .join(", "),
          label: (
            <XStack items="center" gap={8}>
              <YStack flex={1} minW={0} gap={2}>
                <Text
                  numberOfLines={1}
                  fontSize={fontSize.sm}
                  lineHeight={fontSize.sm}
                  fontWeight={fontWeight.medium}
                >
                  {offer.name}
                </Text>
                {validity === null ? null : (
                  <Text
                    numberOfLines={1}
                    fontSize={fontSize.xs}
                    lineHeight={fontSize.xs}
                    color="muted-foreground"
                  >
                    {validity}
                  </Text>
                )}
              </YStack>
              <Badge variant={badge.variant} label={status} />
            </XStack>
          ),
        }
      })}
    />
  )
}

/**
 * Offers show only on a website, so while it is off or no connected site's
 * form picks an offer a card says so and leads there: to the switch, or to
 * the Website tab.
 */
function SiteHint() {
  const { t } = useTranslation()
  return useFeatureEnabled("websiteEnabled") ? (
    <Suspense fallback={null}>
      <NoSiteShowsOffersHint />
    </Suspense>
  ) : (
    <SiteHintCard
      descriptionKey="offers.siteHint.off"
      action={t("offers.siteHint.switchOn")}
      onPress={() => router.push("/settings/features")}
    />
  )
}

function NoSiteShowsOffersHint() {
  const { t } = useTranslation()
  const ownerId = useAtomValue(evoluAtom).appOwner.id
  const { data: connections } = useEvoluQuery(
    businessSiteConnectionsQuery(ownerId)
  )
  return someSiteShowsAnOffer(connections) ? null : (
    <SiteHintCard
      descriptionKey="offers.siteHint.notShown"
      action={t("offers.siteHint.setUp")}
      onPress={() => showMenuRoot("/website")}
    />
  )
}

function SiteHintCard({
  descriptionKey,
  action,
  onPress,
}: {
  readonly descriptionKey: TranslationKey
  /** Already translated. */
  readonly action: string
  readonly onPress: () => void
}) {
  const { t } = useTranslation()
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("offers.siteHint.title")}</CardTitle>
        <CardDescription>{t(descriptionKey)}</CardDescription>
      </CardHeader>
      <CardFooter justify="flex-end">
        <Button variant="secondary" label={action} onPress={onPress} />
      </CardFooter>
    </Card>
  )
}
