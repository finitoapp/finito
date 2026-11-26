import type { Result } from "@evolu/common"
import {
  type ReceiptPrinter,
  receiptPrinterOf,
  receiptPrinterQuery,
  selectReceiptPrinter,
  setReceiptPrinterCharset,
} from "@payky/core/evolu/device-account"
import { receiptPrinterCharsets } from "@payky/core/integrations/escpos/escpos-charsets"
import {
  encodePrint,
  goojprtLatin2Switch,
} from "@payky/core/integrations/escpos/escpos-encoder"
import { receiptPrinterTestPage } from "@payky/core/integrations/escpos/receipt-printer-test-page"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useAtomValue } from "jotai"
import Bluetooth from "lucide-react-native/icons/bluetooth"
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
import {
  Alert,
  AlertAction,
  AlertDescription,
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
import { useDeviceEvoluQuery } from "../../../hooks/use-evolu-query.ts"
import { useToast } from "../../../hooks/use-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import {
  listPairedDevices,
  onPairedDevicesChange,
  openAppSettings,
  openBluetoothSettings,
  type PairedDevice,
  printOnReceiptPrinter,
  type ReceiptPrinterFailure,
} from "../../../platform/receipt-printer.ts"
import {
  receiptPrinterCharsetDescriptionKeys,
  receiptPrinterCharsetTitleKeys,
  receiptPrinterFailureKeys,
} from "./receipt-printer-copy.ts"

const pairedDevicesQueryKey = ["receiptPrinterDevices"] as const

interface PrintFailure {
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
  const printer = receiptPrinterOf(
    useDeviceEvoluQuery(receiptPrinterQuery).data[0]
  )
  const devices = usePairedDevices()
  const [failure, setFailure] = useState<PrintFailure | null>(null)

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>{t("settings.receiptPrinter.printer.title")}</CardTitle>
          <CardDescription>
            {t("settings.receiptPrinter.printer.description")}
          </CardDescription>
        </CardHeader>
        <CardContent gap={12}>
          {devices.data === undefined ? (
            <Skeleton h={56} />
          ) : (
            <PairedDeviceList
              result={devices.data}
              printer={printer}
              onRetry={() => void devices.refetch()}
              onChoose={(device) => {
                setFailure(null)
                selectReceiptPrinter(deviceEvolu, device)
              }}
            />
          )}
        </CardContent>
        {printer === null ? null : (
          <CardFooter justify="flex-end">
            <Button
              variant="ghost"
              label={t("settings.receiptPrinter.remove")}
              onPress={() => {
                setFailure(null)
                selectReceiptPrinter(deviceEvolu, null)
              }}
            />
          </CardFooter>
        )}
      </Card>
      {printer === null ? null : (
        <PrinterCharacters
          printer={printer}
          failure={failure}
          onFailure={setFailure}
        />
      )}
    </>
  )
}

function PairedDeviceList({
  result,
  printer,
  onRetry,
  onChoose,
}: {
  readonly result: Result<ReadonlyArray<PairedDevice>, ReceiptPrinterFailure>
  readonly printer: ReceiptPrinter | null
  readonly onRetry: () => void
  readonly onChoose: (device: PairedDevice) => void
}) {
  const { t } = useTranslation()
  const [showAll, setShowAll] = useState(false)

  if (!result.ok)
    return <FailureAlert failure={result.error} retry={onRetry} />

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
  readonly failure: PrintFailure | null
  readonly onFailure: (failure: PrintFailure | null) => void
}) {
  const { t } = useTranslation()
  const deviceEvolu = useAtomValue(deviceEvoluAtom)
  const confirm = useConfirm()
  const toast = useToast()
  const [pending, setPending] = useState(false)

  const send = async (bytes: Uint8Array, retry: () => void) => {
    onFailure(null)
    setPending(true)
    const result = await printOnReceiptPrinter(printer.address, bytes)
    setPending(false)
    if (!result.ok) onFailure({ failure: result.error, retry })
    return result.ok
  }

  const printTestPage = async () => {
    const bytes = encodePrint(
      receiptPrinterTestPage({
        appName: appBrand.names.en.nominative,
        printedAt: new Date(),
        charset: printer.charset,
        charsetNames: {
          "windows-1250": t(receiptPrinterCharsetTitleKeys["windows-1250"]),
          cp852: t(receiptPrinterCharsetTitleKeys.cp852),
          plain: t(receiptPrinterCharsetTitleKeys.plain),
        },
      })
    )
    if (await send(bytes, () => void printTestPage()))
      toast.success(
        t("settings.receiptPrinter.testPage.sent", { name: printer.name })
      )
  }

  const switchGoojprt = async () => {
    const confirmed = await confirm({
      title: t("settings.receiptPrinter.goojprt.confirm.title"),
      description: t("settings.receiptPrinter.goojprt.confirm.description"),
      confirmLabel: t("settings.receiptPrinter.goojprt.action"),
      cancelLabel: t("settings.receiptPrinter.goojprt.confirm.cancel"),
      variant: "destructive",
    })
    if (!confirmed) return
    if (!(await send(goojprtLatin2Switch, () => void switchGoojprt()))) return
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
      <Card>
        <CardHeader>
          <CardTitle>{t("settings.receiptPrinter.charset.title")}</CardTitle>
          <CardDescription>
            {t("settings.receiptPrinter.charset.description")}
          </CardDescription>
        </CardHeader>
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

function FailureAlert({
  failure,
  retry,
}: {
  readonly failure: ReceiptPrinterFailure
  readonly retry: () => void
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
        {failure === "unsupported" ? null : (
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
