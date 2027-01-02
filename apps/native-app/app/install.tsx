import { LanguageSchema } from "@payky/app-shared/i18n/language-schema"
import { useLocalSearchParams } from "expo-router"
import { InstallPage } from "../src/features/onboarding/install-page"

/**
 * The PWA's install guide, in the language of the landing page that opened
 * it (`/install?lang=cs`, landing/0032); any other value is ignored.
 */
export default function InstallRoute() {
  const { lang } = useLocalSearchParams<{ lang?: string }>()
  const landingLanguage = LanguageSchema.safeParse(lang)
  return (
    <InstallPage
      landingLanguage={
        landingLanguage.success ? landingLanguage.data : undefined
      }
    />
  )
}
