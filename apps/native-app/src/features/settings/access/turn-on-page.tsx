import { wizardDeviceRoles } from "@payky/app-shared/access-form"
import { accessSessionAtom } from "@payky/app-shared/access-state"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { enableAccessControl } from "@payky/core/modules/access/access-actions"
import { accessControlQuery } from "@payky/core/modules/access/access-queries"
import type { DeviceRole } from "@payky/core/modules/access/access-types"
import { decodePinHash } from "@payky/core/modules/access/access-utils"
import { devicesQuery } from "@payky/core/modules/device/device-queries"
import type { DeviceId } from "@payky/core/modules/device/device-types"
import { useAtom } from "jotai"
import Info from "lucide-react-native/icons/info"
import KeyRound from "lucide-react-native/icons/key-round"
import Lock from "lucide-react-native/icons/lock"
import X from "lucide-react-native/icons/x"
import { useEffect, useRef, useState } from "react"
import { Text, XStack } from "tamagui"
import { FadeHeader, goBack } from "../../../components/fade-header.tsx"
import { Screen } from "../../../components/screen.tsx"
import {
  SettingsTile,
  SettingsTileList,
} from "../../../components/settings-tile.tsx"
import { Alert, AlertDescription } from "../../../components/ui/alert.tsx"
import { Badge } from "../../../components/ui/badge.tsx"
import { Button } from "../../../components/ui/button.tsx"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../../components/ui/card.tsx"
import { Icon } from "../../../components/ui/icon.tsx"
import {
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperNav,
  StepperSeparator,
} from "../../../components/ui/stepper.tsx"
import { useAccess, useRequirePermission } from "../../../core/use-access.ts"
import { useEvoluQuery } from "../../../hooks/use-evolu-query.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize, fontWeight } from "../../../theme/tokens.ts"
import {
  customRoleIcon,
  DeviceRoleSelect,
  deviceRoleIcons,
  useRoleAllowance,
} from "./device-role.tsx"
import { NewPinFields, useNewPin } from "./new-pin-fields.tsx"

type WizardStep = "pin" | "devices"

const wizardSteps = [
  { step: "pin", label: "access.wizard.pin.title" },
  { step: "devices", label: "access.wizard.step.devices" },
] as const satisfies ReadonlyArray<{
  readonly step: WizardStep
  readonly label: TranslationKey
}>

/**
 * Turning access control on, on its own screen (access/0015): the owner PIN,
 * then each device's role, saved in one batch with switching it on
 * (access/0004): otherwise every existing device would stop working, the
 * owner's own included. Web keeps its inline wizard (access/0013).
 */
export function TurnOnPage() {
  const { accountId } = useAccess()
  // Keyed by account, so an account switch drops the PIN digits and the
  // keep-current-PIN approval.
  return <TurnOn key={accountId} />
}

