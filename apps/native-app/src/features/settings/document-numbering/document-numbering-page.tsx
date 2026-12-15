import {
  documentNumberDigitsCodec,
  resetOptions,
  type ToggleOption,
  yearFormatOptions,
} from "@payky/app-shared/document-number-format-options"
import {
  type NumberingCodeListRow,
  numberingCodesQuery,
} from "@payky/core/modules/numbering-code/numbering-code-queries"
import { sharedCodes } from "@payky/core/modules/numbering-code/numbering-code-utils"
import { codeLetter } from "@payky/core/modules/shared/numbering"
import { updateTaxDocumentNumberSeries } from "@payky/core/modules/tax-document/tax-document-actions"
import {
  type DocumentReset,
  defaultTaxDocumentNumberFormat,
  type TaxDocumentNumberFormat,
} from "@payky/core/modules/tax-document/tax-document-number-utils"
import { taxDocumentNumberSeriesQuery } from "@payky/core/modules/tax-document/tax-document-queries"
import { sampleDocumentNumber } from "@payky/core/modules/tax-document/tax-document-sample"
import { useAtomValue } from "jotai"
import { useState } from "react"
import { accountAtom } from "../../../atoms/account.ts"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { InlineEditField } from "../../../components/inline-edit-field.tsx"
import { OptionToggleGroup } from "../../../components/option-toggle-group.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "../../../components/ui/field.tsx"
import { VerticalNav } from "../../../components/vertical-nav.tsx"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../../hooks/use-evolu-query.ts"
import { useInlineChoice } from "../../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { NumberingCollisionAlert } from "../../shared/numbering-collision-alert.tsx"
import { useNumberingCode } from "../../shared/use-numbering-code.ts"

const documentNumberingQueries = [
  numberingCodesQuery,
  taxDocumentNumberSeriesQuery,
]

export function DocumentNumberingPage() {
  usePreloadEvoluQueries(documentNumberingQueries)
  const { t } = useTranslation()
  const codes = useEvoluQuery(numberingCodesQuery).data
  const ownCode = useNumberingCode(codes)
  const shared = sharedCodes(codes)

  return (
    <Screen>
      <FadeHeader title={t("settings.documentNumbering.title")} />
      {ownCode !== null && shared.has(ownCode) ? (
        <NumberingCollisionAlert codes={codes} code={ownCode} />
      ) : null}
      <Section
        title={t("settings.documentNumbering.thisDevice.title")}
        footnote={t("settings.documentNumbering.thisDevice.footnote")}
      >
        <VerticalNav
          items={[
            {
              kind: "static",
              label: t("settings.documentNumbering.thisDevice.code"),
              value:
                ownCode === null
                  ? t("settings.documentNumbering.thisDevice.none")
                  : codeLetter(ownCode),
            },
          ]}
        />
      </Section>
      {codes.length === 0 ? null : <CodesSection codes={codes} />}
      <FormatSection ownCode={ownCode} />
    </Screen>
  )
}

function CodesSection({
  codes,
}: {
  readonly codes: ReadonlyArray<NumberingCodeListRow>
}) {
  const { t } = useTranslation()
  const deviceId = useAtomValue(accountAtom).device.id
  const deviceName = (row: NumberingCodeListRow) =>
    row.deviceName ?? t("settings.documentNumbering.codes.unnamed")

  return (
    <Section title={t("settings.documentNumbering.codes.title")}>
      <VerticalNav
        items={codes.map((row) => {
          const own = row.deviceId === deviceId
          return {
            kind: "static",
            id: row.id,
            label: own
              ? t("settings.documentNumbering.codes.thisDevice", {
                  device: deviceName(row),
                })
              : deviceName(row),
            value: codeLetter(row.codeIndex),
          }
        })}
      />
    </Section>
  )
}

function FormatSection({
  ownCode,
}: {
  readonly ownCode: ReturnType<typeof useNumberingCode>
}) {
  const runToast = useRunToast()
  const { t } = useTranslation()
  const [stored] = useEvoluQuery(taxDocumentNumberSeriesQuery).data
  const format = stored ?? defaultTaxDocumentNumberFormat
  const [issuedAt] = useState(() => new Date())

  const save = (changed: Partial<TaxDocumentNumberFormat>) =>
    runToast(async (run) => {
      await run.ok(updateTaxDocumentNumberSeries(changed))
    })

  const year = useInlineChoice(format.yearFormat, (yearFormat) =>
    save({ yearFormat })
  )
  const reset = useInlineChoice<DocumentReset>(format.reset, (value) =>
    save({ reset: value })
  )
  const sample = sampleDocumentNumber({
    issuedAt,
    codeIndex: ownCode,
    format: {
      ...format,
      yearFormat: year.value,
      reset: reset.value,
    },
  })

  // No icon: one and the same on every option would tell them nothing apart.
  const options = <Value extends string>(
    list: ReadonlyArray<ToggleOption<Value>>
  ) =>
    list.map((option) => ({
      value: option.value,
      title: t(option.label),
      description: t(option.description),
    }))

  return (
    <Section
      title={t("settings.documentNumbering.format.title")}
      footnote={t("settings.documentNumbering.format.footnote")}
    >
      <Card>
        <CardContent>
          <FieldGroup>
            <FieldDescription>
              {t("settings.documentNumbering.format.sample", {
                number: sample,
              })}
            </FieldDescription>
            <InlineEditField
              label={t("settings.documentNumbering.digits.label")}
              description={t("settings.documentNumbering.digits.description")}
              keyboardType="number-pad"
              defaultValue={format.serialNumberDigits}
              codec={documentNumberDigitsCodec}
              errorKey="settings.documentNumbering.digits.invalid"
              onSave={(serialNumberDigits) => save({ serialNumberDigits })}
            />
            <Field>
              <FieldLabel>
                {t("settings.documentNumbering.year.label")}
              </FieldLabel>
              <OptionToggleGroup
                value={year.value}
                options={options(yearFormatOptions)}
                onChange={(value) => void year.choose(value)}
              />
            </Field>
            <Field>
              <FieldLabel>
                {t("settings.documentNumbering.reset.label")}
              </FieldLabel>
              <OptionToggleGroup
                value={reset.value}
                options={options(resetOptions)}
                onChange={(value) => void reset.choose(value)}
              />
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>
    </Section>
  )
}
