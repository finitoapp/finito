import type { InferRow, SharedOwner } from "@evolu/common"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { useNow } from "@payky/app-shared/use-now"
import { catalogCategoriesQuery } from "@payky/core/modules/catalog-category/catalog-category-queries"
import { catalogItemsQuery } from "@payky/core/modules/catalog-item/catalog-item-queries"
import { createOffer } from "@payky/core/modules/offer/offer-actions"
import { offersQuery } from "@payky/core/modules/offer/offer-queries"
import type { OfferStatus } from "@payky/core/modules/offer/offer-types"
import {
  type OfferGroup,
  offerGroup,
  offerValidityPreset,
} from "@payky/core/modules/offer/offer-utils"
import { NonEmptyString255Schema } from "@payky/core/modules/shared/schema"
import { Redirect } from "expo-router"
import { useAtomValue } from "jotai"
import CalendarCheck from "lucide-react-native/icons/calendar-check"
import FilePlus from "lucide-react-native/icons/file-plus"
import LayoutList from "lucide-react-native/icons/layout-list"
import Plus from "lucide-react-native/icons/plus"
import Utensils from "lucide-react-native/icons/utensils"
import { useState } from "react"
import { Text, XStack, YStack } from "tamagui"
import { offerOwnerAtom } from "../../atoms/offer.ts"
import { EmptyState } from "../../components/empty-state.tsx"
import { FadeHeader } from "../../components/fade-header.tsx"
import { MenuBarSpacer } from "../../components/menu-nav.tsx"
import { Screen } from "../../components/screen.tsx"
import { Badge, type BadgeProps } from "../../components/ui/badge.tsx"
import { Button } from "../../components/ui/button.tsx"
import {
  Collapsible,
  CollapsibleChevron,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../../components/ui/collapsible.tsx"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import {
  VerticalNav,
  type VerticalNavItem,
  VerticalNavRow,
  VerticalNavShell,
} from "../../components/vertical-nav.tsx"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { useFeatureEnabled } from "../../hooks/use-feature-enabled.ts"
import { useOpenDetail } from "../../hooks/use-open-detail.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import { catalogSections } from "./catalog-sections.ts"
import { offerNameDate } from "./offer-name.ts"
import { useFormatValidity } from "./use-format-validity.ts"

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
  const owner = useAtomValue(offerOwnerAtom)
  // The list and the new menu's catalog in one round trip.
  usePreloadEvoluQueries([
    offersQuery(owner.id),
    catalogItemsQuery,
    catalogCategoriesQuery,
  ])
  const [choosing, setChoosing] = useState(false)
  const create = () => setChoosing(true)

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
            <Icon icon={Plus} color="accent-text" />
          </Button>
        }
      />
      <OfferList owner={owner} onCreate={create} />
      <NewOfferDialog
        owner={owner}
        open={choosing}
        onClose={() => setChoosing(false)}
      />
    </Screen>
  )
}

type NewOfferKind = "empty" | "today" | "catalog"

/**
 * A new menu in one tap, named by today's date without the year, today's
 * daily menu as such (rename it in the offer): empty, valid all of today
 * (offer/0010), or a section per catalog category with its items, written
 * with the offer in one batch (offer/0012). It then opens as any offer
 * does.
 */
function NewOfferDialog({
  owner,
  open,
  onClose,
}: {
  readonly owner: SharedOwner
  readonly open: boolean
  readonly onClose: () => void
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const runToast = useRunToast()
  const openDetail = useOpenDetail()
  const { data: items } = useEvoluQuery(catalogItemsQuery)
  const { data: categories } = useEvoluQuery(catalogCategoriesQuery)
  const sections = catalogSections(items, categories)

  const create = (kind: NewOfferKind) => {
    onClose()
    void runToast(async (run) => {
      const now = Date.now()
      const date = offerNameDate(now, locale)
      const name = NonEmptyString255Schema.parse(
        t(kind === "today" ? "offers.dailyName" : "offers.defaultName", {
          date,
        })
      )
      const id = await run.ok(
        createOffer({
          owner,
          name,
          ...(kind === "today"
            ? { validity: offerValidityPreset("today", now) }
            : {}),
          ...(kind === "catalog"
            ? {
                sections: sections.map((section) => ({
                  name:
                    section.name ??
                    NonEmptyString255Schema.parse(t("offers.catalog.other")),
                  lines: section.items,
                })),
              }
            : {}),
        })
      )
      openDetail(`/offers/${id}`)
    })
  }

  const choice = (
    kind: NewOfferKind,
    icon: VerticalNavItem["icon"],
    titleKey: TranslationKey,
    descriptionKey: TranslationKey,
    disabled = false
  ): VerticalNavItem => ({
    kind: "button",
    id: kind,
    icon,
    disabled,
    disableAction: true,
    accessibilityLabel: `${t(titleKey)}, ${t(descriptionKey)}`,
    label: (
      <YStack gap={4}>
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          fontWeight={fontWeight.medium}
        >
          {t(titleKey)}
        </Text>
        <Text
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          color="muted-foreground"
        >
          {t(descriptionKey)}
        </Text>
      </YStack>
    ),
    onPress: () => create(kind),
  })

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      <DialogContent closeLabel={t("dialog.close")}>
        <DialogHeader>
          <DialogTitle>{t("offers.new")}</DialogTitle>
        </DialogHeader>
        <VerticalNav
          items={[
            choice(
              "empty",
              <Icon icon={FilePlus} />,
              "offers.newMenu.empty.title",
              "offers.newMenu.empty.description"
            ),
            choice(
              "today",
              <Icon icon={CalendarCheck} />,
              "offers.newMenu.today.title",
              "offers.newMenu.today.description"
            ),
            choice(
              "catalog",
              <Icon icon={LayoutList} />,
              "offers.newMenu.catalog.title",
              sections.length === 0
                ? "offers.newMenu.catalog.noItems"
                : "offers.newMenu.catalog.description",
              sections.length === 0
            ),
          ]}
        />
      </DialogContent>
    </Dialog>
  )
}

