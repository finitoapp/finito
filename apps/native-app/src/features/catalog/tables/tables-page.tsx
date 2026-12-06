import type { InferRow } from "@evolu/common"
import { reorderAreas } from "@payky/core/modules/area/area-actions"
import { areasQuery } from "@payky/core/modules/area/area-queries"
import type { AreaId } from "@payky/core/modules/area/area-types"
import { reorderTables } from "@payky/core/modules/table/table-actions"
import { tablesQuery } from "@payky/core/modules/table/table-queries"
import type { TableId } from "@payky/core/modules/table/table-types"
import { router } from "expo-router"
import ArrowDown from "lucide-react-native/icons/arrow-down"
import ArrowUp from "lucide-react-native/icons/arrow-up"
import Ellipsis from "lucide-react-native/icons/ellipsis"
import MapIcon from "lucide-react-native/icons/map"
import Plus from "lucide-react-native/icons/plus"
import Table2 from "lucide-react-native/icons/table-2"
import { Suspense, useState } from "react"
import { Text, View, XStack, YStack } from "tamagui"
import { EmptyState } from "../../../components/empty-state.tsx"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { ListSkeleton } from "../../../components/list-skeleton.tsx"
import { Screen } from "../../../components/screen.tsx"
import { SearchInput } from "../../../components/search-input.tsx"
import { Section } from "../../../components/section.tsx"
import { Button } from "../../../components/ui/button.tsx"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../../components/ui/dropdown-menu.tsx"
import { Icon } from "../../../components/ui/icon.tsx"
import {
  VerticalNavRow,
  VerticalNavShell,
} from "../../../components/vertical-nav.tsx"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../../hooks/use-evolu-query.ts"
import { useOpenDetail } from "../../../hooks/use-open-detail.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize, fontWeight, rowRule } from "../../../theme/tokens.ts"
import { swapped, tableSections } from "../../shared/table-sections.ts"
import { tableShapeIcons } from "./plan-drawing.tsx"

type Table = InferRow<typeof tablesQuery>

/** Started together: every area and table the sections are made of. */
const tablesPageQueries = [areasQuery, tablesQuery]

/**
 * Settings › Tables and areas (catalog/0013): a section per area in its
 * order, its heading opening the area, with its Plan and a menu moving it
 * among the areas, its tables in their order, each with a menu moving it
 * within the area, and a row adding a table to it; then the tables in no
 * area. With no area yet it is the flat list of tables it was, a hint
 * under it. Web keeps its flat `TablesPage`.
 */
export function TablesPage() {
  const { t } = useTranslation()
  const openDetail = useOpenDetail()
  return (
    <Screen>
      <FadeHeader title={t("catalog.tables.areasTitle")} />
      <XStack gap={8}>
        <Button
          flex={1}
          variant="secondary"
          iconStart={Plus}
          label={t("catalog.tables.add")}
          aria-label={t("catalog.tables.add")}
          onPress={() => openDetail("/settings/tables/new")}
        />
        <Button
          flex={1}
          variant="secondary"
          iconStart={Plus}
          label={t("catalog.areas.add")}
          aria-label={t("catalog.areas.add")}
          onPress={() => openDetail("/settings/tables/areas/new")}
        />
      </XStack>
      <Suspense fallback={<ListSkeleton />}>
        <TablesBody />
      </Suspense>
    </Screen>
  )
}

