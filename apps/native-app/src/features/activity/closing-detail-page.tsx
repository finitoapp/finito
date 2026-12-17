import { formatDate, formatDateTime } from "@payky/app-shared/format-date"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { getFiatCurrency } from "@payky/core/modules/app-settings/app-settings-utils"
import {
  type ClosingListRow,
  closingEntriesQuery,
  closingsQuery,
  doubleTakeEntriesQuery,
} from "@payky/core/modules/closing/closing-queries"
import {
  type ClosingId,
  ClosingId as ClosingIdSchema,
} from "@payky/core/modules/closing/closing-types"
import {
  closingTotals,
  deriveDoubleTakes,
  effectiveOpening,
  isClosingWhole,
  readClosingContent,
  readClosingEntryContent,
} from "@payky/core/modules/closing/closing-utils"
import { useLocalSearchParams } from "expo-router"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { Suspense } from "react"
import { Text, YStack } from "tamagui"
import { DetailRow } from "../../components/detail-row.tsx"
import { LoadingView } from "../../components/loading-view.tsx"
import { NotFoundCard } from "../../components/not-found-card.tsx"
import { Alert, AlertDescription } from "../../components/ui/alert.tsx"
import { Badge } from "../../components/ui/badge.tsx"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card.tsx"
import { VerticalNav } from "../../components/vertical-nav.tsx"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { fontSize } from "../../theme/tokens.ts"
import {
  ClosingSummary,
  CorrectionList,
  HeldBackList,
  useMovementItem,
} from "./closing-parts.tsx"
import { DetailScreen } from "./detail-parts.tsx"

/**
 * `/accounting/closings/[closingId]`: one closing as it froze at its press
 * (closing/0005), or the opening, which holds everything before the start
 * day by rule (closing/0003): any device's opening shows the effective one,
 * which an earlier opening syncing in replaces. Its entries open their
 * payments.
 */
export function ClosingDetailPage() {
  const { t } = useTranslation()
  const { closingId } = useLocalSearchParams<{ closingId: string }>()
  const parsed = ClosingIdSchema.safeParse(closingId)

  return (
    <DetailScreen title={t("closing.detail.title")}>
      {parsed.success ? (
        <Suspense fallback={<LoadingView />}>
          <ClosingDetail closingId={parsed.data} />
        </Suspense>
      ) : (
        <NotFoundCard messageKey="closing.detail.notFound" />
      )}
    </DetailScreen>
  )
}

function ClosingDetail({ closingId }: { readonly closingId: ClosingId }) {
  usePreloadEvoluQueries([
    closingsQuery,
    closingEntriesQuery(closingId),
    doubleTakeEntriesQuery([closingId]),
    settingsQuery,
  ])
  const closings = useEvoluQuery(closingsQuery).data
  const closing = closings.find((row) => row.id === closingId)
  if (closing === undefined) {
    return <NotFoundCard messageKey="closing.detail.notFound" />
  }
  return closing.kind === "opening" ? (
    <OpeningDetail opening={effectiveOpening(closings) ?? closing} />
  ) : (
    <MadeClosing closing={closing} closings={closings} />
  )
}

function OpeningDetail({ opening }: { readonly opening: ClosingListRow }) {
  const { t } = useTranslation()
  const locale = useLocale()
  const day = formatDate(new Date(opening.cutoffAt), locale)
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("closing.opening.title")}</CardTitle>
        <CardDescription>{t("closing.opening.upTo", { day })}</CardDescription>
      </CardHeader>
      <CardContent>
        <Text fontSize={fontSize.sm} lineHeight={fontSize.sm}>
          {t("closing.opening.description", { day })}
        </Text>
      </CardContent>
    </Card>
  )
}

/**
 * ponytail: every entry as a row; a closing after a forgotten month holds
 * thousands, page them as the histories do if that ever shows.
 */
function MadeClosing({
  closing,
  closings,
}: {
  readonly closing: ClosingListRow
  readonly closings: ReadonlyArray<ClosingListRow>
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const movementItem = useMovementItem()
  const entryRows = useEvoluQuery(closingEntriesQuery(closing.id)).data
  const doubleTakeRows = useEvoluQuery(
    doubleTakeEntriesQuery([closing.id])
  ).data
  const [settings] = useEvoluQuery(settingsQuery).data
  const content = readClosingContent(closing.contentJson)
  if (content === null) {
    return <NotFoundCard messageKey="closing.detail.unreadable" />
  }
  const entries = entryRows.flatMap((row) => {
    const entryContent = readClosingEntryContent(row.contentJson)
    return entryContent === null ? [] : [{ ...row, content: entryContent }]
  })
  const takenTwice = new Set(
    deriveDoubleTakes(doubleTakeRows).flatMap((take) =>
      take.surplus.some((surplus) => surplus.closingId === closing.id)
        ? [take.movementKey]
        : []
    )
  )
  const unknownDevice = t("closing.devices.unknown")

  return (
    <YStack gap={16}>
      {isClosingWhole(closing) ? null : (
        <Alert variant="warning" icon={TriangleAlert}>
          <AlertDescription>
            {t("closing.detail.syncing", {
              synced: String(closing.syncedEntryCount),
              count: String(content.entryCount),
            })}
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>
            {t("closing.number", { number: content.number })}
          </CardTitle>
          <CardDescription>
            {`${formatDateTime(new Date(content.periodFrom), locale)} – ${formatDateTime(new Date(closing.cutoffAt), locale)}`}
          </CardDescription>
        </CardHeader>
        <CardContent gap={12}>
          <DetailRow
            label={t("closing.detail.device")}
            value={content.deviceName ?? unknownDevice}
          />
          {content.takenOverFrom === null ? null : (
            <DetailRow
              label={t("closing.detail.takenOverFrom")}
              value={content.takenOverFrom.deviceName ?? unknownDevice}
            />
          )}
          {content.previousNumber === null ? null : (
            <DetailRow
              label={t("closing.detail.previous")}
              value={content.previousNumber}
            />
          )}
        </CardContent>
      </Card>

      <ClosingSummary
        totals={closingTotals(entries, getFiatCurrency(settings))}
        content={content}
      />
      <HeldBackList heldBack={content.heldBack} />
      <CorrectionList entries={entries} closings={closings} />
      <VerticalNav
        title={t("closing.entries.title")}
        items={entries
          .filter((entry) => entry.kind !== "correction")
          .map((entry) =>
            movementItem(
              { ...entry, ...entry.content },
              takenTwice.has(entry.movementKey) ? (
                <Badge variant="destructive" label={t("closing.takenTwice")} />
              ) : entry.content.late ? (
                <Badge variant="secondary" label={t("closing.late")} />
              ) : undefined
            )
          )}
        empty={t("closing.entries.empty")}
      />
    </YStack>
  )
}
