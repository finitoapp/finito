import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import ts from "typescript"
import { expect, test } from "vitest"

/**
 * The native ui kit is the only place that knows how a primitive looks, so it
 * stays as free of app knowledge as web's `components/ui`: it receives
 * translated strings and theme keys, never atoms, hooks or i18n.
 */

const srcDir = path.resolve(import.meta.dirname, "../..")
const uiDir = import.meta.dirname

const sourceFiles = (dir: string): ReadonlyArray<string> =>
  readdirSync(dir, { recursive: true })
    .map(String)
    .filter((file) => /\.tsx?$/u.test(file) && !/\.test\.tsx?$/u.test(file))
    .map((file) => path.join(dir, file))

const importSpecifiers = (source: string): ReadonlyArray<string> =>
  [
    ...source.matchAll(
      /(?:\bfrom\s+|\bimport\s*\(\s*|^\s*import\s+)["']([^"']+)["']/gmu
    ),
  ].flatMap((match) => (match[1] === undefined ? [] : [match[1]]))

const relativeToSrc = (file: string) => path.relative(srcDir, file)

const uiPackages = new Set([
  "react",
  "react-native",
  "react-native-safe-area-context",
  "react-native-svg",
])

const allowedInUi = (file: string, specifier: string): boolean => {
  if (specifier.startsWith(".")) {
    const target = relativeToSrc(
      path.resolve(path.dirname(file), specifier)
    ).split(path.sep)
    return (
      (target[0] === "components" && target[1] === "ui") ||
      target[0] === "theme" ||
      // The system's reduce-motion setting, which a kit animation honours
      // as web's `motion-reduce:` does; no app knowledge.
      target.join("/") === "platform/reduce-motion.ts"
    )
  }
  return (
    uiPackages.has(specifier) ||
    specifier === "tamagui" ||
    // The behavior-only primitives the kit skins (`ui/button` on its button).
    specifier === "tamagui/unstyled" ||
    specifier === "lucide-react-native" ||
    specifier.startsWith("lucide-react-native/icons/")
  )
}

test("components/ui imports only tamagui, react-native, lucide, the theme and reduce motion", () => {
  const violations = sourceFiles(uiDir).flatMap((file) =>
    importSpecifiers(readFileSync(file, "utf8"))
      .filter((specifier) => !allowedInUi(file, specifier))
      .map((specifier) => `${relativeToSrc(file)} imports ${specifier}`)
  )
  expect(violations).toEqual([])
})

test("components and hooks never import features", () => {
  const violations = [
    ...sourceFiles(path.join(srcDir, "components")),
    ...sourceFiles(path.join(srcDir, "hooks")),
  ].flatMap((file) =>
    importSpecifiers(readFileSync(file, "utf8"))
      .filter(
        (specifier) =>
          specifier.startsWith(".") &&
          relativeToSrc(path.resolve(path.dirname(file), specifier)).startsWith(
            `features${path.sep}`
          )
      )
      .map((specifier) => `${relativeToSrc(file)} imports ${specifier}`)
  )
  expect(violations).toEqual([])
})

test("components/ui never passes a numeric lineHeight", () => {
  // Tamagui reads a bare number as a size token: 32 becomes ~2000 px.
  const violations = sourceFiles(uiDir).filter((file) =>
    /lineHeight\s*[:=]\s*\{?\s*\d/u.test(readFileSync(file, "utf8"))
  )
  expect(violations.map(relativeToSrc)).toEqual([])
})

test("components/ui takes colors from the theme", () => {
  const literal = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\([^)]*\)/giu
  const allowed = new Set(["rgba(0,0,0,0.5)"])
  const violations = sourceFiles(uiDir).flatMap((file) =>
    [...readFileSync(file, "utf8").matchAll(literal)]
      .map((match) => match[0].replaceAll(" ", ""))
      .filter((color) => !allowed.has(color))
      .map((color) => `${relativeToSrc(file)} uses ${color}`)
  )
  expect(violations).toEqual([])
})

test("lucide icons are imported per module, never from the package root", () => {
  // Metro does not tree-shake: the root pulls in every icon (+2 MB).
  const rootValueImport =
    /^\s*import\s+(?!type\b)[^"']*from\s+["']lucide-react-native["']/mu
  const violations = [
    ...sourceFiles(srcDir),
    ...sourceFiles(path.resolve(srcDir, "../app")),
  ]
    .filter((file) => rootValueImport.test(readFileSync(file, "utf8")))
    .map(relativeToSrc)
  expect(violations).toEqual([])
})

test("colors come from the web palette, never Tamagui's default color scales", () => {
  // `red-600` and friends exist only in @tamagui/config's palette and have no
  // web counterpart; web's roles are `destructive`, `success`, `warning`, `info`.
  const defaultScale =
    /["'](?:red|green|orange|blue|yellow|gray|purple|pink)\d*-\d+["']/u
  const violations = [
    ...sourceFiles(srcDir),
    ...sourceFiles(path.resolve(srcDir, "../app")),
  ]
    .filter((file) => defaultScale.test(readFileSync(file, "utf8")))
    .map(relativeToSrc)
  expect(violations).toEqual([])
})

/**
 * The tamagui and react-native members the kit wraps. A feature importing one
 * draws a control of its own instead of web's, so it uses `components/ui/*`.
 * Namespace, default and dynamic imports of either package are refused too:
 * they would hide which member a feature reaches for.
 */
const kitWrapped: Readonly<Record<string, ReadonlySet<string>>> = {
  tamagui: new Set(["Button", "Card", "Input", "Switch"]),
  "react-native": new Set(["Switch", "TextInput"]),
}

const kitBypasses = (source: string): ReadonlyArray<string> => [
  ...[
    ...source.matchAll(
      /\b(?:import|export)\s+(type\s+)?([^"';]*?)\s*from\s+["'](tamagui|react-native)["']/gu
    ),
  ].flatMap(([, typeOnly, clause = "", pkg = ""]) => {
    if (typeOnly !== undefined) return []
    const named = (/\{([^}]*)\}/u.exec(clause)?.[1] ?? "").replace(
      /\/\*[\s\S]*?\*\/|\/\/[^\n]*/gu,
      ""
    )
    const unnamed = clause
      .replace(/\{[^}]*\}/u, "")
      .replace(/,/gu, "")
      .trim()
    return [
      ...(unnamed === "" ? [] : [`${unnamed} from ${pkg}`]),
      ...named
        .split(",")
        .map((specifier) => specifier.trim())
        .filter((specifier) => specifier !== "" && !/^type\s/u.test(specifier))
        .map((specifier) => specifier.split(/\s+as\s+/u)[0] ?? "")
        .filter((member) => kitWrapped[pkg]?.has(member) === true)
        .map((member) => `${member} from ${pkg}`),
    ]
  }),
  ...[
    ...source.matchAll(
      /\b(?:import|require)\s*\(\s*["'](tamagui|react-native)["']/gu
    ),
  ].map(([, pkg]) => `dynamic import of ${pkg}`),
]

test("features render the kit's Button, Card, Input and Switch, not the raw ones", () => {
  const violations = sourceFiles(path.join(srcDir, "features")).flatMap(
    (file) =>
      kitBypasses(readFileSync(file, "utf8")).map(
        (bypass) => `${relativeToSrc(file)} imports ${bypass}`
      )
  )
  expect(violations).toEqual([])
})

test("kitBypasses sees through aliases, namespaces, re-exports and dynamic imports", () => {
  expect(
    kitBypasses(`
      import { Pressable, Switch as Toggle } from "react-native"
      import {
        // the toggle
        Input,
      } from "tamagui"
      import { Text, Button } from "tamagui"
      import * as RN from "react-native"
      import Tamagui, { YStack } from "tamagui"
      export { Card } from "tamagui"
      const { TextInput } = require("react-native")
    `)
  ).toEqual([
    "Switch from react-native",
    "Input from tamagui",
    "Button from tamagui",
    "* as RN from react-native",
    "Tamagui from tamagui",
    "Card from tamagui",
    "dynamic import of react-native",
  ])
})

test("kitBypasses allows the rest of both packages and type-only imports", () => {
  expect(
    kitBypasses(`
      import { Pressable, TextInputProps } from "react-native"
      import type { TextInput } from "react-native"
      import { type InputProps, Text, XStack } from "tamagui"
      import { Switch } from "../../components/ui/switch.tsx"
    `)
  ).toEqual([])
})

const parseTsx = (file: string, source: string): ts.SourceFile =>
  ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  )

/**
 * The `styled()` frames a file declares (only its exported ones with
 * `exportedOnly`), by name, each with whether its own style sets `cursor`.
 */
const styledFrameCursors = (
  sourceFile: ts.SourceFile,
  exportedOnly = false
): ReadonlyMap<string, boolean> =>
  new Map(
    sourceFile.statements
      .filter(ts.isVariableStatement)
      .filter(
        (statement) =>
          !exportedOnly ||
          statement.modifiers?.some(
            (modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword
          ) === true
      )
      .flatMap((statement) => statement.declarationList.declarations)
      .flatMap((declaration) => {
        const call = declaration.initializer
        if (
          !ts.isIdentifier(declaration.name) ||
          call === undefined ||
          !ts.isCallExpression(call) ||
          call.expression.getText(sourceFile) !== "styled"
        )
          return []
        const style = call.arguments[1]
        const hasCursor =
          style !== undefined &&
          ts.isObjectLiteralExpression(style) &&
          style.properties.some(
            (property) => property.name?.getText(sourceFile) === "cursor"
          )
        return [[declaration.name.text, hasCursor] as const]
      })
  )

/** The local names a file imports as values from `tamagui`. */
const tamaguiImports = (sourceFile: ts.SourceFile): ReadonlySet<string> =>
  new Set(
    sourceFile.statements.flatMap((statement) => {
      if (
        !ts.isImportDeclaration(statement) ||
        !ts.isStringLiteral(statement.moduleSpecifier) ||
        statement.moduleSpecifier.text !== "tamagui"
      )
        return []
      const bindings = statement.importClause?.namedBindings
      if (bindings === undefined || !ts.isNamedImports(bindings)) return []
      return bindings.elements
        .filter((element) => !element.isTypeOnly)
        .map((element) => element.name.text)
    })
  )

/**
 * Elements in `source` that take `onPress` but show no pointer cursor on web:
 * a tamagui primitive (`View`, `XStack`, `Text`, ...) without a `cursor`
 * prop, or a `styled()` frame (its own, or an exported one in
 * `sharedFrames`) whose style sets none. Other tags draw their own cursor:
 * the kit's components are checked in their own files, and react-native's
 * `Pressable` sets one itself.
 */
const pressablesWithoutCursor = (
  file: string,
  source: string,
  sharedFrames: ReadonlyMap<string, boolean> = new Map()
): ReadonlyArray<string> => {
  const sourceFile = parseTsx(file, source)
  const frames = styledFrameCursors(sourceFile)
  const primitives = tamaguiImports(sourceFile)
  const violations: string[] = []
  const visit = (node: ts.Node): void => {
    const opening = ts.isJsxElement(node)
      ? node.openingElement
      : ts.isJsxSelfClosingElement(node)
        ? node
        : undefined
    if (opening !== undefined) {
      const tag = opening.tagName.getText(sourceFile)
      const attributes = new Set(
        opening.attributes.properties.flatMap((attribute) =>
          ts.isJsxAttribute(attribute)
            ? [attribute.name.getText(sourceFile)]
            : []
        )
      )
      const frameCursor = primitives.has(tag)
        ? false
        : (frames.get(tag) ?? sharedFrames.get(tag))
      if (
        attributes.has("onPress") &&
        frameCursor === false &&
        !attributes.has("cursor")
      ) {
        const { line } = sourceFile.getLineAndCharacterOfPosition(
          opening.getStart()
        )
        violations.push(`${tag} at line ${line + 1}`)
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)
  return violations
}

test("every pressable shows the pointer cursor on web", () => {
  // Tamagui's views have no cursor of their own, so a pressable one showed
  // the arrow under the mouse in the web build.
  const files = [
    ...sourceFiles(srcDir),
    ...sourceFiles(path.resolve(srcDir, "../app")),
  ].filter((file) => file.endsWith(".tsx"))
  const sources = new Map(
    files.map((file) => [file, readFileSync(file, "utf8")] as const)
  )
  const sharedFrames = new Map(
    [...sources].flatMap(([file, source]) => [
      ...styledFrameCursors(parseTsx(file, source), true),
    ])
  )
  const violations = [...sources].flatMap(([file, source]) =>
    pressablesWithoutCursor(file, source, sharedFrames).map(
      (element) => `${relativeToSrc(file)}: ${element}`
    )
  )
  expect(violations).toEqual([])
})

test("pressablesWithoutCursor checks tamagui primitives and styled frames", () => {
  expect(
    pressablesWithoutCursor(
      "example.tsx",
      `import { Text, type View as V, XStack } from "tamagui"
        const Bare = styled(View, { h: 8 })
        const Pointer = styled(View, { h: 8, cursor: "web:pointer" })
        const a = <XStack onPress={go} />
        const b = <Text cursor="web:pointer" onPress={go} />
        const c = <Bare onPress={go}>x</Bare>
        const d = <Bare cursor="web:pointer" onPress={go} />
        const e = <Pointer onPress={go} />
        const f = <Button onPress={go} />
        const g = <Bare />
        const h = <Shell onPress={go} />
        const i = <V onPress={go} />
      `,
      new Map([["Shell", false]])
    )
  ).toEqual(["XStack at line 4", "Bare at line 6", "Shell at line 11"])
})

test("text fields pad with pl/pr, so a caller's inner icon padding wins", () => {
  // On native Tamagui expands `px` to paddingStart/End as well, and Yoga
  // prefers those over the caller's paddingLeft/Right.
  const violations = ["input.tsx", "textarea.tsx"].filter((file) =>
    /\bpx\s*[:=]/u.test(readFileSync(path.join(uiDir, file), "utf8"))
  )
  expect(violations).toEqual([])
})

// A flat clause pressed on touch (`bg="primary press:primary-pressed"`) is
// web's `hover:` fill, so a pointer gets it too: a `hover:` clause beside it.
// A press that scales its view (a QR code giving under the finger) is a
// touch response only.
test("every pressed fill also answers a pointer's hover", () => {
  const appDir = path.resolve(srcDir, "../app")
  const pressClause = /"([^"\n]*\bpress:[^"\n]*)"/gu
  const violations = [...sourceFiles(srcDir), ...sourceFiles(appDir)].flatMap(
    (file) =>
      readFileSync(file, "utf8")
        .split("\n")
        .flatMap((line, index) =>
          /\bscale=/u.test(line)
            ? []
            : [...line.matchAll(pressClause)]
                .filter((match) => !/\bhover:/u.test(match[1] ?? ""))
                .map(
                  (match) =>
                    `${path.relative(path.dirname(srcDir), file)}:${index + 1} ${match[0]}`
                )
        )
  )
  expect(violations).toEqual([])
})

/**
 * A transition naming its properties ("background-color fast, opacity
 * fast") once looked cheaper than `fast`, which covered a kit Button's height
 * too and so animated it on the JS driver (now patched away, see
 * `theme/animations.ts`). But Tamagui 3.0.18's React Native
 * driver animates a pressed state's keys through a path that ignores the
 * list while the render path honours it, and on a PAX A920Pro a keypad
 * key's pressed fill then stayed after any press held 100 ms or longer
 * (2026-11-17). Bisected to that one change on the device. The driver's
 * source is the same in 3.3.3.
 */
test("a transition names a preset, never a list of properties", () => {
  const appDir = path.resolve(srcDir, "../app")
  const propertyList = /\btransition\s*[:=]\s*\{?\s*["'][^"'\n]*,[^"'\n]*["']/u
  const violations = [...sourceFiles(srcDir), ...sourceFiles(appDir)].flatMap(
    (file) =>
      readFileSync(file, "utf8")
        .split("\n")
        .flatMap((line, index) =>
          propertyList.test(line)
            ? [`${path.relative(path.dirname(srcDir), file)}:${index + 1}`]
            : []
        )
  )
  expect(violations).toEqual([])
})

/**
 * A list row's pressed fill snaps on (design/0004): a transition gives every
 * row of a list an animated view, and on a PAX A920Pro that was 29 % of the
 * JS time scrolling the payments list.
 */
test("a list row's pressed fill has no transition", () => {
  const source = readFileSync(
    path.join(srcDir, "components/vertical-nav.tsx"),
    "utf8"
  )
  expect(source).toMatch(/pressFillClause\(rowFill\)/u)
  expect(source).not.toMatch(/\btransition[=:]/u)
})

/**
 * A choice card reads its text first and shows its radio at its end, where
 * Finito's rows keep their switches and chevrons (design/0019): the
 * `RadioGroupItem` is the last child of the `Field` its `FieldLabel` holds.
 */
test("a choice card's radio is the last thing in its field", () => {
  const violations = sourceFiles(srcDir).flatMap((file) =>
    [
      ...readFileSync(file, "utf8").matchAll(
        /<FieldLabel\b[\s\S]*?<\/FieldLabel>/gu
      ),
    ]
      .map((match) => match[0])
      .filter(
        (card) =>
          card.includes("<RadioGroupItem") &&
          !/<RadioGroupItem\b[^>]*\/>\s*<\/Field>/u.test(card)
      )
      .map(() => relativeToSrc(file))
  )
  expect(violations).toEqual([])
})

/**
 * A key a transition animates must stay in the style: when a `disabled`
 * variant's opacity leaves it, Tamagui's driver drops the native-driven
 * value and Fabric keeps the view faded (`useKitTransition`). On a PAX
 * A920Pro and an emulator, home's Pay stayed faded after an amount was
 * typed (v26.11.11).
 */
test("a styled frame that fades in a variant also sets its opacity at rest", () => {
  const violations = sourceFiles(srcDir).flatMap((file) =>
    [
      ...readFileSync(file, "utf8").matchAll(
        /= styled\([^\n]*\n[\s\S]*?\n\}\)/gu
      ),
    ]
      .map((match) => match[0])
      .filter(
        (frame) =>
          /\{\s*opacity:\s*0?\.\d/u.test(frame) &&
          !/^ {2}opacity: 1,$/mu.test(frame)
      )
      .map((frame) => `${relativeToSrc(file)}: ${frame.split("\n")[0]}`)
  )
  expect(violations).toEqual([])
})

/**
 * The kit's one border is its edge (design/0003): a `border-subtle` or
 * `border-control` rim `edgeWidth` wide, from `edge()` in `theme/tokens.ts`.
 * The other borders in `components/` are deliberate and listed: the radio's
 * 2-wide ring, which is the radio glyph (the ink or the gold when checked,
 * design/0005), a selected choice's 2-wide gold rim, and a vertical-nav
 * row's 3-wide state stripe. A border on a feature's own
 * element (the bill's dashed rule, its gold ring) is out of scope.
 */
const borderValues = (
  source: string,
  property: "Color" | "Width"
): ReadonlyArray<string> =>
  [
    ...source.matchAll(
      new RegExp(
        `\\bborder(?:Top|Right|Bottom|Left)?${property}\\s*[:=]\\s*\\{?([^,}\\n]+)`,
        "gu"
      )
    ),
  ].flatMap((match) => (match[1] === undefined ? [] : [match[1].trim()]))

test("a border in components/ is the kit's edge or a listed deliberate one", () => {
  const colors = new Set([
    "border-subtle",
    "border-control",
    "muted-foreground",
    "transparent",
    "radio-checked-ring",
    "primary",
  ])
  const widths: Readonly<Record<string, ReadonlySet<string>>> = {
    "components/ui/radio-group.tsx": new Set(["2"]),
    "components/vertical-nav.tsx": new Set(["3"]),
  }
  const violations = sourceFiles(path.join(srcDir, "components")).flatMap(
    (file) => {
      const source = readFileSync(file, "utf8")
      const name = relativeToSrc(file).split(path.sep).join("/")
      return [
        ...borderValues(source, "Color")
          .filter((value) => {
            const literals = [...value.matchAll(/"([^"]*)"/gu)].map(
              (match) => match[1] ?? ""
            )
            return (
              literals.length === 0 ||
              literals.some((literal) => !colors.has(literal))
            )
          })
          .map((value) => `${name} borderColor ${value}`),
        ...borderValues(source, "Width")
          .filter((value) => {
            const numbers = [...value.matchAll(/\b\d+(?:\.\d+)?\b/gu)]
              .map((match) => match[0])
              .filter((number) => number !== "0")
            return numbers.length === 0
              ? !/^0$|\bedgeWidth\b/u.test(value)
              : numbers.some((number) => !widths[name]?.has(number))
          })
          .map((value) => `${name} borderWidth ${value}`),
      ]
    }
  )
  expect(violations).toEqual([])
})

/**
 * A rule splitting a block reads no louder than the block's own rim
 * (design/0003): `Separator`, `DropdownMenuSeparator` through it, and
 * `FieldSeparator`'s line draw the block edge's tone, never web's
 * `border-color`.
 */
test("a rule draws the block edge's tone", () => {
  const separator = readFileSync(
    path.join(srcDir, "components/ui/separator.tsx"),
    "utf8"
  )
  const field = readFileSync(
    path.join(srcDir, "components/ui/field.tsx"),
    "utf8"
  )
  const fieldSeparator = field.slice(field.indexOf("function FieldSeparator"))
  expect(borderValues(separator, "Color")).toEqual(['"border-subtle"'])
  expect(fieldSeparator).toMatch(/h=\{1\} bg="border-subtle"/u)
  expect(`${separator}${fieldSeparator}`).not.toContain('"border-color"')
})

test("borderValues reads styled objects, props and conditional values", () => {
  const source = [
    'const Frame = styled(View, { borderWidth: 0, borderColor: "border-subtle" })',
    '<View borderLeftWidth={on ? 0 : 3} borderLeftColor={color ?? "transparent"} />',
    "<View borderTopWidth={edgeWidth} />",
  ].join("\n")
  expect(borderValues(source, "Width")).toEqual([
    "0",
    "on ? 0 : 3",
    "edgeWidth",
  ])
  expect(borderValues(source, "Color")).toEqual([
    '"border-subtle"',
    'color ?? "transparent"',
  ])
})

/** Each variant's style in a `styled()` frame's `variants.variant`, as source text. */
const variantStyles = (
  file: string,
  frame: string
): ReadonlyMap<string, string> => {
  const sourceFile = parseTsx(file, readFileSync(file, "utf8"))
  const call = sourceFile.statements
    .filter(ts.isVariableStatement)
    .flatMap((statement) => statement.declarationList.declarations)
    .find(
      (declaration) =>
        ts.isIdentifier(declaration.name) && declaration.name.text === frame
    )?.initializer
  const style =
    call !== undefined && ts.isCallExpression(call)
      ? call.arguments[1]
      : undefined
  // An object literal's property, seeing through `as const`.
  const property = (node: ts.Node | undefined, name: string) => {
    const object =
      node !== undefined && ts.isAsExpression(node) ? node.expression : node
    return object !== undefined && ts.isObjectLiteralExpression(object)
      ? object.properties
          .filter(ts.isPropertyAssignment)
          .find((entry) => entry.name.getText(sourceFile) === name)?.initializer
      : undefined
  }
  const variants = property(property(style, "variants"), "variant")
  if (variants === undefined || !ts.isObjectLiteralExpression(variants))
    throw new Error(`${frame} has no variant variants`)
  return new Map(
    variants.properties
      .filter(ts.isPropertyAssignment)
      .map((entry) => [
        entry.name.getText(sourceFile),
        entry.initializer.getText(sourceFile),
      ])
  )
}

/** Each variant as "edge" (the kit's), "none", or its style when it draws another border. */
const edged = (styles: ReadonlyMap<string, string>) =>
  [...styles].map(([name, style]) => [
    name,
    /^edge\("(?:block|control)"\)$|\.\.\.edge\("(?:block|control)"\)/u.test(
      style
    )
      ? "edge"
      : /\bborder|edge\(/u.test(style)
        ? style
        : "none",
  ])

test("quiet text buttons, outline icon buttons, badges and outline toggles take the control edge; secondary icon buttons, primary, ghost, destructive and link draw none", () => {
  // The keypad's keys and every header icon are ghost buttons: an edge
  // would turn the keypad into a grid of rings.
  const button = readFileSync(path.join(uiDir, "button.tsx"), "utf8")
  const edgedVariants = [
    ...(button.match(/const edgedVariants = \{([^}]*)\}/u)?.[1] ?? "").matchAll(
      /(\w+): (true|false)/gu
    ),
  ].map((match) => [match[1], match[2] === "true" ? "edge" : "none"])
  expect(edgedVariants).toEqual([
    ["default", "none"],
    ["outline", "edge"],
    ["secondary", "edge"],
    ["ghost", "none"],
    ["destructive", "none"],
    ["link", "none"],
  ])
  // A secondary icon button stands apart by its round fill; an outline one
  // takes the edge, or it reads as no button (design/0017).
  expect(button).toMatch(
    /edgedVariants\[variant\] &&\s*\(variant === "outline" \|\| !size\.startsWith\("icon"\)\)\s*\? edge\("control"\)/u
  )
  expect(
    edged(variantStyles(path.join(uiDir, "button.tsx"), "ButtonFrame"))
  ).toEqual(
    ["default", "outline", "secondary", "ghost", "destructive", "link"].map(
      (name) => [name, "none"]
    )
  )
  // Every outline toggle, a filter bar's chips too (design/0014).
  expect(readFileSync(path.join(uiDir, "toggle-group.tsx"), "utf8")).toMatch(
    /\{\.\.\.\(outline \? edge\("control"\) : \{\}\)\}/u
  )
  expect(
    edged(variantStyles(path.join(uiDir, "badge.tsx"), "BadgeFrame"))
  ).toEqual([
    ["default", "none"],
    ["secondary", "edge"],
    ["destructive", "none"],
    ["outline", "edge"],
    ["ghost", "none"],
    ["link", "none"],
  ])
  // The frame itself only clears a web `<button>`'s border.
  expect(button.match(/edge\("control"\)/gu)).toHaveLength(1)
  expect(borderValues(button, "Width")).toEqual(["0"])
})

test("a filter bar's chips sit on the card's fill and the selected one takes the ink, not the gold (design/0014)", () => {
  const source = readFileSync(path.join(uiDir, "toggle-group.tsx"), "utf8")
  expect(source).toMatch(
    /const chip = outline && !group\.vertical && !group\.joined/u
  )
  expect(source).toMatch(
    /chip: \{ rest: "card", pressed: "button-outline-pressed" \}/u
  )
  expect(source).toMatch(
    /"chip-selected": \{ rest: "foreground", pressed: "foreground" \}/u
  )
  expect(source).toMatch(/selected && chip\s*\? \{ color: "background" \}/u)
})

test("an alert takes the block edge, but for invert's solid fill", () => {
  expect(
    edged(variantStyles(path.join(uiDir, "alert.tsx"), "AlertFrame"))
  ).toEqual([
    ["default", "edge"],
    ["destructive", "edge"],
    ["info", "edge"],
    ["success", "edge"],
    ["warning", "edge"],
    ["invert", "none"],
  ])
  expect(readFileSync(path.join(uiDir, "alert.tsx"), "utf8")).not.toMatch(
    /edge\("control"\)/u
  )
})

test("the switch and a checked checkbox draw no edge, an unchecked one does", () => {
  const switchSource = readFileSync(path.join(uiDir, "switch.tsx"), "utf8")
  expect(switchSource).not.toMatch(/\bedge\(|borderColor/u)
  expect(borderValues(switchSource, "Width")).toEqual(["0"])
  expect(readFileSync(path.join(uiDir, "checkbox.tsx"), "utf8")).toMatch(
    /\(checked \? \{ borderWidth: 0 \} : edge\("control"\)\)/u
  )
})

const componentSource = (file: string) =>
  readFileSync(path.join(srcDir, "components", file), "utf8")

/**
 * A list's title heads it from above, as a `Section` heading, never as an
 * eyebrow inside its card (design/0005).
 */
test("a list's title is a section heading above its card", () => {
  for (const file of ["vertical-nav.tsx", "list-skeleton.tsx"]) {
    const source = componentSource(file)
    expect(source, file).toMatch(
      /<Section title=\{title\}[^>]*>\s*<VerticalNavShell/u
    )
    expect(source, file).not.toMatch(/<VerticalNavTitle/u)
  }
  const section = componentSource("section.tsx")
  expect(section).toMatch(/\{hasTitle \? \([\s\S]*\{children\}[\s\S]*footnote/u)
})

/**
 * The rows of one block are split by a hairline rule in the block edge's
 * tone, with none above the first row or under a group label (design/0005).
 */
test("the rows of a block are split by the block edge's rule", () => {
  const tokens = readFileSync(path.join(srcDir, "theme/tokens.ts"), "utf8")
  expect(tokens).toMatch(
    /rowRule = \(first: boolean\) =>\s*\(\{\s*borderTopWidth: first \? 0 : edgeWidth,\s*borderTopColor: "border-subtle",/u
  )
  expect(componentSource("vertical-nav.tsx")).toMatch(
    /\{\.\.\.groupStyle\}\s*\{\.\.\.rowRule\(first\)\}/u
  )
  expect(componentSource("vertical-nav.tsx")).toMatch(
    /<View \{\.\.\.rowRule\(index === 0\)\}>\s*<ListGroupLabel>/u
  )
  expect(componentSource("list-skeleton.tsx")).toMatch(
    /\{\.\.\.rowRule\(index === 0\)\}/u
  )
  expect(componentSource("settings-tile.tsx")).toMatch(
    /\{\.\.\.rowRule\(index === 0 \|\| isGroupLabel\(rows\[index - 1\]\)\)\}/u
  )
  // A settings list is one card, not tiles apart.
  expect(componentSource("settings-tile.tsx")).toMatch(
    /<VerticalNavShell testID=\{testID\}>/u
  )
})

/** A selected choice is ringed in gold over its edge (design/0005). */
test("a selected choice takes the gold rim", () => {
  expect(componentSource("ui/radio-group.tsx")).toMatch(
    /\{checked \? <ChoiceSelectedRim \/> : null\}/u
  )
  expect(componentSource("option-toggle-group.tsx")).toMatch(
    /\{selected \? <ChoiceSelectedRim \/> : null\}/u
  )
  const rim = componentSource("ui/radio-group.tsx").slice(
    componentSource("ui/radio-group.tsx").indexOf("function ChoiceSelectedRim")
  )
  expect(rim).toMatch(/borderWidth=\{2\}\s*borderColor="primary"/u)
  expect(rim).not.toMatch(/transition/u)
})

test("a Tabs choice sits on the raised thumb, not the menu's gold (design/0015)", () => {
  const tabs = componentSource("ui/tabs.tsx")
  expect(tabs).toMatch(/tone === "thumb" \? edge\("block"\)/u)
  expect(tabs).toMatch(
    /active: \{ true: \{ color: "color", fontWeight: fontWeight\.semibold \} \}/u
  )
  expect(tabs).toMatch(
    /name: "TabsList",[^}]*h: control\.md,\s*p: 3,\s*rounded: shape\.pill,/u
  )
  expect(tabs).toMatch(/rounded=\{shape\.pill\} tone="thumb"/u)
  expect(tabs).not.toMatch(/ListEdge/u)
})
