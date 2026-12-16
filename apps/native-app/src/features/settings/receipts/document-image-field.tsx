import { useDocumentImage } from "@payky/app-shared/use-document-image"
import { documentImageQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { documentImageOf } from "@payky/core/modules/legal-entity/legal-entity-utils"
import { useMemo, useState } from "react"
import { Image, PixelRatio } from "react-native"
import { XStack, YStack } from "tamagui"
import { Button } from "../../../components/ui/button.tsx"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "../../../components/ui/field.tsx"
import { useEvoluQuery } from "../../../hooks/use-evolu-query.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { pickDocumentImage } from "../../../platform/pick-document-image"
import { edge, edgeWidth } from "../../../theme/tokens.ts"
import { documentImagePreview } from "../../shared/document-image-preview.ts"

export function DocumentImageField() {
  const { t } = useTranslation()
  const [stored] = useEvoluQuery(documentImageQuery).data
  const image = useMemo(() => documentImageOf(stored), [stored])
  const { refused, choose, remove } = useDocumentImage(useRunToast())
  const [previewRoom, setPreviewRoom] = useState<number | null>(null)
  const preview = useMemo(
    () =>
      image === null || previewRoom === null
        ? null
        : documentImagePreview(
            image,
            previewRoom - 2 * edgeWidth,
            PixelRatio.get()
          ),
    [image, previewRoom]
  )

  return (
    <Field>
      <FieldLabel>{t("settings.documents.image")}</FieldLabel>
      {image === null ? null : (
        <YStack
          w="100%"
          items="flex-start"
          onLayout={(event) => setPreviewRoom(event.nativeEvent.layout.width)}
        >
          {preview === null ? null : (
            <YStack {...edge("block")}>
              <Image
                source={{ uri: preview.uri }}
                style={{ width: preview.width, height: preview.height }}
                aria-label={t("settings.documents.imagePreview")}
                accessibilityIgnoresInvertColors
              />
            </YStack>
          )}
        </YStack>
      )}
      <FieldDescription>
        {t("settings.documents.imageDescription")}
      </FieldDescription>
      {refused ? (
        <FieldError>{t("settings.documents.imageNotPngOrJpeg")}</FieldError>
      ) : null}
      <XStack flexWrap="wrap" items="center" gap={8}>
        <Button
          variant="outline"
          size="sm"
          label={
            image === null
              ? t("settings.documents.imageChoose")
              : t("settings.documents.imageReplace")
          }
          onPress={() => void choose(pickDocumentImage)}
        />
        {image === null ? null : (
          <Button
            variant="outline"
            size="sm"
            label={t("settings.documents.imageRemove")}
            onPress={() => void remove()}
          />
        )}
      </XStack>
    </Field>
  )
}
