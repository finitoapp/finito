import { yearFormatOptions } from "@payky/app-shared/document-number-format-options"
import {
  type NumberingCodeListRow,
  numberingCodesQuery,
} from "@payky/core/modules/numbering-code/numbering-code-queries"
import { sharedCodes } from "@payky/core/modules/numbering-code/numbering-code-utils"
import {
  codeLetter,
  NumberingCodeIndex,
  type NumberingPeriod,
} from "@payky/core/modules/shared/numbering"
import { PositiveInteger } from "@payky/core/modules/shared/schema"
import { updateTaxDocumentNumberSeries } from "@payky/core/modules/tax-document/tax-document-actions"
import {
  type DocumentReset,
  defaultTaxDocumentNumberFormat,
  documentPeriod,
  formatDocumentNumber,
  type TaxDocumentNumberFormat,
} from "@payky/core/modules/tax-document/tax-document-number-utils"
import {
  lastSerialsInPeriodQuery,
  taxDocumentNumberSeriesQuery,
} from "@payky/core/modules/tax-document/tax-document-queries"
import { useAtomValue } from "jotai"
import Minus from "lucide-react-native/icons/minus"
import Plus from "lucide-react-native/icons/plus"
import { type ReactNode, useState } from "react"
import { Text, View, XStack, YStack } from "tamagui"
import { accountAtom } from "../../../atoms/account.ts"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { Screen, screenPaddingX } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import { Badge } from "../../../components/ui/badge.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "../../../components/ui/field.tsx"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "../../../components/ui/toggle-group.tsx"
import { VerticalNav } from "../../../components/vertical-nav.tsx"
import { useConfirm } from "../../../hooks/use-confirm.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../../hooks/use-evolu-query.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import type { ThemeColor } from "../../../theme/themes.ts"
import { fontSize, fontWeight, radius } from "../../../theme/tokens.ts"
import { NumberingCollisionAlert } from "../../shared/numbering-collision-alert.tsx"
import { useNumberingCode } from "../../shared/use-numbering-code.ts"
import { formatChangeStartsNewSeries } from "../receipts/receipts-utils.ts"

const mono = { fontFamily: "monospace" } as const

const documentNumberingQueries = [
  numberingCodesQuery,
  taxDocumentNumberSeriesQuery,
]

/** The colors the next number's parts and their legend share. */
const partColors = {
  period: "accent-text",
  code: "info",
  serial: "color",
} as const satisfies Record<string, ThemeColor>

const resetOptions = [
  ["yearly", "settings.documentNumbering.reset.yearly"],
  ["monthly", "settings.documentNumbering.reset.monthly"],
  ["daily", "settings.documentNumbering.reset.daily"],
] as const

const capacityKeys = {
  yearly: "settings.documentNumbering.digits.capacityYearly",
  monthly: "settings.documentNumbering.digits.capacityMonthly",
  daily: "settings.documentNumbering.digits.capacityDaily",
} as const satisfies Record<DocumentReset, string>

/** What `draft` changes of `stored`, empty when it changes nothing. */
const formatChanges = (
  stored: TaxDocumentNumberFormat,
  draft: TaxDocumentNumberFormat
): Partial<TaxDocumentNumberFormat> => ({
  ...(draft.reset === stored.reset ? {} : { reset: draft.reset }),
  ...(draft.yearFormat === stored.yearFormat
    ? {}
    : { yearFormat: draft.yearFormat }),
  ...(draft.serialNumberDigits === stored.serialNumberDigits
    ? {}
    : { serialNumberDigits: draft.serialNumberDigits }),
})

/**
 * Finito's document numbering (device/0001, tax-document/0026,
 * settings/0011): the number the next document from this device takes,
 * split into its period, code and serial; the account's one format, changed
 * as a draft the number above previews and saved at once from the bar at
 * the bottom, which asks first once a document took a number in the current
 * period; the devices of the account with the last number each took; and
 * how payments number.
 */
