import type { Result } from "@evolu/common"
import {
  type PairedPrinter,
  type ReceiptPrinter,
  selectReceiptPrinter,
  setReceiptPrinterCharset,
} from "@payky/core/evolu/device-account"
import { receiptPrinterCharsets } from "@payky/core/integrations/escpos/escpos-charsets"
import {
  goojprtLatin2Switch,
  type PrintSection,
} from "@payky/core/integrations/escpos/escpos-encoder"
import {
  builtInPrinterTestPage,
  receiptPrinterTestPage,
} from "@payky/core/integrations/escpos/receipt-printer-test-page"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useAtomValue } from "jotai"
import Bluetooth from "lucide-react-native/icons/bluetooth"
import Copy from "lucide-react-native/icons/copy"
import Info from "lucide-react-native/icons/info"
import Printer from "lucide-react-native/icons/printer"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { Suspense, useEffect, useState } from "react"
import { AppState } from "react-native"
import { XStack } from "tamagui"
import { deviceEvoluAtom } from "../../../atoms/device-evolu.ts"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { LoadingView } from "../../../components/loading-view.tsx"
import { OptionToggleGroup } from "../../../components/option-toggle-group.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "../../../components/ui/alert.tsx"
import { Button } from "../../../components/ui/button.tsx"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../../components/ui/card.tsx"
import { Skeleton } from "../../../components/ui/skeleton.tsx"
import { appBrand } from "../../../core/app-brand.ts"
import { useConfirm } from "../../../hooks/use-confirm.ts"
import { useCopyToClipboard } from "../../../hooks/use-copy-to-clipboard.ts"
import { useToast } from "../../../hooks/use-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import {
  type BrowserPrinterWay,
  BUILT_IN_PRINTER_ADDRESS,
  browserForgetsBluetoothLePrinters,
  browserPrinterWayOf,
  browserPrinterWays,
  choosePrinterInBrowser,
  isBuiltInPrinterAddress,
  isBuiltInPrinterAvailable,
  listPairedDevices,
  onPairedDevicesChange,
  openAppSettings,
  openBluetoothSettings,
  printOnReceiptPrinter,
  type ReceiptPrinterFailure,
  type ReceiptPrintOutcome,
  receiptPrinterChoice,
  sendBytesToReceiptPrinter,
} from "../../../platform/receipt-printer.ts"
import { control } from "../../../theme/tokens.ts"
import {
  browserPrinterWayKeys,
  receiptPrinterCharsetDescriptionKeys,
  receiptPrinterCharsetTitleKeys,
  receiptPrinterFailureKeys,
} from "./receipt-printer-copy.ts"
import { useReceiptPrinter } from "./use-receipt-printer.ts"

const pairedDevicesQueryKey = ["receiptPrinterDevices"] as const
const browserPrinterWaysQueryKey = ["receiptPrinterWays"] as const

const BLUETOOTH_FLAG_ADDRESS =
  "chrome://flags/#enable-web-bluetooth-new-permissions-backend"

interface RetryableFailure {
  readonly failure: ReceiptPrinterFailure
  readonly retry: () => void
}

export function ReceiptPrinterSettingsPage() {
  const { t } = useTranslation()
  return (
    <Screen>
      <FadeHeader title={t("settings.receiptPrinter.title")} />
      <Suspense fallback={<LoadingView />}>
        <ReceiptPrinterSettings />
      </Suspense>
    </Screen>
  )
}

function usePairedDevices() {
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: pairedDevicesQueryKey,
    queryFn: listPairedDevices,
    retry: false,
  })
  const listingAgainWouldReopenPermissionScreen =
    query.data?.ok === false && query.data.error === "permissionDenied"

  useEffect(() => {
    if (listingAgainWouldReopenPermissionScreen) return
    const listAgain = () =>
      void queryClient.invalidateQueries({ queryKey: pairedDevicesQueryKey })
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") listAgain()
    })
    const stopListening = onPairedDevicesChange(listAgain)
    return () => {
      subscription.remove()
      stopListening()
    }
  }, [queryClient, listingAgainWouldReopenPermissionScreen])

  return query
}