// ponytail: every table drawn at once, not virtualized; a venue has dozens.
function TablesBody() {
  usePreloadEvoluQueries(tablesPageQueries)
  const { t } = useTranslation()
  const runToast = useRunToast()
  const areas = useEvoluQuery(areasQuery).data
  const tables = useEvoluQuery(tablesQuery).data
  const [search, setSearch] = useState("")
  const searching = search.trim() !== ""

  if (tables.length === 0 && areas.length === 0)
    return (
      <EmptyState
        icon={Table2}
        title={t("catalog.tables.empty.title")}
        description={t("catalog.tables.empty.description")}
      />
    )

  const moveArea = (id: AreaId, other: AreaId | undefined) => {
    if (other === undefined) return
    void runToast(async (run) => {
      await run.ok(
        reorderAreas(
          swapped(
            areas.map((area) => area.id),
            id,
            other
          )
        )
      )
    })
  }
  const moveTable = (id: TableId, other: TableId | undefined) => {
    if (other === undefined) return
    void runToast(async (run) => {
      await run.ok(
        reorderTables(
          swapped(
            tables.map((table) => table.id),
            id,
            other
          )
        )
      )
    })
  }

  const all = tableSections({ areas, tables, search: "" })
  const sections = searching ? tableSections({ areas, tables, search }) : all
  return (
    <YStack gap={24}>
      {tables.length === 0 ? null : (
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder={t("catalog.tables.search")}
          clearAriaLabel={t("catalog.tables.search.clear.aria")}
        />
      )}
      {sections.length === 0 ? (
        <EmptyState description={t("catalog.tables.emptySearch")} />
      ) : null}
      {sections.map((section) => {
        const { area } = section
        const index =
          area === null ? -1 : areas.findIndex((each) => each.id === area.id)
        const card = (
          <VerticalNavShell>
            {section.tables.map((table, row) => (
              <TableRow
                key={table.id}
                table={table}
                first={row === 0}
                moves={
                  searching
                    ? undefined
                    : {
                        up: section.tables[row - 1]?.id,
                        down: section.tables[row + 1]?.id,
                      }
                }
                onMove={(other) => moveTable(table.id, other)}
              />
            ))}
            {area === null || searching ? null : (
              <VerticalNavRow
                first={section.tables.length === 0}
                item={{
                  kind: "link",
                  id: `new-${area.id}`,
                  href: {
                    pathname: "/settings/tables/new",
                    params: { areaId: area.id },
                  },
                  icon: <Icon icon={Plus} color="accent-text" />,
                  label: (
                    <Text
                      fontSize={fontSize.sm}
                      lineHeight={fontSize.sm}
                      fontWeight={fontWeight.semibold}
                      color="accent-text"
                      numberOfLines={1}
                    >
                      {t("catalog.tables.addToArea", { area: area.name })}
                    </Text>
                  ),
                  disableAction: true,
                }}
              />
            )}
          </VerticalNavShell>
        )
        if (areas.length === 0)
          return (
            <Section
              key="flat"
              footnote={searching ? undefined : t("catalog.tables.areasHint")}
            >
              {card}
            </Section>
          )
        return (
          <YStack key={area?.id ?? "none"} gap={8}>
            <SectionHeading
              area={area}
              tables={
                all.find((each) => each.area?.id === area?.id)?.tables ?? []
              }
              moves={
                searching || area === null
                  ? undefined
                  : { up: areas[index - 1]?.id, down: areas[index + 1]?.id }
              }
              onMove={(other) => {
                if (area !== null) moveArea(area.id, other)
              }}
            />
            {card}
          </YStack>
        )
      })}
    </YStack>
  )
}

/** The neighbours a row moves to, `undefined` at either end. */
interface Moves<Id> {
  readonly up: Id | undefined
  readonly down: Id | undefined
}

/**
 * An area's heading: its name over how many tables and seats it has (and
 * that it has no plan yet, while none of its tables is placed), opening
 * the area; its menu moving it among the areas; and its Plan, the editor.
 * The tables in no area are headed "No area", muted, with nothing to open.
 */