export function DocumentNumberingPage() {
  const [issuedAt] = useState(() => new Date())
  // The draft can move the period to any of the three, so each is read
  // ahead and a toggle never waits for one.
  usePreloadEvoluQueries([
    ...documentNumberingQueries,
    ...resetOptions.map(([reset]) =>
      lastSerialsInPeriodQuery(
        documentPeriod(issuedAt, { ...defaultTaxDocumentNumberFormat, reset })
      )
    ),
  ])
  const { t } = useTranslation()
  const runToast = useRunToast()
  const confirm = useConfirm()
  const [stored] = useEvoluQuery(taxDocumentNumberSeriesQuery).data
  const format = stored ?? defaultTaxDocumentNumberFormat
  const [draft, setDraft] = useState<TaxDocumentNumberFormat | null>(null)
  const [saving, setSaving] = useState(false)
  const shown = draft ?? format
  const changes = formatChanges(format, shown)
  const dirty = Object.keys(changes).length > 0
  const period = documentPeriod(issuedAt, format)
  const shownPeriod = documentPeriod(issuedAt, shown)
  const codes = useEvoluQuery(numberingCodesQuery).data
  const lastSerials = useEvoluQuery(lastSerialsInPeriodQuery(period)).data
  const shownLastSerials = useEvoluQuery(
    lastSerialsInPeriodQuery(shownPeriod)
  ).data
  const ownCode = useNumberingCode(codes)
  const shared = sharedCodes(codes)
  // A device takes its code at its first number; until then it reads as A.
  const code = ownCode ?? NumberingCodeIndex(1)
  const lastSerialOf = (
    rows: typeof lastSerials,
    codeIndex: NumberingCodeIndex
  ) => rows.find((row) => row.codeIndex === codeIndex)?.lastSerial ?? null
  const nextSerial =
    (ownCode === null ? 0 : (lastSerialOf(shownLastSerials, ownCode) ?? 0)) + 1

  const change = (changed: Partial<TaxDocumentNumberFormat>) =>
    setDraft({ ...shown, ...changed })

  const save = async () => {
    if (formatChangeStartsNewSeries(lastSerials)) {
      const lastOwnSerial = lastSerialOf(lastSerials, code)
      const ok = await confirm({
        title: t("settings.documentNumbering.change.title"),
        description: (
          <ChangeDescription
            last={
              lastOwnSerial === null
                ? null
                : formatDocumentNumber(
                    { period, codeIndex: code, serial: lastOwnSerial },
                    format
                  )
            }
            next={formatDocumentNumber(
              { period: shownPeriod, codeIndex: code, serial: nextSerial },
              shown
            )}
          />
        ),
        confirmLabel: t("settings.documentNumbering.change.confirm"),
        cancelLabel: t("settings.documentNumbering.change.cancel"),
      })
      if (!ok) return
    }
    setSaving(true)
    const saved = await runToast(async (run) => {
      await run.ok(updateTaxDocumentNumberSeries(changes))
    })
    setSaving(false)
    if (saved) setDraft(null)
  }

  return (
    <Screen
      footer={
        dirty ? (
          <XStack px={screenPaddingX} pt={12} pb={16} gap={8}>
            <Button
              flex={1}
              size="lg"
              variant="secondary"
              label={t("settings.documentNumbering.discard")}
              disabled={saving}
              onPress={() => setDraft(null)}
            />
            <Button
              flex={2}
              size="lg"
              label={t("settings.documentNumbering.save")}
              pending={saving}
              onPress={() => void save()}
            />
          </XStack>
        ) : undefined
      }
    >
      <FadeHeader title={t("settings.documentNumbering.title")} />
      {ownCode !== null && shared.has(ownCode) ? (
        <NumberingCollisionAlert codes={codes} code={ownCode} />
      ) : null}
      <NextNumberCard
        format={shown}
        period={shownPeriod}
        ownCode={ownCode}
        nextSerial={nextSerial}
        unsaved={dirty}
      />
      <FormatSection
        format={shown}
        issuedAt={issuedAt}
        disabled={saving}
        onChange={change}
      />
      {codes.length === 0 ? null : (
        <CodesSection
          codes={codes}
          numberOf={(codeIndex) => {
            const serial = lastSerialOf(lastSerials, codeIndex)
            return serial === null
              ? null
              : formatDocumentNumber({ period, codeIndex, serial }, format)
          }}
        />
      )}
      <VerticalNav
        title={t("settings.documentNumbering.payments.title")}
        items={[
          {
            kind: "static",
            label: (
              <TwoLines
                title={t("settings.documentNumbering.payments.row")}
                detail={t("settings.documentNumbering.payments.description")}
              />
            ),
          },
        ]}
      />
    </Screen>
  )
}

/** The period of a number as the merchant reads it: the year, the month or the day. */
const periodLabel = (period: NumberingPeriod, locale: string): string => {
  const [year = "", month, day] = period.split("-")
  if (month === undefined) return year
  const date = new Date(Number(year), Number(month) - 1, Number(day ?? 1))
  return day === undefined
    ? date.toLocaleDateString(locale, { month: "long", year: "numeric" })
    : date.toLocaleDateString(locale)
}

