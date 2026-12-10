import { sqliteTrue } from "@evolu/common"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { optionalTextCodec } from "@payky/app-shared/inline-edit-codecs"
import {
  type ComgateClientError,
  type ComgateTerminalStatus,
  getComgateTerminalStatus,
} from "@payky/core/integrations/comgate/comgate-terminal-client"
import {
  type AccountNotFoundError,
  type ComgateCurrencyUnsupportedError,
  setCardSwitchioAutoLaunch,
  setCardSwitchioComgateCredentials,
  setCardSwitchioManualConfirm,
  setCardSwitchioProtocol,
} from "@payky/core/modules/account/account-actions"
import { cardSwitchioAccountQuery } from "@payky/core/modules/account/account-queries"
import {
  type AccountId,
  type CardSwitchioAutoLaunch,
  CardSwitchioAutoLaunchSchema,
  type CardSwitchioProtocol,
  CardSwitchioProtocolSchema,
  defaultCardSwitchioAutoLaunch,
} from "@payky/core/modules/account/account-types"
import {
  cardSwitchioProtocol,
  comgateCredentialsOf,
  isComgateCurrency,
} from "@payky/core/modules/account/account-utils"
import type { NonEmptyString255 } from "@payky/core/modules/shared/schema"
import { router } from "expo-router"
import CalendarCheck from "lucide-react-native/icons/calendar-check"
import CircleCheck from "lucide-react-native/icons/circle-check"
import ExternalLink from "lucide-react-native/icons/external-link"
import PlugZap from "lucide-react-native/icons/plug-zap"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { useState } from "react"
import { Linking } from "react-native"
import { Text, YStack } from "tamagui"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { InlineEditField } from "../../../components/inline-edit-field.tsx"
import { OptionToggleGroup } from "../../../components/option-toggle-group.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import { SettingsTileList } from "../../../components/settings-tile.tsx"
import { SwitchRow } from "../../../components/switch-row.tsx"
import { Alert, AlertDescription } from "../../../components/ui/alert.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import { FieldGroup } from "../../../components/ui/field.tsx"
import { useAppRun } from "../../../hooks/use-app-run.ts"
import {
  platformReachesComgate,
  useComgateReachable,
} from "../../../hooks/use-comgate-reachable.ts"
import { useEvoluQuery } from "../../../hooks/use-evolu-query.ts"
import { useInlineChoice } from "../../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize } from "../../../theme/tokens.ts"
import { AccountTransactionsLink } from "./account-transactions-link.tsx"

/** Switchio's page about the terminal app, still under its SoftPOS name. */
const SWITCHIO_PAY_URL = "https://switchio.com/try-softpos/"

const cardAutoLaunchLabelKeys = {
  open: {
    title: "settings.cardSwitchioAccount.autoLaunch.open.title",
    description: "settings.cardSwitchioAccount.autoLaunch.open.description",
  },
  select: {
    title: "settings.cardSwitchioAccount.autoLaunch.select.title",
    description: "settings.cardSwitchioAccount.autoLaunch.select.description",
  },
  button: {
    title: "settings.cardSwitchioAccount.autoLaunch.button.title",
    description: "settings.cardSwitchioAccount.autoLaunch.button.description",
  },
} satisfies Record<
  CardSwitchioAutoLaunch,
  { readonly title: TranslationKey; readonly description: TranslationKey }
>

const protocolLabelKeys = {
  ecr: {
    title: "settings.cardSwitchioAccount.protocol.ecr.title",
    description: "settings.cardSwitchioAccount.protocol.ecr.description",
  },
  comgate: {
    title: "settings.cardSwitchioAccount.protocol.comgate.title",
    description: "settings.cardSwitchioAccount.protocol.comgate.description",
  },
} satisfies Record<
  CardSwitchioProtocol,
  { readonly title: TranslationKey; readonly description: TranslationKey }
>

const protocolErrorKeys = {
  AccountNotFound: "app.saveFailed",
  ComgateCurrencyUnsupported:
    "settings.cardSwitchioAccount.protocol.comgate.currencyUnavailable",
} satisfies Record<
  (AccountNotFoundError | ComgateCurrencyUnsupportedError)["type"],
  TranslationKey
>

/** What "Verify connection" found, success first. */
const comgateCheckKeys = {
  ONLINE: "settings.cardSwitchioAccount.comgate.check.online",
  OFFLINE: "settings.cardSwitchioAccount.comgate.check.offline",
  BUSY: "settings.cardSwitchioAccount.comgate.check.busy",
  UNKNOWN: "settings.cardSwitchioAccount.comgate.check.unknown",
  ComgateUnauthorizedError:
    "settings.cardSwitchioAccount.comgate.check.unauthorized",
  ComgateNoResponseError:
    "settings.cardSwitchioAccount.comgate.check.noResponse",
  ComgateResultError: "settings.cardSwitchioAccount.comgate.check.failed",
  ComgateHttpError: "settings.cardSwitchioAccount.comgate.check.failed",
  ComgateApiError: "settings.cardSwitchioAccount.comgate.check.failed",
} satisfies Record<
  ComgateTerminalStatus | ComgateClientError["type"],
  TranslationKey
