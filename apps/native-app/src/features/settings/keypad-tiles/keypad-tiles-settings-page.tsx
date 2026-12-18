import { defaultBusinessActivityName } from "@payky/app-shared/business-activity-choice"
import { businessActivitiesQuery } from "@payky/core/modules/business-activity/business-activity-queries"
import { keypadTileItemsQuery } from "@payky/core/modules/catalog-item/catalog-item-queries"
import {
  orderKeypadTiles,
  resetKeypadTiles,
} from "@payky/core/modules/catalog-item/keypad-tile-actions"
import {
  builtInKeypadTiles,
  type KeypadTileRef,
  keypadTileRef,
} from "@payky/core/modules/catalog-item/keypad-tile-utils"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { isVatPayer } from "@payky/core/modules/legal-entity/legal-entity-utils"
import { activeTaxRatesQuery } from "@payky/core/modules/tax-rate/tax-rate-queries"
import Ellipsis from "lucide-react-native/icons/ellipsis"
import Plus from "lucide-react-native/icons/plus"
import RotateCcw from "lucide-react-native/icons/rotate-ccw"
import { useState } from "react"
import { Pressable } from "react-native"
import { Text, View, XStack, YStack } from "tamagui"
import {
  DragHandle,
  DragRow,
  useDragReorder,
} from "../../../components/drag-reorder.tsx"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import { Button } from "../../../components/ui/button.tsx"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../../components/ui/dropdown-menu.tsx"
import { VerticalNavShell } from "../../../components/vertical-nav.tsx"
import { useConfirmedRun } from "../../../hooks/use-confirmed-run.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../../hooks/use-evolu-query.ts"
import { useFeatureEnabled } from "../../../hooks/use-feature-enabled.ts"
import {
  keypadTilesQueries,
  useKeypadTileLabel,
  useKeypadTiles,
} from "../../../hooks/use-keypad-tiles.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize, fontWeight, rowRule } from "../../../theme/tokens.ts"
import {
  type EditedKeypadTile,
  KeypadTileSheet,
} from "../../shared/keypad-tile-sheet.tsx"

/** What the screen reads besides the tiles: their business activities. */
const keypadTilesPageQueries = [...keypadTilesQueries, businessActivitiesQuery]

const refKey = (tile: KeypadTileRef): string =>
  tile.kind === "builtIn" ? `builtIn ${tile.index}` : tile.catalogItemId

const moveByOne = <T,>(
  list: ReadonlyArray<T>,
  index: number,
  offset: -1 | 1
): ReadonlyArray<T> | undefined => {
  const entry = list[index]
  const neighbour = list[index + offset]
  if (entry === undefined || neighbour === undefined) return undefined
  return list.with(index, neighbour).with(index + offset, entry)
}

/**
 * The keypad's tiles (payment/0041), Finito only: web keeps its general
 * items on its tax rates page. One list, whatever the keypad sells by: the
 * built-in set until the first edit, which copies it into catalog items in
 * the edit's own batch, then the custom tiles the keypad offers. A row
 * opens the tile's sheet, its grip reorders it, Add tile adds one, and the
 * header's menu restores the built-in set once the tiles are custom.
 */
