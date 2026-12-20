import { documentsRefusalKeys } from "@payky/app-shared/business-identity-form"
import { formatDateTime } from "@payky/app-shared/format-date"
import { paperLines } from "@payky/app-shared/paper-lines"
import { receiptPrinterQuery } from "@payky/core/evolu/device-account"
import { setDocumentShowsEetCode } from "@payky/core/modules/app-settings/app-settings-actions"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { documentShowsEetCode } from "@payky/core/modules/app-settings/app-settings-utils"
import { establishmentQuery } from "@payky/core/modules/establishment/establishment-queries"
import { printedEstablishmentAddress } from "@payky/core/modules/establishment/establishment-utils"
import type { LegalEntityRow } from "@payky/core/modules/legal-entity/legal-entity"
import {
  switchDocumentsOff,
  switchDocumentsOn,
} from "@payky/core/modules/legal-entity/legal-entity-actions"
import {
  documentImageQuery,
  legalEntityQuery,
} from "@payky/core/modules/legal-entity/legal-entity-queries"
import {
  documentImageOf,
  documentsAreOffered,
  issuesDocuments,
  isVatPayer,
  missingIdentityValues,
} from "@payky/core/modules/legal-entity/legal-entity-utils"
import { numberingCodesQuery } from "@payky/core/modules/numbering-code/numbering-code-queries"
import { formatPostalAddress } from "@payky/core/modules/shared/postal-address"
import { defaultTaxDocumentNumberFormat } from "@payky/core/modules/tax-document/tax-document-number-utils"
import { taxDocumentNumberSeriesQuery } from "@payky/core/modules/tax-document/tax-document-queries"
import { sampleDocumentNumber } from "@payky/core/modules/tax-document/tax-document-sample"
import { router } from "expo-router"
import Building2 from "lucide-react-native/icons/building-2"
import Hash from "lucide-react-native/icons/hash"
import ImageIcon from "lucide-react-native/icons/image"
import Info from "lucide-react-native/icons/info"
import MapPin from "lucide-react-native/icons/map-pin"
import Printer from "lucide-react-native/icons/printer"
import ReceiptText from "lucide-react-native/icons/receipt-text"
import TextIcon from "lucide-react-native/icons/text"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { type ReactNode, Suspense, useMemo, useState } from "react"
import { Image, PixelRatio } from "react-native"
import { Text, XStack, YStack } from "tamagui"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "../../../components/ui/alert.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import { Icon } from "../../../components/ui/icon.tsx"
import { Switch } from "../../../components/ui/switch.tsx"
import {
  VerticalNav,
  type VerticalNavItem,
} from "../../../components/vertical-nav.tsx"
import { useRequirePermission } from "../../../core/use-access.ts"
import { useConfirm } from "../../../hooks/use-confirm.ts"
import {
  useEvoluQuery,
  usePreloadDeviceEvoluQueries,
  usePreloadEvoluQueries,
} from "../../../hooks/use-evolu-query.ts"
import { useInlineChoice } from "../../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import { isReceiptPrinterSupported } from "../../../platform/receipt-printer.ts"
import { edge, fontSize, fontWeight } from "../../../theme/tokens.ts"
import { documentImagePreview } from "../../shared/document-image-preview.ts"
import { MethodPolicySection } from "../../shared/method-policy-section.tsx"
import { ReceiptPreview } from "../../shared/receipt-preview.tsx"
import { useDocumentsOverview } from "../../shared/use-documents-overview.ts"
import { useEetSettings } from "../../shared/use-eet-settings.ts"
import { useNumberingCode } from "../../shared/use-numbering-code.ts"
import { useReceiptPrinter } from "../receipt-printer/use-receipt-printer.ts"
import { documentsSwitchStep, footerSummary } from "./receipts-utils.ts"
import { sampleReceiptQueries, useSampleReceipt } from "./use-sample-receipt.ts"

const setupHref = "/settings/receipts/setup"
const receiptsDeviceQueries = [receiptPrinterQuery]