>

/**
 * As web's: the terminal itself is configured in the SwitchioPay app, which
 * this app drives through the `switchio.pay.ECR` intent, so the screen says
 * what it needs and when the payment screen opens it (payment/0033). The
 * two requirements read as muted bullets, as Spark's do. Finito alone adds
 * the switch that lets staff confirm a card payment by hand (payment/0035)
 * and the choice of the Comgate API with the terminal's login (comgate/0001),
 * which needs the Android app (Comgate answers no browser) and CZK or EUR.
 */
export function CardSwitchioSettingsPage() {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const [account] = useEvoluQuery(cardSwitchioAccountQuery).data
  const comgateUnavailableKey: TranslationKey | null = !platformReachesComgate()
    ? "settings.cardSwitchioAccount.protocol.comgate.webUnavailable"
    : account !== undefined && !isComgateCurrency(account.currency)
      ? "settings.cardSwitchioAccount.protocol.comgate.currencyUnavailable"
      : null
  const protocol = useInlineChoice<CardSwitchioProtocol>(
    cardSwitchioProtocol({ protocol: account?.protocol ?? null }),
    (next) =>
      runToast(async (run) => {
        if (account === undefined) return
        const result = await run(
          setCardSwitchioProtocol({ accountId: account.id, protocol: next })
        )
        if (!result.ok) return protocolErrorKeys[result.error.type]
      })
  )
  const autoLaunch = useInlineChoice<CardSwitchioAutoLaunch>(
    account?.autoLaunch ?? defaultCardSwitchioAutoLaunch,
    (next) =>
      runToast(async (run) => {
        if (account === undefined) return
        await run.ok(
          setCardSwitchioAutoLaunch({ accountId: account.id, autoLaunch: next })
        )
      })
  )
  const manualConfirm = useInlineChoice(
    account?.manualConfirm === sqliteTrue,
    (next: boolean) =>
      runToast(async (run) => {
        if (account === undefined) return
        await run.ok(
          setCardSwitchioManualConfirm({ accountId: account.id, enabled: next })
        )
      })
  )

  return (
    <Screen>
      <FadeHeader title={t("settings.paymentAccounts.method.cardSwitchio")} />
      <Section
        title={t("settings.cardSwitchioAccount.protocol.title")}
        footnote={t("settings.cardSwitchioAccount.protocol.description")}
      >
        <Card>
          <CardContent gap={8}>
            <OptionToggleGroup
              value={protocol.value}
              options={CardSwitchioProtocolSchema.options.map((value) => ({
                value,
                title: t(protocolLabelKeys[value].title),
                description: t(protocolLabelKeys[value].description),
                disabled: value === "comgate" && comgateUnavailableKey !== null,
              }))}
              disabled={account === undefined || protocol.saving}
              onChange={(next) => void protocol.choose(next)}
            />
            {comgateUnavailableKey === null ? null : (
              <Text
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
                color="muted-foreground"
              >
                {t(comgateUnavailableKey)}
              </Text>
            )}
          </CardContent>
        </Card>
      </Section>
      {account !== undefined && protocol.value === "comgate" ? (
        <ComgateLoginCard
          accountId={account.id}
          login={account.comgateLogin}
          secret={account.comgateSecret}
        />
      ) : null}
      {protocol.value === "comgate" ? null : (
        <Section title={t("settings.cardSwitchioAccount.info.title")}>
          <Card>
            <CardContent>
              <YStack gap={8}>
                {/* It leads into the list, so it is read before it. */}
                <Text fontSize={fontSize.sm} lineHeight={fontSize.sm}>
                  {t("settings.cardSwitchioAccount.info.description")}
                </Text>
                <Text
                  fontSize={fontSize.sm}
                  lineHeight={fontSize.sm}
                  color="muted-foreground"
                >{`• ${t("settings.cardSwitchioAccount.info.switchioPay")}`}</Text>
                <Text
                  fontSize={fontSize.sm}
                  lineHeight={fontSize.sm}
                  color="muted-foreground"
                >{`• ${t("settings.cardSwitchioAccount.info.contract")}`}</Text>
                <Button
                  size="lg"
                  variant="outline"
                  iconStart={ExternalLink}
                  label={t("settings.cardSwitchioAccount.info.switchioPayLink")}
                  onPress={() => void Linking.openURL(SWITCHIO_PAY_URL)}
                />
              </YStack>
            </CardContent>
          </Card>
        </Section>
      )}
      <Section
        title={t("settings.cardSwitchioAccount.autoLaunch.title")}
        footnote={t("settings.cardSwitchioAccount.autoLaunch.description")}
      >
        <Card>
          <CardContent>
            <OptionToggleGroup
              value={autoLaunch.value}
              options={CardSwitchioAutoLaunchSchema.options.map((value) => ({
                value,
                title: t(cardAutoLaunchLabelKeys[value].title),
                description: t(cardAutoLaunchLabelKeys[value].description),
              }))}
              disabled={account === undefined || autoLaunch.saving}
              onChange={(next) => void autoLaunch.choose(next)}
            />
          </CardContent>
        </Card>
      </Section>
      <Section
        title={t("settings.cardSwitchioAccount.manualConfirm.title")}
        footnote={t("settings.cardSwitchioAccount.manualConfirm.description")}
      >
        <SettingsTileList>
          <SwitchRow
            label={t("settings.cardSwitchioAccount.manualConfirm.label")}
            checked={manualConfirm.value}
            disabled={account === undefined || manualConfirm.saving}
            onCheckedChange={(next) => void manualConfirm.choose(next)}
          />
        </SettingsTileList>
      </Section>
      {/* The closure has its own screen: it needs `confirm`, this one `admin` (access/0011). */}
      <Button
        size="lg"
        variant="secondary"
        iconStart={CalendarCheck}
        label={t("settings.cardSwitchioAccount.closureLink")}
        onPress={() => router.push("/settings/card-closure")}
      />
      <AccountTransactionsLink accountId={account?.id} />
    </Screen>
  )
}

