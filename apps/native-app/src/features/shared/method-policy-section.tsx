import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { saveMethodPolicy } from "@payky/core/modules/method-policy/method-policy-actions"
import { methodPolicyChangesQuery } from "@payky/core/modules/method-policy/method-policy-queries"
import type {
  MethodGroup,
  MethodPolicy,
  MethodPolicySubject,
} from "@payky/core/modules/method-policy/method-policy-types"
import {
  type CurrentMethodPolicies,
  currentMethodPolicies,
  unsetMethodPolicy,
} from "@payky/core/modules/method-policy/method-policy-utils"
import type { LucideIcon } from "lucide-react-native"
import Banknote from "lucide-react-native/icons/banknote"
import Bitcoin from "lucide-react-native/icons/bitcoin"
import CreditCard from "lucide-react-native/icons/credit-card"
import Landmark from "lucide-react-native/icons/landmark"
import { type ReactNode, useState } from "react"
import { Text, XStack, YStack } from "tamagui"
import { QerkoIcon } from "../../components/qerko-icon.tsx"
import { Section } from "../../components/section.tsx"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldTitle,
} from "../../components/ui/field.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import {
  RadioGroup,
  RadioGroupItem,
  RadioGroupItemCardPanel,
} from "../../components/ui/radio-group.tsx"
import { Separator } from "../../components/ui/separator.tsx"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useInlineChoice } from "../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { control, fontSize, fontWeight } from "../../theme/tokens.ts"
import {
  methodPolicyView,
  type PolicyChoice,
  policyChoice,
} from "./method-policy-view.ts"

const groupIcons = {
  cash: Banknote,
  card: CreditCard,
  transfer: Landmark,
  bitcoin: Bitcoin,
  qerkoPayment: QerkoIcon,
} satisfies Record<MethodGroup, LucideIcon>

/** The payment-method list's own names for the groups. */
const groupLabelKeys = {
  cash: "settings.paymentAccounts.method.cashRegister",
  card: "settings.paymentAccounts.method.cardSwitchio",
  transfer: "settings.paymentAccounts.method.iban",
  bitcoin: "settings.paymentAccounts.method.bitcoin",
  qerkoPayment: "settings.paymentAccounts.method.qerkoPayment",
} satisfies Record<MethodGroup, TranslationKey>

const policyKeys = {
  always: "settings.methodPolicy.always",
  ask: "settings.methodPolicy.ask",
  never: "settings.methodPolicy.never",
} satisfies Record<MethodPolicy, TranslationKey>

/** What each choice card says it does, for documents and for EET. */
const descriptionKeys = {
  document: {
    always: "settings.documentPolicy.alwaysDescription",
    ask: "settings.documentPolicy.askDescription",
    never: "settings.documentPolicy.neverDescription",
  },
  eet: {
    always: "settings.eetPolicy.alwaysDescription",
    ask: "settings.eetPolicy.askDescription",
    never: "settings.eetPolicy.neverDescription",
  },
} satisfies Record<MethodPolicySubject, Record<MethodPolicy, TranslationKey>>

const policies = ["always", "never", "ask"] as const

/** The width of a matrix column, its radio centered in it. */
const columnWidth = 56

/** Each group's current document or EET policy (tax-document/0027). */
export function useCurrentMethodPolicies(
  subject: MethodPolicySubject
): CurrentMethodPolicies {
  return currentMethodPolicies(
    useEvoluQuery(methodPolicyChangesQuery(subject)).data,
    unsetMethodPolicy[subject]
  )
}

/**
 * A policy chosen for every payment method at once, or per method
 * (settings/0013): four choice cards, Always / Never / Ask for all methods
 * and "By payment method". The fourth is selected while the groups differ
 * or once picked, and opens a matrix inside its card (`RadioGroupItemCardPanel`), a row per group and a column
 * per policy. A policy for all is saved at once and closes the matrix;
 * picking the fourth saves nothing until a row changes. With no policy yet
 * no card is selected. A group in `blocked` has its row disabled, with the
 * node under it saying why.
 */