/** The paper lines the collapsed preview draws: the seller and the number. */
const collapsedLines = 18

/**
 * Finito's Receipts (settings/0011): a summary of what the documents print.
 * The state of the documents, with a button that switches them on (the
 * setup wizard while the identity is incomplete), and EET's warning while
 * it reports with documents off (eet/0021); which payments get a document,
 * per payment-method group (settings/0013); the next receipt as it
 * prints, collapsed; a row for each part of the paper (the logo, the
 * premises, the footer and the number), each opening its own screen; this
 * device's printer; and, while documents are on, switching them off after
 * a confirmation. Where documents are not offered, a note and the way to
 * the document numbering.
 */
export function ReceiptsSettingsPage() {
  usePreloadEvoluQueries(sampleReceiptQueries)
  usePreloadDeviceEvoluQueries(receiptsDeviceQueries)
  const { t } = useTranslation()
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const [settings] = useEvoluQuery(settingsQuery).data

  return (
    <Screen>
      <FadeHeader title={t("settings.receipts.title")} />
      {legalEntity !== undefined &&
      documentsAreOffered(legalEntity, settings) ? (
        <Receipts legalEntity={legalEntity} />
      ) : (
        <>
          <Alert variant="info" icon={Info}>
            <AlertDescription>
              {t("settings.receipts.notOffered")}
            </AlertDescription>
          </Alert>
          <VerticalNav
            items={[
              {
                kind: "link",
                href: "/settings/document-numbering",
                icon: <Icon icon={Hash} color="muted-foreground" />,
                label: t("settings.documentNumbering.title"),
              },
            ]}
          />
        </>
      )}
    </Screen>
  )
}

function Receipts({ legalEntity }: { readonly legalEntity: LegalEntityRow }) {
  const { t } = useTranslation()
  const on = legalEntity.documentsIssuedFrom !== null
  return (
    <>
      {on ? (
        <DocumentsOnSection legalEntity={legalEntity} />
      ) : (
        <DocumentsOffSection legalEntity={legalEntity} />
      )}
      <MethodPolicySection
        title={t("settings.documentPolicy.title")}
        footnote={[
          t("settings.documentPolicy.footnote"),
          t("settings.documentPolicy.nextTime"),
        ]}
        subject="document"
      />
      {on ? <PreviewSection /> : null}
      <OnReceiptSection on={on} legalEntity={legalEntity} />
      {isReceiptPrinterSupported() ? (
        <VerticalNav
          title={t("settings.receipts.printing")}
          items={[
            {
              kind: "link",
              href: "/settings/printer",
              icon: <Icon icon={Printer} color="muted-foreground" />,
              label: t("settings.receiptPrinter.title"),
              value: <PrinterValue />,
            },
          ]}
        />
      ) : null}
      {on ? <SwitchOffButton /> : null}
    </>
  )
}

/**
 * Documents are on: since when, whether a payment still waits for its
 * document, and the company they name, opening Business. While the
 * identity misses a value, documents wait, and the wizard fills it.
 */
