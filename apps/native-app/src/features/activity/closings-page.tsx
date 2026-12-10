import { formatDate, formatDateTime } from "@payky/app-shared/format-date"
import {
  type ClosingListRow,
  closingsQuery,
} from "@payky/core/modules/closing/closing-queries"
import {
  type ClosingPlan,
  closingNumberOf,
  effectiveOpening,
  isClosingWhole,
  readClosingContent,
} from "@payky/core/modules/closing/closing-utils"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import type { Href } from "expo-router"
import CalendarCheck from "lucide-react-native/icons/calendar-check"
import Download from "lucide-react-native/icons/download"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { Suspense, useState } from "react"
import { Text, XStack } from "tamagui"
import { ListSkeleton } from "../../components/list-skeleton.tsx"
import { Screen } from "../../components/screen.tsx"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "../../components/ui/alert.tsx"
import { Badge } from "../../components/ui/badge.tsx"
import { Button } from "../../components/ui/button.tsx"
import {
  VerticalNav,
  type VerticalNavItem,
} from "../../components/vertical-nav.tsx"
import { useRequirePermission } from "../../core/use-access.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { useOpenDetail } from "../../hooks/use-open-detail.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { fontSize } from "../../theme/tokens.ts"
import { AccountantExportDialog } from "./accountant-export-dialog.tsx"
import { ActivityFallback } from "./activity-layout.tsx"
import {
  RowAmount,
  RowText,
  useClosingMoney,
  useMovementItem,
} from "./closing-parts.tsx"
import {
  closingHref,
  sumByCurrency,
  unclosedMovements,
} from "./closing-view.ts"
import { useLiveClosingPreview } from "./use-closing-preview.ts"

/** The press with its preview, behind `confirm` (closing/0008). */
const closingPressHref: Href = "/activity/closings/new"

/**
 * ponytail: the first rows of the unclosed movements, the held back first;
 * a screen of its own for them all if a forgotten month ever needs reading.
 */
const unclosedRowLimit = 30

/**
 * Activity's Closings tab (closing/0008), under `ActivityLayout`'s header
 * and tabs: on top what no closing holds yet and why, then the press, then
 * every closing newest first, ending with the effective opening
 * (closing/0003). Finito only.
 */
export function ClosingsPage() {
  return (
    <Suspense fallback={<ActivityFallback />}>
      <Closings />
    </Suspense>
  )
}

function Closings() {
  usePreloadEvoluQueries([closingsQuery, legalEntityQuery])
  const closings = useEvoluQuery(closingsQuery).data
  const { data: plan } = useLiveClosingPreview()

  return (
    <Screen>
      {plan === undefined ? (
        <ListSkeleton rows={2} />
      ) : (
        <>
          <UnclosedMovements plan={plan} />
          <DoubleTakesAlert plan={plan} />
        </>
      )}
      <ClosingsActions />
      <ClosingList closings={closings} plan={plan} />
    </Screen>
  )
}

/**
 * The tab's actions: the press (cs *Uzávěrka*), which opens its preview,
 * and for a Czech business the export for the accountant (closing/0007),
 * behind `admin`.
 */
function ClosingsActions() {
  const { t } = useTranslation()
  const openDetail = useOpenDetail()
  const { require } = useRequirePermission()
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const [exporting, setExporting] = useState(false)
  const openExport = async () => {
    if (await require("admin", "access.action.exportForAccountant")) {
      setExporting(true)
    }
  }
  return (
    <XStack gap={8} flexWrap="wrap">
      <Button
        iconStart={CalendarCheck}
        label={t("closing.close")}
        onPress={() => openDetail(closingPressHref)}
      />
      {legalEntity?.country === "CZ" ? (
        <>
          <Button
            variant="secondary"
            iconStart={Download}
            label={t("closing.export.title")}
            onPress={() => void openExport()}
          />
          <AccountantExportDialog
            open={exporting}
            onClose={() => setExporting(false)}
          />
        </>
      ) : null}
    </XStack>
  )
}

