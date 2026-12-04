import { renameCatalogCategoryErrorKeys } from "@payky/app-shared/catalog-category-choice"
import { requiredTextCodec } from "@payky/app-shared/inline-edit-codecs"
import {
  deleteCatalogCategory,
  findOrCreateCatalogCategory,
  moveCatalogCategory,
  renameCatalogCategory,
} from "@payky/core/modules/catalog-category/catalog-category-actions"
import type { CatalogCategoryId } from "@payky/core/modules/catalog-category/catalog-category-types"
import {
  type NonEmptyString255,
  NonEmptyString255Schema,
} from "@payky/core/modules/shared/schema"
import ArrowDown from "lucide-react-native/icons/arrow-down"
import ArrowUp from "lucide-react-native/icons/arrow-up"
import Ellipsis from "lucide-react-native/icons/ellipsis"
import ListPlus from "lucide-react-native/icons/list-plus"
import Pencil from "lucide-react-native/icons/pencil"
import Trash2 from "lucide-react-native/icons/trash-2"
import { useRef, useState } from "react"
import { Text, View, XStack, YStack } from "tamagui"
import { InlineEditField } from "../../../components/inline-edit-field.tsx"
import { Badge } from "../../../components/ui/badge.tsx"
import { Button } from "../../../components/ui/button.tsx"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../../components/ui/dropdown-menu.tsx"
import { Field, FieldError } from "../../../components/ui/field.tsx"
import { Icon } from "../../../components/ui/icon.tsx"
import { Input } from "../../../components/ui/input.tsx"
import { Separator } from "../../../components/ui/separator.tsx"
import { useConfirmedRun } from "../../../hooks/use-confirmed-run.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { control, fontSize, fontWeight } from "../../../theme/tokens.ts"
import type { WriteQueue } from "../../shared/use-write-queue.ts"

type Focusable = { readonly focus: () => void } | null

/**
 * A section's heading in the catalog editor (catalog/0010), a rule above
 * every one but the first: a category's name, edited where it reads as the
 * heading and as wide as it (a name another category spells is refused,
 * `CatalogCategoryNameTaken`, catalog/0004), the pencil that puts the cursor
 * in it and its item count right after it, and at the end a menu with
 * Rename, Move up and down among the categories, and Delete, which asks
 * first and leaves its items without a category. The items without one are
 * headed "Uncategorized", muted and with no actions; a category queued
 * library products wait to make (`newName`, catalog/0011) is marked "New"
 * and holds only them.
 */
