import type { SharedOwner } from "@evolu/common"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { catalogItemsQuery } from "@payky/core/modules/catalog-item/catalog-item-queries"
import { offerDetailQuery } from "@payky/core/modules/offer/offer-queries"
import {
  OfferId,
  type OfferLineId,
  type OfferSectionId,
} from "@payky/core/modules/offer/offer-types"
import { offerCatalogItemIds } from "@payky/core/modules/offer/offer-utils"
import { useLocalSearchParams } from "expo-router"
import { useAtomValue } from "jotai"
import X from "lucide-react-native/icons/x"
import { Fragment, useState } from "react"
import { Platform, useWindowDimensions } from "react-native"
import { Text, View, XStack, YStack } from "tamagui"
import { offerOwnerAtom } from "../../atoms/offer.ts"
import { FadeHeader } from "../../components/fade-header.tsx"
import { menuSidebarMinWidth } from "../../components/menu-nav.tsx"
import { NotFoundCard } from "../../components/not-found-card.tsx"
import { SafeAreaView } from "../../components/safe-area-view.tsx"
import {
  Screen,
  screenPadding,
  screenPaddingX,
} from "../../components/screen.tsx"
import { Button } from "../../components/ui/button.tsx"
import { Card, CardContent } from "../../components/ui/card.tsx"
import { Separator } from "../../components/ui/separator.tsx"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { control, fontSize, fontWeight } from "../../theme/tokens.ts"
import { useWriteQueue } from "../shared/use-write-queue.ts"
import { CatalogItemPicker } from "./catalog-item-picker.tsx"
import { CatalogPanel } from "./catalog-panel.tsx"
import { NewLineInput } from "./new-line-input.tsx"
import { OfferHeader } from "./offer-header.tsx"
import {
  type OfferDetail,
  type OfferDetailSection,
  OfferLineDialog,
  type OpenOfferLine,
} from "./offer-line-dialog.tsx"
import { NewSectionInput, SectionCard } from "./offer-section.tsx"

/**
 * From this width of the offer's own screen the catalog stands beside it
 * (navigation/0013: the window less the rail and the list, plus the
 * overlapped padding, so about 1270 px of window and up), below it in a sheet opened on a section.
 */
const CATALOG_PANEL_MIN_WIDTH = 900
const CATALOG_PANEL_WIDTH = 360
/** From this width of the sections' column, a line is a row edited in place. */
const TABLE_MIN_WIDTH = 520

/**
 * One offer, Finito only, from the Offers tab and over the rest of a wide
 * window beside the list of offers (navigation/0013): a bar pinned on top
 * with its name, validity, status, Publish and a menu of the rest
 * (`OfferHeader`), and under it its sections with their lines and a new
 * section named in place. Every change saves
 * itself under the offer owner; whatever is written here is public, earlier
 * versions included. The writes that append a section or a line, from the
 * catalog or the new section's name, run one after another (`enqueue`).
 *
 * The layout follows the screen's measured width, on a tablet or the web
 * only (a phone keeps the sheets): wide enough, the catalog stands beside
 * the sections and adds to the one picked (offer/0012), and each line is
 * edited in its row. Either way a section's lines are typed at its end
 * (`NewLineInput`, offer/0012), and a section just named takes the cursor
 * there (`focusSectionId`).
 */
export function OfferPage() {
  const { offerId } = useLocalSearchParams<{ offerId: string }>()
  const parsed = OfferId.safeParse(offerId)
  return parsed.success ? <OfferLoader id={parsed.data} /> : <OfferNotFound />
}

function OfferNotFound() {
  const { t } = useTranslation()
  return (
    <Screen>
      <FadeHeader title={t("offers.title")} />
      <NotFoundCard messageKey="offers.notFound" />
    </Screen>
  )
}

function OfferLoader({ id }: { readonly id: OfferId }) {
  const owner = useAtomValue(offerOwnerAtom)
  const detailQuery = offerDetailQuery(owner.id, id)
  // The offer, the switches the address reads and the currency a typed
  // line takes, and the catalog its new lines suggest.
  usePreloadEvoluQueries([detailQuery, settingsQuery, catalogItemsQuery])
  const [offer] = useEvoluQuery(detailQuery).data
  return offer === undefined ? (
    <OfferNotFound />
  ) : (
    <OfferEditor owner={owner} offer={offer} />
  )
}

/** A line of the offer, by id, with where it stands in its section. */
const findLine = (
  sections: ReadonlyArray<OfferDetailSection>,
  id: OfferLineId
): OpenOfferLine | null => {
  for (const section of sections) {
    const index = section.lines.findIndex((line) => line.id === id)
    const line = section.lines[index]
    if (line !== undefined)
      return {
        line,
        first: index === 0,
        last: index === section.lines.length - 1,
      }
  }
  return null
}