function DocumentsOnSection({
  legalEntity,
}: {
  readonly legalEntity: LegalEntityRow
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const [settings] = useEvoluQuery(settingsQuery).data
  const missing = missingIdentityValues(legalEntity)
  const issuedFrom = legalEntity.documentsIssuedFrom ?? 0
  const issuing = issuesDocuments(legalEntity, settings)

  return (
    <YStack gap={8}>
      <Card>
        <CardContent>
          <XStack gap={10} items="flex-start">
            <YStack
              mt={4}
              w={10}
              h={10}
              rounded={999}
              bg={issuing ? "success-fill" : "warning-fill"}
              aria-hidden
            />
            <YStack flex={1} gap={4}>
              <Text
                fontSize={fontSize.base}
                lineHeight={fontSize.base}
                fontWeight={fontWeight.bold}
              >
                {t(
                  isVatPayer(legalEntity)
                    ? "settings.receipts.status.onSimplified"
                    : "settings.receipts.status.onReceipts"
                )}
              </Text>
              <Text
                fontSize={fontSize.xs}
                lineHeight={fontSize.xs}
                color="muted-foreground"
              >
                {issuing
                  ? t("settings.receipts.status.onSince", {
                      moment: formatDateTime(new Date(issuedFrom), locale),
                    })
                  : t("settings.documents.waitsForIdentity")}
              </Text>
              <Suspense fallback={null}>
                <DocumentsStillWaiting />
              </Suspense>
            </YStack>
          </XStack>
        </CardContent>
      </Card>
      {missing.length > 0 ? (
        <IdentityMissingAlert />
      ) : (
        <VerticalNav
          items={[
            {
              kind: "link",
              href: "/settings/profile",
              icon: <Icon icon={Building2} color="muted-foreground" />,
              label: (
                <YStack gap={2} shrink={1}>
                  <Text
                    fontSize={fontSize.sm}
                    lineHeight={fontSize.sm}
                    fontWeight={fontWeight.semibold}
                  >
                    {legalEntity.legalName}
                  </Text>
                  <Text
                    fontSize={fontSize.xs}
                    lineHeight={fontSize.xs}
                    color="muted-foreground"
                  >
                    {t("settings.receipts.status.business", {
                      registrationNumber: legalEntity.registrationNumber ?? "",
                    })}
                  </Text>
                </YStack>
              ),
              accessibilityLabel: t("settings.receipts.openBusiness"),
            },
          ]}
        />
      )}
    </YStack>
  )
}

function IdentityMissingAlert() {
  const { t } = useTranslation()
  return (
    <Alert variant="warning" icon={Info}>
      <AlertDescription>
        {t("settings.receipts.identityMissing")}
      </AlertDescription>
      <AlertAction>
        <Button
          size="sm"
          label={t("settings.receipts.fillIn")}
          onPress={() => router.push(setupHref)}
        />
      </AlertAction>
    </Alert>
  )
}

function DocumentsStillWaiting() {
  const { t } = useTranslation()
  const { stillWaiting } = useDocumentsOverview()
  if (stillWaiting === 0) return null
  return (
    <Text fontSize={fontSize.xs} lineHeight={fontSize.xs} color="warning">
      {t("settings.documents.stillWaiting", { count: stillWaiting })}
    </Text>
  )
}

/**
 * Documents are off: one button switches them on, as the owner
 * (settings/0011), at once over a complete identity and through the
 * wizard, the owner's by its route, while it misses a value.
 */
function DocumentsOffSection({
  legalEntity,
}: {
  readonly legalEntity: LegalEntityRow
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const { require } = useRequirePermission()
  const [pending, setPending] = useState(false)
  const wizard = documentsSwitchStep(legalEntity, true) === "wizard"
  const eet = useEetSettings()

  const switchOn = async () => {
    if (wizard) {
      router.push(setupHref)
      return
    }
    if (!(await require("admin", "access.action.switchDocuments"))) return
    setPending(true)
    await runToast(async (run) => {
      const switched = await run(switchDocumentsOn())
      return switched.ok ? undefined : documentsRefusalKeys[switched.error.type]
    })
    setPending(false)
  }

  return (
    <YStack gap={8}>
      {eet.isEnabled ? (
        <Alert variant="warning" icon={TriangleAlert}>
          <AlertTitle>{t("settings.eetPolicy.documentsOff.title")}</AlertTitle>
          <AlertDescription>
            {t("settings.eetPolicy.documentsOff.description")}
          </AlertDescription>
        </Alert>
      ) : null}
      <Card>
        <CardContent>
          <YStack items="center" gap={8} py={8}>
            <Text
              fontSize={fontSize.lg}
              lineHeight={fontSize.lg}
              fontWeight={fontWeight.bold}
              text="center"
            >
              {t("settings.receipts.off.title")}
            </Text>
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="muted-foreground"
              text="center"
            >
              {t("settings.receipts.off.description")}
            </Text>
            <Button
              mt={8}
              size="lg"
              w="100%"
              label={t("settings.receipts.off.switchOn")}
              pending={pending}
              onPress={() => void switchOn()}
            />
            {wizard ? (
              <Text
                fontSize={fontSize.xs}
                lineHeight={fontSize.xs}
                color="muted-foreground"
                text="center"
              >
                {t("settings.receipts.off.wizardHint")}
              </Text>
            ) : null}
          </YStack>
        </CardContent>
      </Card>
    </YStack>
  )
}

/**
 * The next receipt as it prints, collapsed to the seller and the number
 * until the merchant opens it whole.
 */
function PreviewSection() {
  const { t } = useTranslation()
  const rows = useSampleReceipt()
  const [open, setOpen] = useState(false)
  const lineCount = useMemo(
    () => (rows === null ? 0 : paperLines(rows).length),
    [rows]
  )
  const collapsible = lineCount > collapsedLines

  return (
    <Section
      title={t("settings.receipts.preview.title")}
      footnote={
        rows === null
          ? t("settings.receipts.preview.unavailable")
          : t("settings.receipts.preview.description")
      }
    >
      {rows === null ? null : (
        <YStack gap={8}>
          <ReceiptPreview
            rows={rows}
            to={open || !collapsible ? undefined : collapsedLines}
          />
          {collapsible ? (
            <Button
              variant="secondary"
              label={t(
                open
                  ? "settings.receipts.preview.collapse"
                  : "settings.receipts.preview.expand"
              )}
              onPress={() => setOpen(!open)}
            />
          ) : null}
        </YStack>
      )}
    </Section>
  )
}

/** The parts of the paper, each with what it prints now and a screen of its own. */
function OnReceiptSection({
  on,
  legalEntity,
}: {
  readonly on: boolean
  readonly legalEntity: LegalEntityRow
}) {
  const { t } = useTranslation()
  const [settings] = useEvoluQuery(settingsQuery).data
  const [establishment] = useEvoluQuery(establishmentQuery).data
  const premises = printedEstablishmentAddress(establishment, legalEntity)
  const footer = footerSummary(settings?.documentFooter ?? null)
  const runToast = useRunToast()
  // Read whenever a document is drawn, so it applies to the documents
  // issued before too, and offered whether or not EET is on
  // (tax-document/0036).
  const showsEetCode = useInlineChoice(documentShowsEetCode(settings), (next) =>
    runToast(async (run) => {
      await run.ok(setDocumentShowsEetCode(next))
    })
  )
  const eetCodeLabel = t("settings.receipts.eetCode.label")
  const items: ReadonlyArray<VerticalNavItem> = [
    {
      kind: "link",
      href: "/settings/receipts/image",
      icon: <Icon icon={ImageIcon} color="muted-foreground" />,
      label: t("settings.receipts.logo.title"),
      value: <LogoValue />,
    },
    {
      kind: "link",
      href: "/settings/receipts/premises",
      icon: <Icon icon={MapPin} color="muted-foreground" />,
      label: t("settings.establishment.title"),
      value:
        premises === null
          ? t("settings.receipts.premises.none")
          : formatPostalAddress(premises),
    },
    {
      kind: "link",
      href: "/settings/receipts/footer",
      icon: <Icon icon={TextIcon} color="muted-foreground" />,
      label: t("settings.receipts.footer.label"),
      value: footer ?? t("settings.receipts.footer.none"),
    },
    {
      id: "eetCode",
      kind: "static",
      icon: <Icon icon={ReceiptText} color="muted-foreground" />,
      label: (
        <YStack gap={4}>
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            fontWeight={fontWeight.semibold}
          >
            {eetCodeLabel}
          </Text>
          <Text
            fontSize={fontSize.xs}
            lineHeight={fontSize.xs}
            color="muted-foreground"
          >
            {t("settings.receipts.eetCode.description")}
          </Text>
        </YStack>
      ),
      accessibilityLabel: eetCodeLabel,
      action: (
        <Switch
          checked={showsEetCode.value}
          disabled={showsEetCode.saving}
          aria-label={eetCodeLabel}
          onCheckedChange={(next) => void showsEetCode.choose(next)}
        />
      ),
    },
    {
      kind: "link",
      href: "/settings/document-numbering",
      icon: <Icon icon={Hash} color="muted-foreground" />,
      label: t("settings.receipts.number.title"),
      value: <NextNumberValue />,
    },
  ]
  return (
    <Section
      title={t(
        on ? "settings.receipts.onReceipt" : "settings.receipts.onReceiptAhead"
      )}
      footnote={t("settings.receipts.onReceiptFootnote")}
    >
      <VerticalNav items={items} />
    </Section>
  )
}

const logoHeight = 22

/** The account's image, small, or "None". */
function LogoValue() {
  const { t } = useTranslation()
  const [stored] = useEvoluQuery(documentImageQuery).data
  const image = useMemo(() => documentImageOf(stored), [stored])
  const preview = useMemo(
    () =>
      image === null
        ? null
        : documentImagePreview(
            image,
            (logoHeight * image.width) / image.height,
            PixelRatio.get()
          ),
    [image]
  )
  if (preview === null)
    return <MutedValue>{t("settings.receipts.logo.none")}</MutedValue>
  return (
    <YStack ml="auto" {...edge("block")} style={{ backgroundColor: "#fff" }}>
      <Image
        source={{ uri: preview.uri }}
        style={{ width: preview.width, height: preview.height }}
        aria-label={t("settings.documents.imagePreview")}
        accessibilityIgnoresInvertColors
      />
    </YStack>
  )
}

/** The number the next document from this device takes, in the account's format. */
function NextNumberValue() {
  const codes = useEvoluQuery(numberingCodesQuery).data
  const [stored] = useEvoluQuery(taxDocumentNumberSeriesQuery).data
  const codeIndex = useNumberingCode(codes)
  const [issuedAt] = useState(() => new Date())
  return (
    <MutedValue mono>
      {sampleDocumentNumber({
        issuedAt,
        codeIndex,
        format: stored ?? defaultTaxDocumentNumberFormat,
      })}
    </MutedValue>
  )
}

function PrinterValue() {
  const { t } = useTranslation()
  const printer = useReceiptPrinter()
  return (
    <MutedValue>
      {printer?.name ?? t("settings.receiptPrinter.nav.none")}
    </MutedValue>
  )
}

function MutedValue({
  children,
  mono = false,
}: {
  readonly children: ReactNode
  readonly mono?: boolean
}) {
  return (
    <Text
      ml="auto"
      shrink={1}
      numberOfLines={1}
      fontSize={fontSize.sm}
      lineHeight={fontSize.sm}
      color="muted-foreground"
      style={mono ? { fontFamily: "monospace" } : undefined}
    >
      {children}
    </Text>
  )
}

/**
 * Switching documents off is the owner's (settings/0011) and asks first,
 * since it changes what every payment of the account hands out.
 */
function SwitchOffButton() {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const confirm = useConfirm()
  const { require } = useRequirePermission()

  const switchOff = async () => {
    const confirmed = await confirm({
      title: t("settings.receipts.switchOff.confirm.title"),
      description: t("settings.receipts.switchOff.confirm.description"),
      confirmLabel: t("settings.receipts.switchOff.confirm.confirm"),
      cancelLabel: t("settings.receipts.switchOff.confirm.cancel"),
      variant: "destructive",
    })
    if (!confirmed) return
    if (!(await require("admin", "access.action.switchDocuments"))) return
    await runToast(async (run) => {
      await run.ok(switchDocumentsOff())
    })
  }

  return (
    <XStack justify="center">
      <Button
        variant="ghost"
        labelColor="destructive"
        label={t("settings.receipts.switchOff.label")}
        onPress={() => void switchOff()}
      />
    </XStack>
  )
}
