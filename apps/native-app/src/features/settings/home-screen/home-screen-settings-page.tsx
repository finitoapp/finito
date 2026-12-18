import { setEnabledHomeModes } from "@payky/core/modules/app-settings/app-settings-actions"
import type { TerminalHomeMode } from "@payky/core/modules/app-settings/app-settings-types"
import { terminalHomeModes } from "@payky/core/modules/app-settings/app-settings-utils"
import { Suspense } from "react"
import { Text, XStack } from "tamagui"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { LucideGlyph } from "../../../components/lucide-glyph"
import { Screen } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import { VerticalNav } from "../../../components/vertical-nav.tsx"
import { homeModeLabelKeys } from "../../../core/home-mode-labels.ts"
import { useInlineChoice } from "../../../hooks/use-inline-choice.ts"
import { useKeypadTiles } from "../../../hooks/use-keypad-tiles.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTerminalHomeMode } from "../../../hooks/use-terminal-home-mode.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { useAppColors } from "../../../theme/app-colors.ts"
import { fontSize } from "../../../theme/tokens.ts"
import { HomeModeCard } from "../../shared/home-mode-card.tsx"

const modeDescriptionKeys = {
  numpad: "settings.homeScreen.numpad.description",
  pos: "settings.homeScreen.pos.description",
} as const

/**
 * The modes home offers (navigation/0004), as web's `HomeScreenSettingsPage`:
 * in a card whose footnote says what turning both on does, each mode as the pictured
 * choice onboarding offers, named as home's switch names it, and turned on
 * or off the moment it is touched. Turning off the last one is let through
 * to the save, so its refusal can say why (settings/0004). Under the modes,
 * the keypad's tiles (payment/0041): greyed out while home offers no keypad.
 */
export function HomeScreenSettingsPage() {
  const { t } = useTranslation()
  const { enabledModes } = useTerminalHomeMode()

  return (
    <Screen>
      <FadeHeader title={t("settings.homeScreen.title")} />
      <Section
        title={t("settings.homeScreen.modes.title")}
        footnote={t("settings.homeScreen.modes.description")}
      >
        <Card>
          <CardContent>
            <XStack role="group" gap={12} items="stretch">
              {terminalHomeModes.map((mode) => (
                <HomeModeChoice
                  key={mode}
                  mode={mode}
                  enabledModes={enabledModes}
                />
              ))}
            </XStack>
          </CardContent>
        </Card>
      </Section>
      <KeypadTilesNav numpadOn={enabledModes.includes("numpad")} />
    </Screen>
  )
}

/** The way to the keypad's tiles, off while the Amount mode is (payment/0041). */
function KeypadTilesNav({ numpadOn }: { readonly numpadOn: boolean }) {
  const { t } = useTranslation()
  const colors = useAppColors()
  const label = t("settings.keypadTiles.title")

  return (
    <Section
      title={t(homeModeLabelKeys.numpad)}
      footnote={
        numpadOn
          ? undefined
          : t("settings.homeScreen.keypadTiles.numpadOff", {
              mode: t(homeModeLabelKeys.numpad),
            })
      }
    >
      <VerticalNav
        items={[
          {
            kind: "link",
            href: "/settings/general-items",
            disabled: !numpadOn,
            accessibilityLabel: label,
            label,
            icon: (
              <LucideGlyph
                name="layout-grid"
                size={20}
                color={colors["muted-foreground"]}
                allowFontScaling={false}
              />
            ),
            value: (
              <Suspense fallback={null}>
                <KeypadTilesValue />
              </Suspense>
            ),
          },
        ]}
      />
    </Section>
  )
}

/** "Default" for the built-in tiles, else how many tiles (payment/0041). */
function KeypadTilesValue() {
  const { t } = useTranslation()
  const { source, tiles } = useKeypadTiles()
  return (
    <Text
      color="muted-foreground"
      fontSize={fontSize.sm}
      lineHeight={fontSize.sm}
      numberOfLines={1}
      ml="auto"
      shrink={1}
    >
      {source === "builtIn"
        ? t("settings.keypadTiles.value.builtIn")
        : String(tiles.length)}
    </Text>
  )
}

function HomeModeChoice({
  mode,
  enabledModes,
}: {
  readonly mode: TerminalHomeMode
  readonly enabledModes: ReadonlyArray<TerminalHomeMode>
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const choice = useInlineChoice(enabledModes.includes(mode), (checked) =>
    runToast(async (run) => {
      const result = await run(
        setEnabledHomeModes(
          checked
            ? [...enabledModes, mode]
            : enabledModes.filter((enabled) => enabled !== mode)
        )
      )
      return result.ok ? undefined : "settings.homeScreen.atLeastOneMode"
    })
  )

  return (
    <HomeModeCard
      mode={mode}
      title={t(homeModeLabelKeys[mode])}
      description={t(modeDescriptionKeys[mode])}
      role="checkbox"
      checked={choice.value}
      disabled={choice.saving}
      onPress={() => {
        void choice.choose(!choice.value)
      }}
    />
  )
}