function TurnOn() {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const { requirePin } = useRequirePermission()
  const { accountId, deviceId } = useAccess()
  const [session, setSession] = useAtom(accessSessionAtom)
  const { data: control } = useEvoluQuery(accessControlQuery)
  const { data: devices } = useEvoluQuery(devicesQuery)
  const enabled = control[0]?.enabled === 1
  const hasPin = decodePinHash(control[0]?.pin ?? null) !== null
  const allowance = useRoleAllowance()
  const newPin = useNewPin()
  const [step, setStep] = useState<WizardStep>("pin")
  // The current PIN, kept once it has been entered. Typing a new one drops it.
  const [keepPin, setKeepPin] = useState(false)
  const [roles, setRoles] = useState<Readonly<Record<DeviceId, DeviceRole>>>({})
  const [pending, setPending] = useState(false)
  // Set once this screen goes back by itself, so it never goes back twice.
  const leaving = useRef(false)

  // Already on (another device turned it on, or a stale link): nothing to do.
  useEffect(() => {
    if (enabled && !leaving.current) {
      leaving.current = true
      goBack()
    }
  }, [enabled])

  const keepCurrentPin = async () => {
    if (!(await requirePin("access.action.enable"))) return
    newPin.clear()
    setKeepPin(true)
    setStep("devices")
  }

  const finish = async () => {
    const pin = keepPin ? null : newPin.check.pin
    if (!keepPin && pin === null) return
    if (pending) return
    setPending(true)
    leaving.current = true
    // Whoever just set or entered the PIN holds it: they stay on these
    // screens even when the wizard takes this device's own `admin` away.
    // Started before the write, not after it: the gate would otherwise render
    // the saved rules without the session once, hiding this page behind the
    // PIN screen (`display: none`) for a frame, and Fabric on Android mounts
    // views created under a hidden parent without a native view, then
    // crashes removing their children ("Unable to find parentView").
    setSession({ accountId })
    const saved = await runToast(async (run) => {
      const result = await run(
        enableAccessControl({
          pin,
          devices: wizardDeviceRoles(devices, roles),
        })
      )
      if (!result.ok) {
        return result.error.type === "NoPin"
          ? "access.wizard.noPin"
          : "app.saveFailed"
      }
    })
    newPin.clear()
    setPending(false)
    if (!saved) {
      leaving.current = false
      setSession(session)
      return
    }
    // Again, in case the gate ended it meanwhile: the device's earlier
    // defaults may already cover the list.
    setSession({ accountId })
    goBack()
  }

  // This device first, as the list shows it.
  const listed = [...devices].sort(
    (a, b) => Number(b.id === deviceId) - Number(a.id === deviceId)
  )
  const chosen = wizardDeviceRoles(devices, roles)

  return (
    <Screen>
      <FadeHeader
        title={t("access.wizard.title")}
        startAddon={
          step === "pin" ? (
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("dialog.close")}
              onPress={goBack}
            >
              <Icon icon={X} size={20} color="color" />
            </Button>
          ) : undefined
        }
        customStartAddonOnClick={
          step === "devices" ? () => setStep("pin") : undefined
        }
      />
      <Card>
        <CardHeader gap={12}>
          <Stepper value={step === "pin" ? 1 : 2}>
            <StepperNav>
              {wizardSteps.map((item, index) => (
                <StepperItem
                  key={item.step}
                  step={index + 1}
                  last={index === wizardSteps.length - 1}
                >
                  <XStack items="center" gap={8} px={4}>
                    <StepperIndicator
                      size={8}
                      inactiveColor="muted-foreground-30"
                    />
                    <Text
                      fontSize={fontSize.xs}
                      lineHeight={fontSize.xs}
                      fontWeight={fontWeight.semibold}
                      color={item.step === step ? "color" : "muted-foreground"}
                    >
                      {t(item.label)}
                    </Text>
                  </XStack>
                  {index < wizardSteps.length - 1 ? <StepperSeparator /> : null}
                </StepperItem>
              ))}
            </StepperNav>
          </Stepper>
          <CardTitle>
            {t(
              step === "pin"
                ? "access.wizard.pin.heading"
                : "access.wizard.roles.title"
            )}
          </CardTitle>
          <CardDescription>
            {t(
              step === "pin"
                ? "access.wizard.pin.hint"
                : "access.wizard.roles.description"
            )}
          </CardDescription>
        </CardHeader>

        {step === "pin" ? (
          <>
            <CardContent>
              <NewPinFields
                state={{
                  ...newPin,
                  setPin: (text) => {
                    setKeepPin(false)
                    newPin.setPin(text)
                  },
                  setRepeat: (text) => {
                    setKeepPin(false)
                    newPin.setRepeat(text)
                  },
                }}
              />
            </CardContent>
            <CardFooter justify="flex-end" flexWrap="wrap" gap={8}>
              {hasPin ? (
                <Button
                  variant="outline"
                  label={t("access.wizard.keepPin")}
                  iconStart={KeyRound}
                  onPress={() => void keepCurrentPin()}
                />
              ) : null}
              <Button
                label={t("access.wizard.next")}
                disabled={keepPin || newPin.check.pin === null}
                onPress={() => setStep("devices")}
              />
            </CardFooter>
          </>
        ) : (
          <>
            <CardContent gap={16}>
              <SettingsTileList testID="wizard-devices">
                {listed.map((device) => {
                  const role =
                    chosen.find((entry) => entry.id === device.id)?.role ?? null
                  return (
                    <SettingsTile
                      key={device.id}
                      icon={
                        role === null ? customRoleIcon : deviceRoleIcons[role]
                      }
                      title={
                        <XStack gap={8} items="center" flexWrap="wrap">
                          <Text
                            fontSize={fontSize.sm}
                            lineHeight={fontSize.sm}
                            fontWeight={fontWeight.semibold}
                          >
                            {device.name}
                          </Text>
                          {device.id === deviceId ? (
                            <Badge
                              variant="outline"
                              label={t("access.device.this")}
                            />
                          ) : null}
                        </XStack>
                      }
                      description={role === null ? undefined : allowance(role)}
                      trailing={
                        <DeviceRoleSelect
                          label={t("access.wizard.role.label", {
                            name: device.name,
                          })}
                          value={role}
                          onChange={(next) =>
                            setRoles((current) => ({
                              ...current,
                              [device.id]: next,
                            }))
                          }
                        />
                      }
                    />
                  )
                })}
              </SettingsTileList>
              <Alert variant="info" icon={Info}>
                <AlertDescription>
                  {t("access.wizard.roles.missing")}
                </AlertDescription>
              </Alert>
            </CardContent>
            <CardFooter>
              <Button
                flex={1}
                iconStart={Lock}
                label={t("access.wizard.turnOn")}
                pending={pending}
                onPress={() => void finish()}
              />
            </CardFooter>
          </>
        )}
      </Card>
    </Screen>
  )
}
