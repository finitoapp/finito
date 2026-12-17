import { formatDateTime } from "@payky/app-shared/format-date"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { getFiatCurrency } from "@payky/core/modules/app-settings/app-settings-utils"
import { closeNow } from "@payky/core/modules/closing/closing-actions"
import { defaultStartDay } from "@payky/core/modules/closing/closing-number-utils"
import {
  type ClosingListRow,
  closingsQuery,
} from "@payky/core/modules/closing/closing-queries"
import {
  type ClosingPlan,
  closingContentOf,
  closingNumberOf,
  closingTotals,
} from "@payky/core/modules/closing/closing-utils"
import {
  type DateString,
  DateStringSchema,
  type FiatCurrency,
} from "@payky/core/modules/shared/schema"
import { router } from "expo-router"
import { useAtomValue } from "jotai"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { Suspense, startTransition, useState } from "react"
import { Text, YStack } from "tamagui"
import { accountAtom } from "../../atoms/account.ts"
import { DateField } from "../../components/date-time-field"
import { LoadingView } from "../../components/loading-view.tsx"
import { SwitchRow } from "../../components/switch-row.tsx"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "../../components/ui/alert.tsx"
import { Button } from "../../components/ui/button.tsx"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card.tsx"
import { useRequirePermission } from "../../core/use-access.ts"
import { useConfirm } from "../../hooks/use-confirm.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { fontSize } from "../../theme/tokens.ts"
import {
  ClosingSummary,
  CorrectionList,
  HeldBackList,
  useClosingMoney,
} from "./closing-parts.tsx"
import { closeNowErrorKey, closingHref } from "./closing-view.ts"
import { DetailScreen } from "./detail-parts.tsx"
import { useLiveClosingPreview } from "./use-closing-preview.ts"

/**
 * `/accounting/closings/new`: the press with its preview (closing/0001,
 * closing/0008), behind `confirm`. The preview is the plan the press
 * writes, kept current while the screen is open: its totals, VAT, held back
 * and corrections; on the first press the start day (closing/0003); on a
 * device that is not the closing device the takeover, and while the last
 * closing has not synced whole the press anyway, both behind `admin`
 * (closing/0005); with the bitcoin owner's setting on, the owner's cash
 * deposit to confirm (closing/0006). A closing made opens its detail in
 * this screen's place.
 */
export function ClosingPressPage() {
  const { t } = useTranslation()
  return (
    <DetailScreen title={t("closing.press.title")}>
      <Suspense fallback={<LoadingView />}>
        <ClosingPress />
      </Suspense>
    </DetailScreen>
  )
}

function ClosingPress() {
  usePreloadEvoluQueries([closingsQuery, settingsQuery])
  const closings = useEvoluQuery(closingsQuery).data
  const [settings] = useEvoluQuery(settingsQuery).data
  const first = !closings.some((closing) => closing.kind === "opening")
  const [startDay, setStartDay] = useState<DateString>(() =>
    DateStringSchema.parse(defaultStartDay(new Date()))
  )
  const { data: plan, refetch } = useLiveClosingPreview({
    startDay: first ? startDay : null,
  })

  if (plan === undefined) return <LoadingView />
  return (
    <Press
      plan={plan}
      first={first}
      startDay={startDay}
      // Another start day subscribes to other movements: keep the screen
      // shown while they load instead of falling back to the spinner.
      onStartDayChange={(day) => startTransition(() => setStartDay(day))}
      accountCurrency={getFiatCurrency(settings)}
      closings={closings}
      refetch={() => void refetch()}
    />
  )
}