function ReceiptPrinterSettings() {
  const { t } = useTranslation()
  const deviceEvolu = useAtomValue(deviceEvoluAtom)
  const choice = receiptPrinterChoice()
  const hasBuiltIn = isBuiltInPrinterAvailable()
  const printer = useReceiptPrinter()
  const onBuiltIn = printer !== null && isBuiltInPrinterAddress(printer.address)
  const otherPrinter = onBuiltIn ? null : printer
  const [otherOpened, setOtherOpened] = useState(false)
  const showsOther =
    choice !== null && (!hasBuiltIn || otherPrinter !== null || otherOpened)
  const [failure, setFailure] = useState<RetryableFailure | null>(null)

  const choose = (chosen: PairedPrinter | null) => {
    setFailure(null)
    selectReceiptPrinter(deviceEvolu, chosen)
  }

  return (
    <>
      <Section
        title={t("settings.receiptPrinter.printer.title")}
        footnote={t(
          hasBuiltIn
            ? "settings.receiptPrinter.printer.descriptionBuiltIn"
            : "settings.receiptPrinter.printer.description"
        )}
      >
        <Card>
          <CardContent gap={12}>
            {hasBuiltIn ? (
              <OptionToggleGroup
                value={printer?.address ?? null}
                options={[
                  {
                    value: BUILT_IN_PRINTER_ADDRESS,
                    icon: Printer,
                    title: t("settings.receiptPrinter.builtIn"),
                    description: t(
                      "settings.receiptPrinter.builtIn.description"
                    ),
                  },
                ]}
                onChange={() => {
                  if (!onBuiltIn) choose(null)
                }}
              />
            ) : null}
            {showsOther ? (
              choice === "browserPicker" ? (
                <BrowserPrinterChoice
                  printer={otherPrinter}
                  onChoose={choose}
                />
              ) : (
                <PairedDeviceList printer={otherPrinter} onChoose={choose} />
              )
            ) : null}
            {showsOther || choice === null ? null : (
              <XStack justify="flex-start">
                <Button
                  variant="outline"
                  size="sm"
                  iconStart={Bluetooth}
                  label={t("settings.receiptPrinter.otherPrinter")}
                  onPress={() => setOtherOpened(true)}
                />
              </XStack>
            )}
            {onBuiltIn && failure !== null ? (
              <FailureAlert {...failure} />
            ) : null}
          </CardContent>
          {printer === null ? null : (
            <CardFooter justify="flex-end">
              {onBuiltIn ? (
                <TestPageButton printer={printer} onFailure={setFailure} />
              ) : (
                <Button
                  variant="ghost"
                  label={t("settings.receiptPrinter.remove")}
                  onPress={() => choose(null)}
                />
              )}
            </CardFooter>
          )}
        </Card>
      </Section>
      {otherPrinter === null ? null : (
        <PrinterCharacters
          printer={otherPrinter}
          failure={failure}
          onFailure={setFailure}
        />
      )}
    </>
  )
}

function BrowserPrinterChoice({
  printer,
  onChoose,
}: {
  readonly printer: ReceiptPrinter | null
  readonly onChoose: (printer: PairedPrinter) => void
}) {
  const { t } = useTranslation()
  const [failure, setFailure] = useState<RetryableFailure | null>(null)
  const ways = useQuery({
    queryKey: browserPrinterWaysQueryKey,
    queryFn: browserPrinterWays,
  }).data
  const [firstWay, otherWay] = ways ?? []
  const usesBluetoothLe =
    (printer === null ? firstWay : browserPrinterWayOf(printer.address)) ===
    "bluetoothLe"

  const choose = async (way: BrowserPrinterWay) => {
    setFailure(null)
    const chosen = await choosePrinterInBrowser(way)
    if (!chosen.ok)
      setFailure({ failure: chosen.error, retry: () => void choose(way) })
    else if (chosen.value !== null) onChoose(chosen.value)
  }

  return (
    <>
      {printer === null ? null : (
        <OptionToggleGroup
          value={printer.address}
          options={[
            {
              value: printer.address,
              icon: Printer,
              title: printer.name,
              description: t(
                browserPrinterWayKeys[browserPrinterWayOf(printer.address)]
              ),
            },
          ]}
          onChange={() => void choose(browserPrinterWayOf(printer.address))}
        />
      )}
      {failure === null ? null : <FailureAlert {...failure} />}
      {ways === undefined ? <Skeleton h={36} /> : null}
      {ways?.length === 0 ? <FailureAlert failure="unsupported" /> : null}
      <XStack justify="flex-start" flexWrap="wrap" gap={8}>
        {firstWay === undefined ? null : (
          <Button
            variant="outline"
            size="sm"
            iconStart={Bluetooth}
            label={t("settings.receiptPrinter.choosePrinter")}
            onPress={() => void choose(firstWay)}
          />
        )}
        {otherWay === undefined ? null : (
          <Button
            variant="ghost"
            size="sm"
            label={t("settings.receiptPrinter.connectAnotherWay")}
            onPress={() => void choose(otherWay)}
          />
        )}
      </XStack>
      {usesBluetoothLe && browserForgetsBluetoothLePrinters() ? (
        <BluetoothFlagHint />
      ) : null}
    </>
  )
}