function SectionHeading({
  area,
  tables,
  moves,
  onMove,
}: {
  readonly area: { readonly id: AreaId; readonly name: string } | null
  /** The area's every table, a search aside. */
  readonly tables: ReadonlyArray<Table>
  readonly moves: Moves<AreaId> | undefined
  readonly onMove: (other: AreaId | undefined) => void
}) {
  const { t } = useTranslation()
  const openDetail = useOpenDetail()
  const name = area?.name ?? t("catalog.tables.noArea")
  const seats = tables.reduce((sum, table) => sum + (table.seatCount ?? 0), 0)
  const unplanned =
    area !== null &&
    tables.length > 0 &&
    tables.every((table) => table.planX === null || table.planY === null)
  const summary = [
    t("catalog.areas.summary.tables", { count: tables.length }),
    ...(seats > 0 ? [t("catalog.areas.summary.seats", { count: seats })] : []),
    ...(unplanned ? [t("catalog.areas.summary.noPlan")] : []),
  ].join(" · ")
  const text = (
    <>
      <Text
        role="heading"
        fontSize={fontSize.lg}
        lineHeight={fontSize.lg}
        fontWeight={fontWeight.semibold}
        {...(area === null ? { color: "muted-foreground" } : {})}
        numberOfLines={1}
      >
        {name}
      </Text>
      <Text
        fontSize={fontSize.xs}
        lineHeight={fontSize.xs}
        color="muted-foreground"
        numberOfLines={1}
      >
        {summary}
      </Text>
    </>
  )
  return (
    <XStack items="center" gap={4} pl={4}>
      {area === null ? (
        <YStack flex={1} minW={0} gap={4}>
          {text}
        </YStack>
      ) : (
        <YStack
          flex={1}
          minW={0}
          gap={4}
          role="link"
          aria-label={`${name}, ${summary}`}
          cursor="web:pointer"
          opacity="1 hover:0.7 press:0.7"
          onPress={() => openDetail(`/settings/tables/areas/${area.id}`)}
        >
          {text}
        </YStack>
      )}
      {moves === undefined ? null : (
        <MoveMenu name={name} moves={moves} onMove={onMove} />
      )}
      {area === null ? null : (
        <Button
          variant="secondary"
          size="sm"
          iconStart={MapIcon}
          label={t("catalog.areas.plan")}
          onPress={() => router.push(`/settings/tables/plan/${area.id}`)}
        />
      )}
    </XStack>
  )
}

/**
 * A table: its shape, its name and its seats, opening its form; beside it,
 * while its area holds another, the menu moving it within the area.
 */
function TableRow({
  table,
  first,
  moves,
  onMove,
}: {
  readonly table: Table
  readonly first: boolean
  readonly moves: Moves<TableId> | undefined
  readonly onMove: (other: TableId | undefined) => void
}) {
  const { t } = useTranslation()
  const movable =
    moves !== undefined && (moves.up !== undefined || moves.down !== undefined)
  return (
    // The rule runs under the menu too: the row inside draws none.
    <XStack items="center" {...rowRule(first)}>
      <View flex={1} minW={0}>
        <VerticalNavRow
          item={{
            kind: "link",
            id: table.id,
            href: `/settings/tables/${table.id}`,
            icon: (
              <Icon
                icon={tableShapeIcons[table.shape ?? "square"]}
                color="muted-foreground"
              />
            ),
            label: (
              <XStack items="center" gap={8}>
                <Text
                  flex={1}
                  minW={0}
                  fontSize={fontSize.sm}
                  lineHeight={fontSize.sm}
                  fontWeight={fontWeight.semibold}
                  numberOfLines={1}
                >
                  {table.name}
                </Text>
                {table.seatCount === null ? null : (
                  <Text
                    fontSize={fontSize.sm}
                    lineHeight={fontSize.sm}
                    color="muted-foreground"
                    numberOfLines={1}
                  >
                    {t("catalog.tables.seatCount", { value: table.seatCount })}
                  </Text>
                )}
              </XStack>
            ),
            ...(movable ? { disableAction: true } : {}),
          }}
        />
      </View>
      {movable ? (
        <View pr={8}>
          <MoveMenu name={table.name} moves={moves} onMove={onMove} />
        </View>
      ) : null}
    </XStack>
  )
}

/**
 * The ⋯ of an area or a table, as a category's in the catalog editor
 * (catalog/0010): Move up and Move down, each unavailable at its end.
 */
function MoveMenu<Id>({
  name,
  moves,
  onMove,
}: {
  readonly name: string
  readonly moves: Moves<Id>
  readonly onMove: (other: Id | undefined) => void
}) {
  const { t } = useTranslation()
  if (moves.up === undefined && moves.down === undefined) return null
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            iconStart={Ellipsis}
            aria-label={t("catalog.tables.more", { name })}
          />
        }
      />
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          icon={ArrowUp}
          disabled={moves.up === undefined}
          onPress={() => onMove(moves.up)}
        >
          {t("catalog.tables.moveUp")}
        </DropdownMenuItem>
        <DropdownMenuItem
          icon={ArrowDown}
          disabled={moves.down === undefined}
          onPress={() => onMove(moves.down)}
        >
          {t("catalog.tables.moveDown")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