function Press({
  plan,
  first,
  startDay,
  onStartDayChange,
  accountCurrency,
  closings,
  refetch,
}: {
  readonly plan: ClosingPlan
  readonly first: boolean
  readonly startDay: DateString
  readonly onStartDayChange: (day: DateString) => void
  readonly accountCurrency: FiatCurrency
  readonly closings: ReadonlyArray<ClosingListRow>
  readonly refetch: () => void
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const money = useClosingMoney()
  const account = useAtomValue(accountAtom)
  const confirm = useConfirm()
  const runToast = useRunToast()
  const { require } = useRequirePermission()
  const [ownerDepositConfirmed, setOwnerDepositConfirmed] = useState(false)
  const [pending, setPending] = useState(false)
  const content = closingContentOf(plan, { ownerDepositConfirmed })
  const totals = closingTotals(plan.entries, accountCurrency)
  const takeover = plan.needsTakeover
  const syncing = plan.syncing !== null
  const ownerDeposit = plan.ownerDeposits
    .map(({ currency, bitcoin, carried }) => money(bitcoin + carried, currency))
    .join(" · ")

  const press = async () => {
    if (
      (takeover || syncing) &&
      !(await require("admin", takeover
        ? "access.action.takeOverClosings"
        : "access.action.closeAnyway"))
    ) {
      return
    }
    const confirmed = await confirm({
      title: t("closing.press.confirm.title"),
      description: t("closing.press.confirm.description", {
        number: plan.number,
      }),
      confirmLabel: t("closing.press.action"),
      cancelLabel: t("closing.press.confirm.cancel"),
    })
    if (!confirmed) return
    setPending(true)
    try {
      await runToast(async (run) => {
        await using closing = run.create({
          ...run.deps,
          deviceId: account.device.id,
          deviceAccountId: account.id,
        })
        const result = await closing(
          closeNow({
            startDay: first ? startDay : null,
            override: takeover || syncing,
            ownerDepositConfirmed,
          })
        )
        if (!result.ok) {
          refetch()
          return closeNowErrorKey[result.error.type]
        }
        router.replace(closingHref(result.value))
        return undefined
      })
    } finally {
      setPending(false)
    }
  }

  return (
    <YStack gap={16}>
      {!syncing ? null : (
        <Alert variant="warning" icon={TriangleAlert}>
          <AlertTitle>{t("closing.press.syncing.title")}</AlertTitle>
          <AlertDescription>
            {t("closing.press.syncing.description")}
          </AlertDescription>
        </Alert>
      )}
      {!takeover ? null : (
        <Alert variant="warning" icon={TriangleAlert}>
          <AlertTitle>{t("closing.press.takeover.title")}</AlertTitle>
          <AlertDescription>
            {t("closing.press.takeover.description", {
              device:
                plan.takenOverFrom?.deviceName ?? t("closing.devices.unknown"),
              number:
                plan.previous === null
                  ? ""
                  : (closingNumberOf(plan.previous) ?? ""),
              time:
                plan.previous === null
                  ? ""
                  : formatDateTime(new Date(plan.previous.cutoffAt), locale),
            })}
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t("closing.number", { number: plan.number })}</CardTitle>
          <CardDescription>
            {`${formatDateTime(new Date(plan.periodFrom), locale)} – ${formatDateTime(new Date(plan.cutoffAt), locale)}`}
          </CardDescription>
        </CardHeader>
        {first ? (
          <CardContent gap={8}>
            <DateField
              label={t("closing.press.startDay")}
              value={startDay}
              onChange={(day) => {
                if (day !== null) onStartDayChange(day)
              }}
            />
            <Text
              fontSize={fontSize.xs}
              lineHeight={fontSize.xs}
              color="muted-foreground"
            >
              {t("closing.press.startDay.description")}
            </Text>
          </CardContent>
        ) : null}
      </Card>

      <ClosingSummary totals={totals} content={content} />
      <HeldBackList heldBack={plan.heldBack} />
      <CorrectionList entries={plan.entries} closings={closings} />

      {plan.ownerDeposits.length === 0 ? null : (
        <Card>
          <CardContent>
            <SwitchRow
              label={t("closing.ownerDeposit.confirm", {
                amount: ownerDeposit,
              })}
              description={t("closing.ownerDeposit.description")}
              checked={ownerDepositConfirmed}
              onCheckedChange={setOwnerDepositConfirmed}
            />
          </CardContent>
        </Card>
      )}

      <Button
        size="lg"
        label={t(
          takeover
            ? "closing.press.takeover.action"
            : syncing
              ? "closing.press.closeAnyway"
              : "closing.press.action"
        )}
        pending={pending}
        onPress={() => void press()}
      />
    </YStack>
  )
}
