import type { EetCertificateFile } from "@payky/core/integrations/eet/eet-certificate"
import { fetchPlaygroundCertificates } from "@payky/core/integrations/eet/playground-certificates-client"
import { storeEetCertificate } from "@payky/core/modules/eet/eet-actions"
import { useQuery } from "@tanstack/react-query"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { useState } from "react"
import { Text, View } from "tamagui"
import { SettingsTile } from "../../../components/settings-tile.tsx"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "../../../components/ui/alert.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Skeleton } from "../../../components/ui/skeleton.tsx"
import { apiUrl } from "../../../core/native-env.ts"
import { useAppRun } from "../../../hooks/use-app-run.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useToast } from "../../../hooks/use-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { eetNativeCrypto } from "../../../platform/eet-crypto"
import { control, fontSize, fontWeight, shape } from "../../../theme/tokens.ts"

/**
 * The sandbox's official test certificates, a row of its tools (eet/0034)
 * with the certificates to pick from under it once pressed, fetched only on
 * request: the response carries their archive password, so it is never cached
 * beyond the query and never logged (the core client leaves response bodies
 * out of its errors).
 */
export function EetOfficialTestCertificates() {
  const { t } = useTranslation()
  const appRun = useAppRun()
  const runToast = useRunToast()
  const toast = useToast()
  const [requested, setRequested] = useState(false)
  const [storingEic, setStoringEic] = useState<string | null>(null)
  const certificatesQuery = useQuery({
    queryKey: ["eet", "playground-certificates"],
    enabled: requested,
    retry: false,
    staleTime: Number.POSITIVE_INFINITY,
    queryFn: async () => {
      await using run = appRun()
      const result = await run(
        fetchPlaygroundCertificates(
          apiUrl("/api/eet/playground-certificates"),
          eetNativeCrypto
        )
      )
      if (!result.ok) throw result.error
      return result.value
    },
  })

  const store = async (certificate: EetCertificateFile) => {
    setStoringEic(certificate.eic)
    const saved = await runToast(async (run) => {
      await run.ok(
        storeEetCertificate({ certificate, isTestCertificate: true })
      )
    })
    setStoringEic(null)
    if (saved) toast.success(t("settings.eet.certificate.imported"))
  }

  return (
    <>
      <SettingsTile
        title={t("settings.eet.officialTest.single")}
        {...(requested
          ? {}
          : {
              trailing: (
                <Button
                  variant="secondary"
                  size="sm"
                  label={t("settings.eet.officialTest.useShort")}
                  aria-label={t("settings.eet.officialTest.show")}
                  onPress={() => setRequested(true)}
                />
              ),
            })}
      />
      {!requested ? null : certificatesQuery.isError ? (
        <View px={12} pb={12}>
          <Alert variant="warning" icon={TriangleAlert}>
            <AlertTitle>
              {t("settings.eet.officialTest.unavailable.title")}
            </AlertTitle>
            <AlertDescription>
              {t("settings.eet.officialTest.unavailable.description")}
            </AlertDescription>
          </Alert>
        </View>
      ) : certificatesQuery.data === undefined ? (
        // One tile's place while the list is fetched.
        <View px={12} pb={12}>
          <Skeleton h={control.lg} rounded={shape.control} />
        </View>
      ) : (
        certificatesQuery.data.map((certificate) => (
          <SettingsTile
            key={certificate.eic}
            title={
              <Text
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
                fontWeight={fontWeight.semibold}
                style={{ fontFamily: "monospace" }}
              >
                {certificate.eic}
              </Text>
            }
            description={certificate.description ?? undefined}
            trailing={
              <Button
                size="sm"
                label={t("settings.eet.officialTest.useShort")}
                aria-label={t("settings.eet.officialTest.use", {
                  name: certificate.eic,
                })}
                disabled={storingEic !== null}
                pending={storingEic === certificate.eic}
                onPress={() => {
                  void store(certificate)
                }}
              />
            }
          />
        ))
      )}
    </>
  )
}