function BluetoothFlagHint() {
  const { t } = useTranslation()
  const copy = useCopyToClipboard()
  return (
    <Alert variant="info" icon={Info}>
      <AlertTitle>
        {t("settings.receiptPrinter.bluetoothFlag.title")}
      </AlertTitle>
      <AlertDescription>
        {t("settings.receiptPrinter.bluetoothFlag.description")}
        {BLUETOOTH_FLAG_ADDRESS}
      </AlertDescription>
      <AlertAction>
        <Button
          variant="outline"
          size="sm"
          iconStart={Copy}
          label={t("settings.receiptPrinter.bluetoothFlag.copy")}
          onPress={() =>
            void copy(BLUETOOTH_FLAG_ADDRESS, {
              copied: t("settings.receiptPrinter.bluetoothFlag.copied"),
              failed: t("settings.receiptPrinter.bluetoothFlag.copyFailed"),
            })
          }
        />
      </AlertAction>
    </Alert>
  )
}

function PairedDeviceList({
  printer,
  onChoose,
}: {
  readonly printer: ReceiptPrinter | null
  readonly onChoose: (device: PairedPrinter) => void
}) {
  const { t } = useTranslation()
  const devices = usePairedDevices()
  const [showAll, setShowAll] = useState(false)

  const result = devices.data
  if (result === undefined) return <Skeleton h={control.lg} />
  if (!result.ok)
    return (
      <FailureAlert
        failure={result.error}
        retry={() => void devices.refetch()}
      />
    )

  const shown = result.value.filter(
    (device) =>
      showAll || device.isPrinter || device.address === printer?.address
  )
  const chosenGone =
    printer !== null &&
    !result.value.some((device) => device.address === printer.address)

  return (
    <>
      {chosenGone ? (
        <Alert variant="warning" icon={TriangleAlert}>
          <AlertDescription>
            {t("settings.receiptPrinter.chosenGone", { name: printer.name })}
          </AlertDescription>
        </Alert>
      ) : null}
      {shown.length === 0 ? (
        <Alert icon={Bluetooth}>
          <AlertDescription>
            {t("settings.receiptPrinter.empty")}
          </AlertDescription>
          <AlertAction>
            <Button
              variant="outline"
              size="sm"
              label={t("settings.receiptPrinter.openBluetoothSettings")}
              onPress={openBluetoothSettings}
            />
          </AlertAction>
        </Alert>
      ) : (
        <OptionToggleGroup
          value={printer?.address ?? null}
          options={shown.map((device) => ({
            value: device.address,
            icon: device.isPrinter ? Printer : Bluetooth,
            title: device.name,
            ...(device.isPrinter
              ? {}
              : { description: t("settings.receiptPrinter.notPrinter") }),
          }))}
          onChange={(address) => {
            const device = shown.find((option) => option.address === address)
            if (device !== undefined && address !== printer?.address)
              onChoose(device)
          }}
        />
      )}
      {shown.length === result.value.length ? null : (
        <XStack justify="flex-start">
          <Button
            variant="outline"
            size="sm"
            label={t("settings.receiptPrinter.showAll")}
            onPress={() => setShowAll(true)}
          />
        </XStack>
      )}
    </>
  )
}