export function MethodPolicySection({
  title,
  footnote,
  subject,
  blocked = {},
}: {
  readonly title: string
  readonly footnote: ReadonlyArray<string>
  readonly subject: MethodPolicySubject
  readonly blocked?: Partial<Record<MethodGroup, ReactNode>>
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const view = methodPolicyView(useCurrentMethodPolicies(subject))
  const [perMethodPicked, setPerMethodPicked] = useState(false)
  const all = useInlineChoice<MethodPolicy | null>(view.all, (next) =>
    runToast(async (run) => {
      if (next === null) return undefined
      await run.ok(saveMethodPolicy({ subject, group: "all", policy: next }))
    })
  )
  const selected = all.saving ? all.value : policyChoice(view, perMethodPicked)

  const pick = (next: PolicyChoice) => {
    if (next === "perMethod") {
      setPerMethodPicked(true)
      return
    }
    setPerMethodPicked(false)
    void all.choose(next)
  }

  return (
    <Section title={title} footnote={footnote}>
      {selected === null ? <UnsetNote /> : null}
      <RadioGroup<PolicyChoice>
        value={selected}
        disabled={all.saving}
        aria-label={title}
        onValueChange={pick}
      >
        {policies.map((policy) => (
          <ChoiceCard
            key={policy}
            value={policy}
            title={t(policyKeys[policy])}
            description={t(descriptionKeys[subject][policy])}
          />
        ))}
        <RadioGroupItemCardPanel
          value="perMethod"
          item={
            <ChoiceCard
              value="perMethod"
              title={t("settings.methodPolicy.perMethod")}
              description={t("settings.methodPolicy.perMethodDescription")}
            />
          }
        >
          {selected === "perMethod" ? (
            <YStack gap={4}>
              <Separator />
              <XStack items="center" pt={8}>
                <YStack flex={1} />
                {policies.map((policy) => (
                  <Text
                    key={policy}
                    w={columnWidth}
                    text="center"
                    fontSize={fontSize.xs}
                    lineHeight={fontSize.xs}
                    fontWeight={fontWeight.semibold}
                    color="muted-foreground"
                  >
                    {t(policyKeys[policy])}
                  </Text>
                ))}
              </XStack>
              {view.groups.map(({ group, policy }) => (
                <YStack key={group} gap={4}>
                  <GroupRow
                    group={group}
                    policy={policy}
                    subject={subject}
                    disabled={blocked[group] !== undefined}
                  />
                  {blocked[group]}
                </YStack>
              ))}
            </YStack>
          ) : undefined}
        </RadioGroupItemCardPanel>
      </RadioGroup>
    </Section>
  )
}

function ChoiceCard({
  value,
  title,
  description,
}: {
  readonly value: PolicyChoice
  readonly title: string
  readonly description: string
}) {
  return (
    <FieldLabel>
      <Field orientation="horizontal" gap={12}>
        <FieldContent>
          <FieldTitle>{title}</FieldTitle>
          <FieldDescription>{description}</FieldDescription>
        </FieldContent>
        <RadioGroupItem value={value} />
      </Field>
    </FieldLabel>
  )
}

/** One group's row of the matrix: its name and a radio per policy. */
function GroupRow({
  group,
  policy,
  subject,
  disabled,
}: {
  readonly group: MethodGroup
  readonly policy: MethodPolicy | null
  readonly subject: MethodPolicySubject
  readonly disabled: boolean
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const label = t(groupLabelKeys[group])
  const choice = useInlineChoice<MethodPolicy | null>(policy, (next) =>
    runToast(async (run) => {
      if (next === null) return undefined
      await run.ok(saveMethodPolicy({ subject, group, policy: next }))
    })
  )

  return (
    <XStack items="center" minH={control.lg} gap={8}>
      <Icon icon={groupIcons[group]} size={16} color="muted-foreground" />
      <YStack flex={1} gap={2}>
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          fontWeight={fontWeight.semibold}
        >
          {label}
        </Text>
        {choice.value === null && !disabled ? <UnsetNote /> : null}
      </YStack>
      <RadioGroup<MethodPolicy>
        value={choice.value}
        orientation="horizontal"
        disabled={disabled || choice.saving}
        aria-label={label}
        onValueChange={(next) => {
          void choice.choose(next)
        }}
      >
        {policies.map((each) => (
          <XStack key={each} w={columnWidth} justify="center">
            <RadioGroupItem
              value={each}
              aria-label={`${label}: ${t(policyKeys[each])}`}
            />
          </XStack>
        ))}
      </RadioGroup>
    </XStack>
  )
}

function UnsetNote() {
  const { t } = useTranslation()
  return (
    <Text
      fontSize={fontSize.xs}
      lineHeight={fontSize.xs}
      fontWeight={fontWeight.semibold}
      color="warning"
    >
      {t("settings.methodPolicy.unset")}
    </Text>
  )
}