function UnclosedMovements({ plan }: { readonly plan: ClosingPlan }) {
  const { t } = useTranslation()
  const money = useClosingMoney()
  const movementItem = useMovementItem()
  const movements = unclosedMovements(plan)
  const hidden = movements.length - unclosedRowLimit
  const items: ReadonlyArray<VerticalNavItem> = [
    ...movements
      .slice(0, unclosedRowLimit)
      .map((movement) => movementItem(movement)),
    ...(hidden > 0
      ? [
          {
            id: "more",
            kind: "static",
            disableAction: true,
            label: t("closing.unclosed.more", { count: String(hidden) }),
          } as const,
        ]
      : []),
  ]
  const summary = sumByCurrency(movements)
    .map(({ currency, amount }) => money(amount, currency))
    .join(" · ")

  return (
    <VerticalNav
      title={t("closing.unclosed.title")}
      titleAction={
        movements.length === 0 ? null : (
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color="muted-foreground"
          >
            {t("closing.countAndAmount", {
              count: String(movements.length),
              amount: summary,
            })}
          </Text>
        )
      }
      items={items}
      empty={t("closing.unclosed.empty")}
    />
  )
}

/** Movements two closings took that no closing has corrected yet (closing/0002). */
function DoubleTakesAlert({ plan }: { readonly plan: ClosingPlan }) {
  const { t } = useTranslation()
  const uncorrected = plan.doubleTakes.filter((take) =>
    take.surplus.some((surplus) => !surplus.corrected)
  ).length
  if (uncorrected === 0) return null
  return (
    <Alert variant="warning" icon={TriangleAlert}>
      <AlertTitle>{t("closing.doubleTakes.title")}</AlertTitle>
      <AlertDescription>
        {t("closing.doubleTakes.description", { count: String(uncorrected) })}
      </AlertDescription>
    </Alert>
  )
}

function ClosingList({
  closings,
  plan,
}: {
  readonly closings: ReadonlyArray<ClosingListRow>
  readonly plan: ClosingPlan | undefined
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const money = useClosingMoney()
  // A double take not corrected yet is the plan's; a corrected one names
  // its closing in the correction (closing/0002, closing/0009).
  const takenTwice = new Set<string>([
    ...(plan?.doubleTakes ?? []).flatMap((take) =>
      take.surplus.map((surplus) => surplus.closingId)
    ),
    ...closings.flatMap((closing) => (closing.corrected ? [closing.id] : [])),
  ])
  const opening = effectiveOpening(closings)
  const items: ReadonlyArray<VerticalNavItem> = [
    ...closings
      .filter((closing) => closing.kind === "closing")
      .map((closing): VerticalNavItem => {
        const content = readClosingContent(closing.contentJson)
        const syncing = !isClosingWhole(closing)
        return {
          id: closing.id,
          kind: "link",
          href: closingHref(closing.id),
          label: (
            <RowText
              title={closingNumberOf(closing) ?? content?.number ?? ""}
              detail={[
                formatDateTime(new Date(closing.cutoffAt), locale),
                content?.deviceName ?? null,
              ]
                .filter((part): part is string => part !== null)
                .join(" · ")}
            />
          ),
          action: (
            <RowAmount
              amount={(content?.totals ?? [])
                .map(({ currency, amount }) => money(amount, currency))
                .join(" · ")}
              badge={
                syncing ? (
                  <Badge variant="secondary" label={t("closing.syncing")} />
                ) : takenTwice.has(closing.id) ? (
                  <Badge
                    variant="destructive"
                    label={t("closing.takenTwice")}
                  />
                ) : undefined
              }
            />
          ),
        }
      }),
    ...(opening === null
      ? []
      : [
          {
            id: opening.id,
            kind: "link",
            href: closingHref(opening.id),
            label: (
              <RowText
                title={t("closing.opening.title")}
                detail={t("closing.opening.upTo", {
                  day: formatDate(new Date(opening.cutoffAt), locale),
                })}
              />
            ),
          } as const,
        ]),
  ]

  return (
    <VerticalNav
      title={t("closing.list.title")}
      items={items}
      empty={t("closing.list.empty")}
    />
  )
}
