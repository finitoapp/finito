import {
  documentImageSource,
  documentImageTypes,
  useDocumentImage,
} from "@payky/app-shared/use-document-image"
import { documentImageQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { documentImageOf } from "@payky/core/modules/legal-entity/legal-entity-utils"
import { useId, useRef } from "react"
import { Button } from "@/components/ui/button.tsx"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field.tsx"
import { readDocumentImagePixels } from "@/features/settings/legal-entity/document-image-pixels.ts"
import { useEvoluQuery } from "@/hooks/use-evolu-query.ts"
import { useRunToast } from "@/hooks/use-run-toast.ts"
import { useTranslation } from "@/hooks/use-translation.ts"

export function DocumentImageField() {
  const { t } = useTranslation()
  const [stored] = useEvoluQuery(documentImageQuery).data
  const image = documentImageOf(stored)
  const { refused, choose, remove } = useDocumentImage(useRunToast())
  const inputId = useId()
  const input = useRef<HTMLInputElement>(null)

  return (
    <Field>
      <FieldLabel htmlFor={inputId}>{t("settings.documents.image")}</FieldLabel>
      {image !== null && (
        <img
          src={documentImageSource(image)}
          width={image.width}
          height={image.height}
          alt={t("settings.documents.imagePreview")}
          className="h-auto max-w-full border [image-rendering:pixelated]"
        />
      )}
      <FieldDescription>
        {t("settings.documents.imageDescription")}
      </FieldDescription>
      {refused && (
        <FieldError>{t("settings.documents.imageNotPngOrJpeg")}</FieldError>
      )}
      <input
        ref={input}
        id={inputId}
        type="file"
        accept={documentImageTypes.join(",")}
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ""
          if (file !== undefined) {
            void choose(() => readDocumentImagePixels(file))
          }
        }}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => input.current?.click()}
        >
          {image === null
            ? t("settings.documents.imageChoose")
            : t("settings.documents.imageReplace")}
        </Button>
        {image !== null && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void remove()}
          >
            {t("settings.documents.imageRemove")}
          </Button>
        )}
      </div>
    </Field>
  )
}
