import {
  answerTaxRatePromptAtom,
  dismissTaxRatePromptsAtom,
  type TaxRatePrompt,
  taxRatePromptQueueAtom,
} from "@payky/app-shared/tax-rate-prompt"
import { offeredGeneralItems } from "@payky/core/modules/tax-document/tax-document-line-utils"
import { activeTaxRatesQuery } from "@payky/core/modules/tax-rate/tax-rate-queries"
import { formatTaxRateLabel } from "@payky/core/modules/tax-rate/tax-rate-utils"
import { usePathname } from "expo-router"
import { useAtomValue, useSetAtom } from "jotai"
import { Suspense, useEffect } from "react"
import { YStack } from "tamagui"
import { evoluCounterAtom } from "../../atoms/evolu-counter.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../ui/alert-dialog.tsx"

export function TaxRatePromptHost() {
  const asked = useAtomValue(taxRatePromptQueueAtom)[0]
  const answer = useSetAtom(answerTaxRatePromptAtom)
  const dismissAll = useSetAtom(dismissTaxRatePromptsAtom)
  const accountVersion = useAtomValue(evoluCounterAtom)
  const pathname = usePathname()

  // biome-ignore lint/correctness/useExhaustiveDependencies: accountVersion and pathname are the triggers
  useEffect(() => dismissAll, [accountVersion, pathname, dismissAll])

  const answerAsked: TaxRatePrompt["resolve"] = (taxRateId, generalItem) => {
    if (asked !== undefined) answer({ prompt: asked, taxRateId, generalItem })
  }

  return (
    <AlertDialog
      open={asked !== undefined}
      onOpenChange={(open) => {
        if (!open) answerAsked(null)
      }}
    >
      {asked === undefined ? null : (
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{asked.title}</AlertDialogTitle>
            <AlertDialogDescription>{asked.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <Suspense fallback={null}>
            <TaxRateChoices
              asksGeneralItem={asked.asksGeneralItem}
              onChoose={answerAsked}
            />
          </Suspense>
        </AlertDialogContent>
      )}
    </AlertDialog>
  )
}

function TaxRateChoices({
  asksGeneralItem,
  onChoose,
}: Pick<TaxRatePrompt, "asksGeneralItem"> & {
  readonly onChoose: TaxRatePrompt["resolve"]
}) {
  const { t } = useTranslation()
  const { data: taxRates } = useEvoluQuery(activeTaxRatesQuery)
  const choices = asksGeneralItem
    ? offeredGeneralItems(taxRates).map((item, index) => ({
        key: index,
        label: formatTaxRateLabel({
          name:
            item.key === undefined
              ? item.name
              : t(`taxRatePrompt.generalItem.${item.key}`),
          rate: item.rate,
        }),
        choose: () => onChoose(null, item),
      }))
    : taxRates.map((taxRate) => ({
        key: taxRate.id,
        label: formatTaxRateLabel(taxRate),
        choose: () => onChoose(taxRate.id),
      }))

  return (
    <YStack gap={8}>
      {choices.length === 0 ? (
        <AlertDialogDescription>
          {t("taxRatePrompt.noRates")}
        </AlertDialogDescription>
      ) : null}
      {choices.map((choice) => (
        <AlertDialogAction
          key={choice.key}
          size="lg"
          label={choice.label}
          onPress={choice.choose}
        />
      ))}
      <AlertDialogCancel
        size="lg"
        label={t("taxRatePrompt.cancel")}
        onPress={() => onChoose(null)}
      />
    </YStack>
  )
}
