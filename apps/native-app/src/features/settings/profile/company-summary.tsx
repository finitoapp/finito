import type { LegalEntityRow } from "@payky/core/modules/legal-entity/legal-entity"
import { isVatPayer } from "@payky/core/modules/legal-entity/legal-entity-utils"
import { Text, YStack } from "tamagui"
import { DetailRow } from "../../../components/detail-row.tsx"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize, fontWeight } from "../../../theme/tokens.ts"

/**
 * The company as a document names it, read only (business-identity/0006):
 * the registered name with its addition, the IČO, the DIČ, the VAT status,
 * the registered office and the register entry, each value the identity
 * does not hold shown as missing. Finito only; the caller draws the card
 * around it and the actions under it.
 */
export function CompanySummary({
  legalEntity,
}: {
  readonly legalEntity: LegalEntityRow
}) {
  const { t } = useTranslation()
  const missing = (
    <Text
      fontSize={fontSize.sm}
      lineHeight={fontSize.sm}
      color="muted-foreground"
    >
      {t("settings.business.valueMissing")}
    </Text>
  )
  const town = [legalEntity.postalCode, legalEntity.city]
    .filter((part) => part !== null)
    .join(" ")
  const office = [legalEntity.addressLine, town]
    .filter((part) => part !== null && part !== "")
    .join(", ")

  return (
    <YStack gap={12}>
      <YStack gap={4}>
        {legalEntity.legalName === null ? (
          missing
        ) : (
          <Text
            fontSize={fontSize.base}
            lineHeight={fontSize.base}
            fontWeight={fontWeight.semibold}
          >
            {legalEntity.legalName}
          </Text>
        )}
        {legalEntity.legalNameAddition === null ? null : (
          <Text
            fontSize={fontSize.xs}
            lineHeight={fontSize.xs}
            color="muted-foreground"
          >
            {legalEntity.legalNameAddition}
          </Text>
        )}
      </YStack>
      <DetailRow stacked label={t("settings.documents.registrationNumber")}>
        {legalEntity.registrationNumber ?? missing}
      </DetailRow>
      <DetailRow stacked label={t("settings.documents.vatNumber")}>
        {legalEntity.vatNumber ?? missing}
      </DetailRow>
      <DetailRow
        stacked
        label={t("settings.profile.vatPayer")}
        value={t(
          isVatPayer(legalEntity)
            ? "settings.business.yes"
            : "settings.business.no"
        )}
      />
      <DetailRow stacked label={t("settings.business.registeredOffice")}>
        {office === "" ? missing : office}
      </DetailRow>
      <DetailRow stacked label={t("settings.documents.registerEntry")}>
        {legalEntity.registerEntry ?? missing}
      </DetailRow>
    </YStack>
  )
}
