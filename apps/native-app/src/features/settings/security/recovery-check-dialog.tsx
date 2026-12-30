import { createBackupQuestions } from "@payky/app-shared/recovery-backup"
import { useRef, useState } from "react"
import { Text, XStack, YStack } from "tamagui"
import { Button } from "../../../components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../../components/ui/dialog.tsx"
import { FieldError } from "../../../components/ui/field.tsx"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize } from "../../../theme/tokens.ts"

interface RecoveryCheckDialogProps {
  readonly words: ReadonlyArray<string>
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly onPassed: () => void
}

/**
 * The check of a written copy (account/0015), web's `RecoveryVerifyStep`
 * tapped rather than typed: three slots of the phrase, each with four of its
 * words to pick from. The questions mount only while open, so every opening
 * asks for other slots.
 */
export function RecoveryCheckDialog({
  open,
  onOpenChange,
  ...props
}: RecoveryCheckDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? (
        <RecoveryCheck {...props} onClose={() => onOpenChange(false)} />
      ) : null}
    </Dialog>
  )
}

function RecoveryCheck({
  words,
  onPassed,
  onClose,
}: Pick<RecoveryCheckDialogProps, "words" | "onPassed"> & {
  readonly onClose: () => void
}) {
  const { t } = useTranslation()
  const [questions, setQuestions] = useState(() => createBackupQuestions(words))
  const [step, setStep] = useState(0)
  const [wrong, setWrong] = useState(false)
  const steppedAt = useRef(0)
  const question = questions[step]
  if (question === undefined) return null

  const pick = (option: string) => {
    // The second tap of a double tap would answer the next question, wrongly.
    if (Date.now() - steppedAt.current < 300) return
    if (option !== question.answer) {
      // From the start with other slots: staying on the question would let
      // anyone tap through its four words without a copy.
      setQuestions(createBackupQuestions(words))
      setStep(0)
      setWrong(true)
      return
    }
    setWrong(false)
    steppedAt.current = Date.now()
    if (step + 1 < questions.length) setStep(step + 1)
    else onPassed()
  }

  return (
    <DialogContent>
      <DialogHeader>
        <XStack items="baseline" justify="space-between" gap={12}>
          <DialogTitle flex={1}>
            {t("settings.backup.check.title", { number: question.slot + 1 })}
          </DialogTitle>
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color="muted-foreground"
          >
            {t("settings.backup.check.step", {
              step: step + 1,
              total: questions.length,
            })}
          </Text>
        </XStack>
        <DialogDescription>
          {t("settings.backup.check.description")}
        </DialogDescription>
      </DialogHeader>
      <YStack gap={8}>
        <XStack flexWrap="wrap" gap={8}>
          {question.options.map((option) => (
            <Button
              key={option}
              // Two in a row.
              grow={1}
              flexBasis="40%"
              size="lg"
              variant="secondary"
              label={option}
              onPress={() => pick(option)}
            />
          ))}
        </XStack>
        <FieldError>
          {wrong ? t("settings.backup.check.wrong") : undefined}
        </FieldError>
      </YStack>
      <Button
        variant="ghost"
        label={t("settings.backup.check.back")}
        onPress={onClose}
      />
    </DialogContent>
  )
}
