import "./src/platform/native-portal"
// Loads Tamagui right after its portal setup. Loaded later, through the
// app's modules, the kit's sheets and dialogs opened invisible on a device
// (open, closed by the back button, drawn nowhere); why is not understood.
import "tamagui"
import "./src/platform/polyfills"
import "./src/platform/evolu-polyfills"
import "./src/platform/native-crypto"
import "./src/platform/web-styles"
import "./src/platform/dev-document-title"
import "./src/e2e/e2e-setup"
import "expo-router/entry"