export function CategorySectionHeader({
  category,
  newName,
  count,
  first,
  canMoveUp,
  canMoveDown,
}: {
  /** `null` for the items without a category, and for a `newName`. */
  readonly category: {
    readonly id: CatalogCategoryId
    readonly name: NonEmptyString255
  } | null
  readonly newName?: string
  readonly count: number
  /** The card's first section, which draws no rule above it. */
  readonly first: boolean
  readonly canMoveUp: boolean
  readonly canMoveDown: boolean
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const confirmedRun = useConfirmedRun()
  const nameInput = useRef<Focusable>(null)
  // While the name is renamed, its field takes the row; the pencil and the
  // count give it their room.
  const [renaming, setRenaming] = useState(false)

  const rename = () => nameInput.current?.focus()

  const move = (id: CatalogCategoryId, direction: "up" | "down") =>
    void runToast(async (run) => {
      await run.ok(moveCatalogCategory({ id, direction }))
    })

  const remove = (id: CatalogCategoryId, name: string) =>
    void confirmedRun(
      {
        title: t("catalog.categories.delete.confirm.title", { name }),
        description: t("catalog.categories.delete.confirm.description", {
          name,
        }),
        confirmLabel: t("catalog.categories.delete.confirm.confirm"),
        cancelLabel: t("catalog.categories.delete.confirm.cancel"),
        variant: "destructive",
      },
      deleteCatalogCategory(id)
    )

  return (
    <YStack>
      {first ? null : <Separator />}
      <XStack items="center" gap={4} pl={16} pr={8} pt={12} pb={4}>
        {category === null ? (
          <XStack shrink={1} minW={0} items="center" gap={8} minH={control.md}>
            <Text
              shrink={1}
              fontSize={fontSize.lg}
              lineHeight={fontSize.lg}
              fontWeight={fontWeight.semibold}
              {...(newName === undefined ? { color: "muted-foreground" } : {})}
              role="heading"
              numberOfLines={1}
            >
              {newName ?? t("catalog.items.category.uncategorized")}
            </Text>
            {newName === undefined ? null : (
              <Badge
                variant="outline"
                // On the name's line, not the top of its box.
                self="center"
                label={t("catalog.editor.section.new")}
              />
            )}
          </XStack>
        ) : (
          <View {...(renaming ? { flex: 1 } : { shrink: 1 })} minW={0}>
            <InlineEditField
              // A rename saved elsewhere resets the field to the new name.
              key={category.name}
              look="heading"
              fit={!renaming}
              onActiveChange={setRenaming}
              label={t("catalog.editor.section.name", { name: category.name })}
              defaultValue={category.name}
              codec={requiredTextCodec}
              errorKey="catalog.categories.form.name.invalid"
              inputRef={(element) => {
                nameInput.current = element
              }}
              onSave={(name) =>
                runToast(async (run) => {
                  const result = await run(
                    renameCatalogCategory({ id: category.id, name })
                  )
                  if (!result.ok)
                    return renameCatalogCategoryErrorKeys[result.error.type]
                })
              }
            />
          </View>
        )}
        {category === null || renaming ? null : (
          <Button
            variant="ghost"
            size="icon-sm"
            iconStart={Pencil}
            aria-label={t("catalog.editor.section.rename.aria", {
              name: category.name,
            })}
            onPress={rename}
          />
        )}
        {newName === undefined && !renaming ? (
          <Text
            px={4}
            fontSize={fontSize.xs}
            lineHeight={fontSize.xs}
            color="muted-foreground"
            numberOfLines={1}
          >
            {t("catalog.editor.section.count", { count })}
          </Text>
        ) : null}
        {renaming ? null : <View flex={1} />}
        {category === null ? null : (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  iconStart={Ellipsis}
                  aria-label={t("catalog.editor.section.more", {
                    name: category.name,
                  })}
                />
              }
            />
            <DropdownMenuContent align="end">
              <DropdownMenuItem icon={Pencil} onPress={rename}>
                {t("catalog.editor.section.rename")}
              </DropdownMenuItem>
              <DropdownMenuItem
                icon={ArrowUp}
                disabled={!canMoveUp}
                onPress={() => move(category.id, "up")}
              >
                {t("catalog.editor.section.moveUp")}
              </DropdownMenuItem>
              <DropdownMenuItem
                icon={ArrowDown}
                disabled={!canMoveDown}
                onPress={() => move(category.id, "down")}
              >
                {t("catalog.editor.section.moveDown")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                icon={Trash2}
                onPress={() => remove(category.id, category.name)}
              >
                {t("catalog.categories.delete")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </XStack>
    </YStack>
  )
}

/**
 * "New category" at the end of the editor's card, or alone on an empty
 * catalog (catalog/0010): a field led by a list-plus icon, the name typed
 * and made at once on Enter or the keyboard's submit, through the editor's
 * `enqueue`, the category of that name when there is one
 * (`findOrCreateCatalogCategory`); `onAdded` then takes the cursor to its
 * create row. No button beside it: on a phone it would halve the field. A
 * category made here exists before any item is in it, where the item forms
 * make one only with the item (catalog/0004).
 */
export function NewCategoryInput({
  enqueue,
  onAdded,
}: {
  readonly enqueue: WriteQueue
  readonly onAdded: (id: CatalogCategoryId) => void
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const [name, setName] = useState("")
  const [invalid, setInvalid] = useState(false)
  const [saving, setSaving] = useState(false)

  const submit = async () => {
    if (saving) return
    const parsed = NonEmptyString255Schema.safeParse(name.trim())
    if (!parsed.success) {
      setInvalid(true)
      return
    }
    setSaving(true)
    const saved = await enqueue(() =>
      runToast(async (run) => {
        onAdded(await run.ok(findOrCreateCatalogCategory(parsed.data)))
      })
    )
    setSaving(false)
    if (saved) setName("")
  }

  return (
    <Field>
      <View>
        <Input
          value={name}
          placeholder={t("catalog.editor.newCategory.placeholder")}
          aria-label={t("catalog.editor.newCategory")}
          invalid={invalid}
          disabled={saving}
          returnKeyType="done"
          pl={44}
          onChangeText={(text) => {
            setName(text)
            setInvalid(false)
          }}
          onSubmitEditing={() => void submit()}
        />
        <View
          position="absolute"
          t={0}
          b={0}
          l={14}
          justify="center"
          pointerEvents="none"
        >
          <Icon icon={ListPlus} color="muted-foreground" />
        </View>
      </View>
      <FieldError>
        {invalid ? t("catalog.categories.form.name.invalid") : undefined}
      </FieldError>
    </Field>
  )
}