type ListedOffer = InferRow<ReturnType<typeof offersQuery>>

/** The groups in the order the list shows them (offer/0011). */
const groupOrder = [
  "live",
  "scheduled",
  "draft",
  "past",
] as const satisfies ReadonlyArray<OfferGroup>

const groupTitleKeys = {
  live: "offers.group.live",
  scheduled: "offers.group.scheduled",
  draft: "offers.group.draft",
  past: "offers.group.past",
} as const satisfies Record<OfferGroup, TranslationKey>

/**
 * A past offer's status; the other groups' headings already say it, so only
 * a past one, which may have been published or not, carries a badge.
 */
const statusBadges = {
  draft: { labelKey: "offers.status.draft", variant: "outline" },
  published: { labelKey: "offers.status.published", variant: "secondary" },
} as const satisfies Record<
  OfferStatus,
  {
    readonly labelKey: TranslationKey
    readonly variant: NonNullable<BadgeProps["variant"]>
  }
>

/** An offer's row: its name, its validity under it, and a past one's status. */
const useOfferItem = () => {
  const { t } = useTranslation()
  const formatValidity = useFormatValidity()
  return (offer: ListedOffer, withStatus: boolean): VerticalNavItem => {
    const badge = withStatus ? statusBadges[offer.status] : null
    const status = badge === null ? null : t(badge.labelKey)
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
          {badge === null || status === null ? null : (
            <Badge variant={badge.variant} label={status} />
          )}
        </XStack>
      ),
    }
  }
}

/**
 * The offers filed by `offerGroup` (offer/0011), a card per group that has
 * any: live now, scheduled, drafts, and past, folded away under its count.
 */
function OfferList({
  owner,
  onCreate,
}: {
  readonly owner: SharedOwner
  readonly onCreate: () => void
}) {
  const { t } = useTranslation()
  const offerItem = useOfferItem()
  const { data: offers } = useEvoluQuery(offersQuery(owner.id))
  // Renders again when an offer's validity starts or ends, which moves it
  // to another group.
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

  return groupOrder.map((group) => {
    const inGroup = offers.filter((offer) => offerGroup(offer, now) === group)
    if (inGroup.length === 0) return null
    return group === "past" ? (
      <PastOffers
        key={group}
        items={inGroup.map((offer) => offerItem(offer, true))}
      />
    ) : (
      <VerticalNav
        key={group}
        title={t(groupTitleKeys[group])}
        items={inGroup.map((offer) => offerItem(offer, false))}
      />
    )
  })
}

/**
 * The past offers, folded under their heading and count until opened: the
 * heading sits above the card as a `Section`'s does (design/0005), and the
 * card shows only while open.
 */
function PastOffers({
  items,
}: {
  readonly items: ReadonlyArray<VerticalNavItem>
}) {
  return (
    <Collapsible>
      <YStack gap={8}>
        <PastOffersTrigger count={items.length} />
        <CollapsibleContent>
          <VerticalNavShell>
            {items.map((item, index) => (
              <VerticalNavRow key={item.id} item={item} first={index === 0} />
            ))}
          </VerticalNavShell>
        </CollapsibleContent>
      </YStack>
    </Collapsible>
  )
}

/** A `Section` heading that folds its card, the chevron at its end. */
function PastOffersTrigger({ count }: { readonly count: number }) {
  const { t } = useTranslation()
  return (
    <CollapsibleTrigger>
      <XStack items="center" gap={8} px={4}>
        <Text
          role="heading"
          flex={1}
          minW={0}
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          fontWeight={fontWeight.semibold}
          color="muted-foreground"
        >
          {t(groupTitleKeys.past, { count })}
        </Text>
        <CollapsibleChevron size={16} color="muted-foreground" />
      </XStack>
    </CollapsibleTrigger>
  )
}