function NextNumberCard({
  format,
  period,
  ownCode,
  nextSerial,
  unsaved,
}: {
  readonly format: TaxDocumentNumberFormat
  readonly period: NumberingPeriod
  readonly ownCode: NumberingCodeIndex | null
  readonly nextSerial: number
  /** The format is a draft not saved yet. */
  readonly unsaved: boolean
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  // A device takes its code at its first number; until then it reads as A.
  const code = ownCode ?? NumberingCodeIndex(1)
  const number = formatDocumentNumber(
    { period, codeIndex: code, serial: nextSerial },
    format
  )
  const [date = "", letter = "", serial = ""] = number.split("-")
  const part = (color: ThemeColor, label: string, value: string): ReactNode => (
    <YStack flex={1} gap={2} pt={6} borderTopWidth={3} borderColor={color}>
      <Text
        fontSize={fontSize.xs}
        lineHeight={fontSize.xs}
        color="muted-foreground"
      >
        {label}
      </Text>
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        fontWeight={fontWeight.semibold}
      >
        {value}
      </Text>
    </YStack>
  )

  return (
    <Card>
      <CardContent>
        <YStack gap={12}>
          <XStack items="center" justify="space-between" gap={8}>
            <Text
              fontSize={fontSize.xs}
              lineHeight={fontSize.xs}
              color="muted-foreground"
            >
              {t("settings.documentNumbering.next.label")}
            </Text>
            {unsaved ? (
              <Badge label={t("settings.documentNumbering.next.unsaved")} />
            ) : null}
          </XStack>
          <Text
            fontSize={number.length > 16 ? fontSize.xl : fontSize["2xl"]}
            lineHeight={number.length > 16 ? fontSize.xl : fontSize["2xl"]}
            fontWeight={fontWeight.bold}
            numberOfLines={1}
            adjustsFontSizeToFit
            style={mono}
            aria-label={number}
          >
            <Text color={partColors.period}>{date}</Text>
            <Text color="muted-foreground">-</Text>
            <Text color={partColors.code}>{letter}</Text>
            <Text color="muted-foreground">-</Text>
            <Text color={partColors.serial}>{serial}</Text>
          </Text>
          <XStack gap={8}>
            {part(
              partColors.period,
              t("settings.documentNumbering.part.period"),
              periodLabel(period, locale)
            )}
            {part(
              partColors.code,
              t("settings.documentNumbering.part.code"),
              ownCode === null
                ? t("settings.documentNumbering.part.codePending")
                : t("settings.documentNumbering.part.codeOwn", {
                    code: codeLetter(ownCode),
                  })
            )}
            {part(
              partColors.serial,
              t("settings.documentNumbering.part.serial"),
              t("settings.documentNumbering.part.serialValue", {
                serial: String(nextSerial),
              })
            )}
          </XStack>
        </YStack>
      </CardContent>
    </Card>
  )
}

/**
 * The account's one format (tax-document/0026), as the draft the page
 * saves; a change applies to the next document once saved.
 */
function FormatSection({
  format,
  issuedAt,
  disabled,
  onChange,
}: {
  readonly format: TaxDocumentNumberFormat
  readonly issuedAt: Date
  readonly disabled: boolean
  readonly onChange: (changed: Partial<TaxDocumentNumberFormat>) => void
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const year = documentPeriod(issuedAt, format).slice(0, 4)
  const digits = format.serialNumberDigits
  const capacity = Number("9".repeat(digits))

  return (
    <Section
      title={t("settings.documentNumbering.format.title")}
      footnote={t("settings.documentNumbering.format.footnote")}
    >
      <Card>
        <CardContent>
          <FieldGroup>
            <Field>
              <FieldLabel>
                {t("settings.documentNumbering.reset.label")}
              </FieldLabel>
              <ToggleGroup<DocumentReset>
                value={format.reset}
                onValueChange={(reset) => onChange({ reset })}
                aria-label={t("settings.documentNumbering.reset.label")}
                variant="outline"
                spacing={0}
                disabled={disabled}
              >
                {resetOptions.map(([value, label]) => (
                  <ToggleGroupItem
                    key={value}
                    value={value}
                    flex={1}
                    aria-label={t(label)}
                  >
                    {t(label)}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </Field>
            <Field>
              <FieldLabel>
                {t("settings.documentNumbering.year.label")}
              </FieldLabel>
              <ToggleGroup<TaxDocumentNumberFormat["yearFormat"]>
                value={format.yearFormat}
                onValueChange={(yearFormat) => onChange({ yearFormat })}
                aria-label={t("settings.documentNumbering.year.label")}
                variant="outline"
                spacing={0}
                disabled={disabled}
              >
                {yearFormatOptions.map((option) => (
                  <ToggleGroupItem
                    key={option.value}
                    value={option.value}
                    flex={1}
                    aria-label={t(option.label)}
                  >
                    {option.value === "short" ? year.slice(2) : year}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </Field>
            <XStack items="center" gap={8}>
              <YStack flex={1} gap={4}>
                <FieldTitle>
                  {t("settings.documentNumbering.digits.label")}
                </FieldTitle>
                <FieldDescription>
                  {t(capacityKeys[format.reset], {
                    count: capacity.toLocaleString(locale),
                  })}
                </FieldDescription>
              </YStack>
              <Button
                variant="secondary"
                size="icon"
                iconStart={Minus}
                aria-label={t("settings.documentNumbering.digits.less")}
                disabled={disabled || digits <= 1}
                onPress={() =>
                  onChange({ serialNumberDigits: PositiveInteger(digits - 1) })
                }
              />
              <Text
                minW={28}
                text="center"
                fontSize={fontSize.base}
                lineHeight={fontSize.base}
                fontWeight={fontWeight.bold}
                style={mono}
              >
                {digits}
              </Text>
              <Button
                variant="secondary"
                size="icon"
                iconStart={Plus}
                aria-label={t("settings.documentNumbering.digits.more")}
                disabled={disabled || digits >= 12}
                onPress={() =>
                  onChange({ serialNumberDigits: PositiveInteger(digits + 1) })
                }
              />
            </XStack>
          </FieldGroup>
        </CardContent>
      </Card>
    </Section>
  )
}

function ChangeDescription({
  last,
  next,
}: {
  readonly last: string | null
  readonly next: string
}) {
  const { t } = useTranslation()
  const line = (label: string, number: string, strong: boolean) => (
    <XStack justify="space-between" items="center" gap={12}>
      <Text
        fontSize={fontSize.xs}
        lineHeight={fontSize.xs}
        color="muted-foreground"
      >
        {label}
      </Text>
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        fontWeight={strong ? fontWeight.bold : fontWeight.normal}
        color={strong ? "color" : "muted-foreground"}
        style={mono}
      >
        {number}
      </Text>
    </XStack>
  )
  return (
    <YStack gap={12}>
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        color="muted-foreground"
      >
        {t("settings.documentNumbering.change.description")}
      </Text>
      <YStack gap={8} p={12} rounded={radius.md} bg="neutral-soft">
        {last === null
          ? null
          : line(t("settings.documentNumbering.change.last"), last, false)}
        {line(t("settings.documentNumbering.change.next"), next, true)}
      </YStack>
    </YStack>
  )
}

function CodesSection({
  codes,
  numberOf,
}: {
  readonly codes: ReadonlyArray<NumberingCodeListRow>
  readonly numberOf: (code: NumberingCodeIndex) => string | null
}) {
  const { t } = useTranslation()
  const deviceId = useAtomValue(accountAtom).device.id
  const shared = sharedCodes(codes)
  const deviceName = (row: NumberingCodeListRow) =>
    row.deviceName ?? t("settings.documentNumbering.codes.unnamed")

  return (
    <Section
      title={t("settings.documentNumbering.codes.title")}
      footnote={t("settings.documentNumbering.codes.footnote")}
    >
      <VerticalNav
        items={codes.map((row) => {
          const number = numberOf(row.codeIndex)
          return {
            kind: "static",
            id: row.id,
            icon: (
              <CodeChip
                code={codeLetter(row.codeIndex)}
                collision={shared.has(row.codeIndex)}
              />
            ),
            label: (
              <TwoLines
                title={
                  row.deviceId === deviceId
                    ? t("settings.documentNumbering.codes.thisDevice", {
                        device: deviceName(row),
                      })
                    : deviceName(row)
                }
                detail={
                  number === null
                    ? t("settings.documentNumbering.codes.noneYet")
                    : t("settings.documentNumbering.codes.last", { number })
                }
              />
            ),
          }
        })}
      />
    </Section>
  )
}

function CodeChip({
  code,
  collision,
}: {
  readonly code: string
  readonly collision: boolean
}) {
  return (
    <View
      minW={28}
      h={28}
      px={6}
      rounded={radius.sm}
      items="center"
      justify="center"
      bg={collision ? "destructive-tint" : "neutral-soft"}
    >
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        fontWeight={fontWeight.bold}
        color={collision ? "destructive" : partColors.code}
        style={mono}
      >
        {code}
      </Text>
    </View>
  )
}

function TwoLines({
  title,
  detail,
}: {
  readonly title: string
  readonly detail: string
}) {
  return (
    <YStack gap={3} shrink={1}>
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        fontWeight={fontWeight.semibold}
      >
        {title}
      </Text>
      <Text
        fontSize={fontSize.xs}
        lineHeight={fontSize.xs}
        color="muted-foreground"
      >
        {detail}
      </Text>
    </YStack>
  )
}