/**
 * The terminal's login to Comgate's REST API (comgate/0001): each half saved
 * as it is typed out, the password masked, and a check that asks Comgate
 * whether the terminal is there. Neither half is ever logged.
 */
function ComgateLoginCard({
  accountId,
  login,
  secret,
}: {
  readonly accountId: AccountId
  readonly login: NonEmptyString255 | null
  readonly secret: NonEmptyString255 | null
}) {
  const { t } = useTranslation()
  const appRun = useAppRun()
  const runToast = useRunToast()
  // Not in a demo account, which reaches no outside service (demo-data/0001).
  const reachable = useComgateReachable()
  const [checking, setChecking] = useState(false)
  const [checkResult, setCheckResult] = useState<
    keyof typeof comgateCheckKeys | null
  >(null)
  const credentials = comgateCredentialsOf({
    protocol: "comgate",
    comgateLogin: login,
    comgateSecret: secret,
  })

  const save = (input: {
    readonly login?: NonEmptyString255 | null
    readonly secret?: NonEmptyString255 | null
  }) => {
    setCheckResult(null)
    return runToast(async (run) => {
      await run.ok(setCardSwitchioComgateCredentials({ accountId, ...input }))
    })
  }

  const check = async () => {
    if (credentials === null || !reachable) return
    setChecking(true)
    setCheckResult(null)
    await using run = appRun()
    const result = await run(getComgateTerminalStatus(credentials))
    setChecking(false)
    setCheckResult(result.ok ? result.value : result.error.type)
  }

  return (
    <Section
      title={t("settings.cardSwitchioAccount.comgate.title")}
      footnote={t("settings.cardSwitchioAccount.comgate.description")}
    >
      <Card>
        <CardContent gap={16}>
          <FieldGroup>
            <InlineEditField
              label={t("settings.cardSwitchioAccount.comgate.login")}
              defaultValue={login}
              codec={optionalTextCodec}
              errorKey="settings.cardSwitchioAccount.comgate.invalid"
              onSave={(next) => save({ login: next })}
            />
            <InlineEditField
              label={t("settings.cardSwitchioAccount.comgate.secret")}
              defaultValue={secret}
              codec={optionalTextCodec}
              errorKey="settings.cardSwitchioAccount.comgate.invalid"
              secureTextEntry
              onSave={(next) => save({ secret: next })}
            />
          </FieldGroup>
          <Button
            variant="outline"
            iconStart={PlugZap}
            label={t("settings.cardSwitchioAccount.comgate.check")}
            pending={checking}
            // Comgate answers no browser (comgate/0001): the check would fail.
            disabled={credentials === null || !reachable}
            onPress={() => void check()}
          />
          {checkResult === null ? null : (
            <Alert
              variant={checkResult === "ONLINE" ? "success" : "destructive"}
              icon={checkResult === "ONLINE" ? CircleCheck : TriangleAlert}
            >
              <AlertDescription>
                {t(comgateCheckKeys[checkResult])}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </Section>
  )
}