function OfferEditor({
  owner,
  offer,
}: {
  readonly owner: SharedOwner
  readonly offer: OfferDetail
}) {
  const { t } = useTranslation()
  const roomy = useWindowDimensions().width >= menuSidebarMinWidth
  const [width, setWidth] = useState(0)
  const panel = roomy && width >= CATALOG_PANEL_MIN_WIDTH
  // Only the web draws a scrollbar that takes room (`web-styles.web.ts`).
  const scrollbarApart = panel && Platform.OS === "web"
  const table =
    roomy &&
    width - (panel ? CATALOG_PANEL_WIDTH : 0) - 2 * screenPaddingX >=
      TABLE_MIN_WIDTH
  const [targetId, setTargetId] = useState<OfferSectionId | null>(null)
  // A deleted section is no target.
  const targetSection = offer.sections.find(
    (section) => section.id === targetId
  )
  const target = targetSection?.id ?? null
  const [openLineId, setOpenLineId] = useState<OfferLineId | null>(null)
  const [pickerSectionId, setPickerSectionId] = useState<OfferSectionId | null>(
    null
  )
  const enqueue = useWriteQueue()
  const [focusSectionId, setFocusSectionId] = useState<OfferSectionId | null>(
    null
  )
  const offerItemIds = offerCatalogItemIds(offer)

  return (
    <XStack
      flex={1}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <View
        flex={1}
        minW={0}
        // The web's 5 px scrollbar sits at the screen's end, which met the
        // catalog panel; with the panel beside it, the screen ends 3 px short
        // of it and pads its content 4, so the bar sits in the middle of the
        // 12 px between the sections and the panel.
        mr={scrollbarApart ? 3 : 0}
      >
        <Screen
          header={<OfferHeader key={offer.id} owner={owner} offer={offer} />}
          paddingEnd={scrollbarApart ? 4 : undefined}
        >
          {offer.sections.length === 0 ? (
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="muted-foreground"
              text="center"
            >
              {t(
                panel
                  ? "offers.sections.emptyWithCatalog"
                  : "offers.sections.empty"
              )}
            </Text>
          ) : null}
          {/* The whole menu in one card, a rule between its sections. */}
          <Card>
            {offer.sections.map((section, index) => (
              <Fragment key={section.id}>
                {index > 0 ? <Separator /> : null}
                <SectionCard
                  owner={owner}
                  section={section}
                  first={index === 0}
                  last={index === offer.sections.length - 1}
                  table={table}
                  selected={panel && section.id === target}
                  onToggleTarget={
                    panel
                      ? () =>
                          setTargetId(section.id === target ? null : section.id)
                      : undefined
                  }
                  newLine={
                    <NewLineInput
                      owner={owner}
                      sectionId={section.id}
                      inOffer={offerItemIds}
                      enqueue={enqueue}
                      focusRequested={section.id === focusSectionId}
                      onFocused={() => setFocusSectionId(null)}
                    />
                  }
                  onAddItems={() => setPickerSectionId(section.id)}
                  onOpenLine={setOpenLineId}
                />
              </Fragment>
            ))}
            {offer.sections.length === 0 ? null : <Separator />}
            <CardContent>
              <NewSectionInput
                owner={owner}
                offerId={offer.id}
                enqueue={enqueue}
                onAdded={(id) => {
                  setTargetId(id)
                  setFocusSectionId(id)
                }}
              />
            </CardContent>
          </Card>
          <OfferLineDialog
            owner={owner}
            open={
              openLineId === null ? null : findLine(offer.sections, openLineId)
            }
            onClose={() => setOpenLineId(null)}
          />
          <CatalogItemPicker
            owner={owner}
            offer={offer}
            sectionId={pickerSectionId}
            enqueue={enqueue}
            onClose={() => setPickerSectionId(null)}
          />
        </Screen>
      </View>
      {panel ? (
        <SafeAreaView
          edges={["top", "right", "bottom"]}
          style={{ width: CATALOG_PANEL_WIDTH }}
        >
          <YStack
            flex={1}
            gap={12}
            pt={screenPadding}
            pr={screenPaddingX}
            pb={screenPadding}
          >
            <YStack gap={4}>
              {/* As high with "Add by category" as without, and the hint
                  holds the room the target's line takes, so the list
                  below never moves. */}
              <XStack items="center" gap={8} minH={control.md}>
                <Text
                  flex={1}
                  minW={0}
                  fontSize={fontSize.lg}
                  lineHeight={fontSize.lg}
                  fontWeight={fontWeight.semibold}
                >
                  {t("offers.catalog.title")}
                </Text>
                {targetSection === undefined ? null : (
                  <Button
                    variant="outline"
                    iconStart={X}
                    label={t("offers.catalog.byCategory.action")}
                    onPress={() => setTargetId(null)}
                  />
                )}
              </XStack>
              <View>
                <Text
                  fontSize={fontSize.sm}
                  lineHeight={fontSize.sm}
                  color="muted-foreground"
                  opacity={targetSection === undefined ? 1 : 0}
                  aria-hidden={targetSection !== undefined}
                >
                  {t("offers.catalog.byCategory")}
                </Text>
                {targetSection === undefined ? null : (
                  <Text
                    position="absolute"
                    t={0}
                    l={0}
                    r={0}
                    numberOfLines={2}
                    fontSize={fontSize.sm}
                    lineHeight={fontSize.sm}
                    color="muted-foreground"
                  >
                    {t("offers.catalog.target", { name: targetSection.name })}
                  </Text>
                )}
              </View>
            </YStack>
            <CatalogPanel
              fill
              owner={owner}
              offer={offer}
              targetSectionId={target}
              enqueue={enqueue}
            />
          </YStack>
        </SafeAreaView>
      ) : null}
    </XStack>
  )
}
