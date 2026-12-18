import {
  answerTaxRatePromptAtom,
  dismissTaxRatePromptsAtom,
  type TaxRatePrompt,
  taxRatePromptQueueAtom,
} from "@payky/app-shared/tax-rate-prompt"
import { activeTaxRatesQuery } from "@payky/core/modules/tax-rate/tax-rate-queries"
import { formatTaxRateLabel } from "@payky/core/modules/tax-rate/tax-rate-utils"
import { usePathname } from "expo-router"
import { useAtomValue, useSetAtom } from "jotai"
import { Suspense, useEffect } from "react"
import { YStack } from "tamagui"
import { evoluCounterAtom } from "../../atoms/evolu-counter.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useKeypadTileLabel } from "../../hooks/use-keypad-tiles.ts"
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
              keypadTiles={asked.keypadTiles}
              onChoose={answerAsked}
            />
          </Suspense>
        </AlertDialogContent>
      )}
    </AlertDialog>
  )
}

/**
 * The rates to choose from, or the keypad's tiles the caller passed
 * (payment/0041): a tile by its name, with its rate where it has one.
 */
function TaxRateChoices({
  keypadTiles,
  onChoose,
}: Pick<TaxRatePrompt, "keypadTiles"> & {
  readonly onChoose: TaxRatePrompt["resolve"]
}) {
  const { t } = useTranslation()
  const { data: taxRates } = useEvoluQuery(activeTaxRatesQuery)
  const tileLabel = useKeypadTileLabel()
  const choices =
    keypadTiles !== undefined
      ? keypadTiles.map((tile, index) => {
          const { name, percentage } = tileLabel(tile)
          return {
            key: index,
            label:
              percentage === null
                ? name
                : formatTaxRateLabel({ name, rate: percentage }),
            choose: () => onChoose(null, tile),
          }
        })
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