function PrinterCharacters({
  printer,
  failure,
  onFailure,
}: {
  readonly printer: ReceiptPrinter
  readonly failure: RetryableFailure | null
  readonly onFailure: (failure: RetryableFailure | null) => void
}) {
  const { t } = useTranslation()
  const deviceEvolu = useAtomValue(deviceEvoluAtom)
  const confirm = useConfirm()
  const { pending, send, printTestPage } = useTestPage(printer, onFailure)

  const switchGoojprt = async () => {
    const confirmed = await confirm({
      title: t("settings.receiptPrinter.goojprt.confirm.title"),
      description: t("settings.receiptPrinter.goojprt.confirm.description"),
      confirmLabel: t("settings.receiptPrinter.goojprt.action"),
      cancelLabel: t("settings.receiptPrinter.goojprt.confirm.cancel"),
      variant: "destructive",
    })
    if (!confirmed) return
    if (
      !(await send(
        () => sendBytesToReceiptPrinter(printer.address, goojprtLatin2Switch),
        () => void switchGoojprt()
      ))
    )
      return
    const printNow = await confirm({
      title: t("settings.receiptPrinter.goojprt.switched.title"),
      description: t("settings.receiptPrinter.goojprt.switched.description"),
      confirmLabel: t("settings.receiptPrinter.testPage"),
      cancelLabel: t("settings.receiptPrinter.goojprt.switched.later"),
    })
    if (printNow) await printTestPage()
  }

  return (
    <>
      <Section
        title={t("settings.receiptPrinter.charset.title")}
        footnote={t("settings.receiptPrinter.charset.description")}
      >
        <Card>
          <CardContent gap={12}>
            <OptionToggleGroup
              value={printer.charset}
              options={receiptPrinterCharsets.map((charset) => ({
                value: charset,
                title: t(receiptPrinterCharsetTitleKeys[charset]),
                description: t(receiptPrinterCharsetDescriptionKeys[charset]),
              }))}
              onChange={(charset) =>
                setReceiptPrinterCharset(deviceEvolu, charset)
              }
            />
            {failure === null ? null : <FailureAlert {...failure} />}
          </CardContent>
          <CardFooter justify="flex-end">
            <Button
              iconStart={Printer}
              label={t("settings.receiptPrinter.testPage")}
              pending={pending}
              onPress={() => void printTestPage()}
            />
          </CardFooter>
        </Card>
      </Section>
      {printer.charset === "cp852" ? (
        <Card>
          <CardHeader>
            <CardTitle>{t("settings.receiptPrinter.goojprt.title")}</CardTitle>
            <CardDescription>
              {t("settings.receiptPrinter.goojprt.description")}
            </CardDescription>
          </CardHeader>
          <CardFooter justify="flex-end">
            <Button
              variant="outline"
              label={t("settings.receiptPrinter.goojprt.action")}
              disabled={pending}
              onPress={() => void switchGoojprt()}
            />
          </CardFooter>
        </Card>
      ) : null}
    </>
  )
}

function useTestPage(
  printer: ReceiptPrinter,
  onFailure: (failure: RetryableFailure | null) => void
) {
  const { t } = useTranslation()
  const toast = useToast()
  const [pending, setPending] = useState(false)

  const send = async (
    print: () => Promise<Result<ReceiptPrintOutcome, ReceiptPrinterFailure>>,
    retry: () => void
  ) => {
    onFailure(null)
    setPending(true)
    const result = await print()
    setPending(false)
    if (!result.ok) onFailure({ failure: result.error, retry })
    return result.ok && result.value === "printed"
  }

  const testPage = (): ReadonlyArray<PrintSection> => {
    const heading = {
      appName: appBrand.names.en.nominative,
      printedAt: new Date(),
    }
    return isBuiltInPrinterAddress(printer.address)
      ? builtInPrinterTestPage(heading)
      : receiptPrinterTestPage({
          ...heading,
          charset: printer.charset,
          charsetNames: {
            "windows-1250": t(receiptPrinterCharsetTitleKeys["windows-1250"]),
            cp852: t(receiptPrinterCharsetTitleKeys.cp852),
            plain: t(receiptPrinterCharsetTitleKeys.plain),
          },
        })
  }

  const printTestPage = async () => {
    const sections = testPage()
    if (
      await send(
        () => printOnReceiptPrinter(printer.address, sections),
        () => void printTestPage()
      )
    )
      toast.success(
        t("settings.receiptPrinter.testPage.sent", { name: printer.name })
      )
  }

  return { pending, send, printTestPage }
}

function TestPageButton({
  printer,
  onFailure,
}: {
  readonly printer: ReceiptPrinter
  readonly onFailure: (failure: RetryableFailure | null) => void
}) {
  const { t } = useTranslation()
  const { pending, printTestPage } = useTestPage(printer, onFailure)
  return (
    <Button
      iconStart={Printer}
      label={t("settings.receiptPrinter.testPage")}
      pending={pending}
      onPress={() => void printTestPage()}
    />
  )
}

function FailureAlert({
  failure,
  retry,
}: {
  readonly failure: ReceiptPrinterFailure
  readonly retry?: () => void
}) {
  const { t } = useTranslation()
  return (
    <Alert variant="destructive" icon={TriangleAlert}>
      <AlertDescription>
        {t(receiptPrinterFailureKeys[failure])}
      </AlertDescription>
      <AlertAction>
        {failure === "permissionDenied" ? (
          <Button
            variant="outline"
            size="sm"
            label={t("settings.receiptPrinter.openAppSettings")}
            onPress={() => void openAppSettings()}
          />
        ) : null}
        {failure === "bluetoothOff" ? (
          <Button
            variant="outline"
            size="sm"
            label={t("settings.receiptPrinter.openBluetoothSettings")}
            onPress={openBluetoothSettings}
          />
        ) : null}
        {retry === undefined || failure === "unsupported" ? null : (
          <Button
            variant="outline"
            size="sm"
            label={t("settings.receiptPrinter.tryAgain")}
            onPress={retry}
          />
        )}
      </AlertAction>
    </Alert>
  )
}