export function KeypadTilesSettingsPage() {
  usePreloadEvoluQueries(keypadTilesPageQueries)
  const { t } = useTranslation()
  const runToast = useRunToast()
  const confirmedRun = useConfirmedRun()
  const tileLabel = useKeypadTileLabel()
  const showsActivity = useFeatureEnabled("businessActivitiesEnabled")
  const keypad = useKeypadTiles()
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const { data: taxRates } = useEvoluQuery(activeTaxRatesQuery)
  const { data: items } = useEvoluQuery(keypadTileItemsQuery)
  const { data: activities } = useEvoluQuery(businessActivitiesQuery)
  const [edited, setEdited] = useState<EditedKeypadTile>(null)
  const defaultActivity = defaultBusinessActivityName(
    activities,
    t("catalog.items.form.businessActivity.defaultName")
  )

  // The rows: a non-payer's one built-in tile too, which its keypad sells
  // without a key.
  const rows = (
    keypad.source === "builtIn"
      ? builtInKeypadTiles({ vatPayer: isVatPayer(legalEntity), taxRates })
      : keypad.tiles
  ).map((tile, index) => {
    const { name, rate } = tileLabel(tile)
    const item =
      tile.kind === "catalogItem"
        ? items.find((one) => one.id === tile.catalogItemId)
        : undefined
    const activity = showsActivity
      ? (activities.find(({ id }) => id === item?.businessActivityId)?.name ??
        defaultActivity)
      : null
    return {
      ref: keypadTileRef(tile, index),
      name,
      details: [rate, activity].filter((part) => part !== null).join(" · "),
    }
  })

  // The order a drag ended on, shown until the store catches up (the rows
  // then differ) or the save fails.
  const rowsKey = rows.map(({ ref }) => refKey(ref)).join(" ")
  const [draft, setDraft] = useState<{
    readonly key: string
    readonly order: ReadonlyArray<string>
  } | null>(null)
  if (draft !== null && draft.key !== rowsKey) setDraft(null)
  const order =
    draft !== null && draft.key === rowsKey
      ? draft.order
      : rows.map(({ ref }) => refKey(ref))

  const store = async (next: ReadonlyArray<string>) => {
    setDraft({ key: rowsKey, order: next })
    const refs = next.flatMap((key) => {
      const row = rows.find(({ ref }) => refKey(ref) === key)
      return row === undefined ? [] : [row.ref]
    })
    const stored = await runToast(async (run) => {
      await run.ok(orderKeypadTiles(refs))
    })
    if (!stored) setDraft(null)
  }
  const rowDrag = useDragReorder(order, (next) => void store(next))

  return (
    <Screen>
      <FadeHeader
        title={t("settings.keypadTiles.title")}
        endAddon={
          keypad.source === "custom" ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    iconStart={Ellipsis}
                    aria-label={t("settings.keypadTiles.more")}
                  />
                }
              />
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  icon={RotateCcw}
                  onPress={() =>
                    void confirmedRun(
                      {
                        title: t("settings.keypadTiles.reset.confirm.title"),
                        description: t(
                          "settings.keypadTiles.reset.confirm.description"
                        ),
                        confirmLabel: t(
                          "settings.keypadTiles.reset.confirm.confirm"
                        ),
                        cancelLabel: t(
                          "settings.keypadTiles.reset.confirm.cancel"
                        ),
                      },
                      resetKeypadTiles()
                    )
                  }
                >
                  {t("settings.keypadTiles.reset")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : undefined
        }
      />
      <Text
        px={4}
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        color="muted-foreground"
      >
        {t("settings.keypadTiles.description")}
      </Text>
      <Section>
        <VerticalNavShell>
          {order.map((key, position) => {
            const row = rows.find(({ ref }) => refKey(ref) === key)
            if (row === undefined) return null
            const { name, details } = row
            const drag = rowDrag(key)
            return (
              <DragRow key={key} drag={drag}>
                <XStack
                  items="center"
                  gap={8}
                  py={4}
                  pl={4}
                  pr={8}
                  bg={drag.isDragging ? "neutral-soft" : "transparent"}
                  {...rowRule(position === 0)}
                >
                  <DragHandle
                    label={t("settings.keypadTiles.reorder.aria", { name })}
                    moveUpLabel={t("settings.keypadTiles.moveUp.aria", {
                      name,
                    })}
                    moveDownLabel={t("settings.keypadTiles.moveDown.aria", {
                      name,
                    })}
                    drag={drag}
                    onMove={(offset) => {
                      const moved = moveByOne(order, position, offset)
                      if (moved !== undefined) void store(moved)
                    }}
                  />
                  <Pressable
                    role="button"
                    aria-label={name}
                    style={{
                      flex: 1,
                      minHeight: 48,
                      justifyContent: "center",
                    }}
                    onPress={() => setEdited(row.ref)}
                  >
                    <YStack gap={4} py={4}>
                      <Text
                        fontSize={fontSize.sm}
                        lineHeight={fontSize.sm}
                        fontWeight={fontWeight.medium}
                      >
                        {name}
                      </Text>
                      {details === "" ? null : (
                        <Text
                          fontSize={fontSize.xs}
                          lineHeight={fontSize.xs}
                          color="muted-foreground"
                        >
                          {details}
                        </Text>
                      )}
                    </YStack>
                  </Pressable>
                </XStack>
              </DragRow>
            )
          })}
          <View {...rowRule(order.length === 0)} p={4}>
            <Button
              variant="ghost"
              iconStart={Plus}
              label={t("settings.keypadTiles.add")}
              self="flex-start"
              onPress={() => setEdited("new")}
            />
          </View>
        </VerticalNavShell>
      </Section>
      <KeypadTileSheet tile={edited} onClose={() => setEdited(null)} />
    </Screen>
  )
}
