package fit.finito.nexgoprinter

import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * The module of a build without the NEXGO SDK, the one CI ships to Google
 * Play: the same name and functions as `src/nexgo`'s, so the JavaScript and
 * the runtime version of over-the-air updates are the same, and no printer.
 */
class FinitoNexgoPrinterModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("FinitoNexgoPrinter")

    Function("isAvailable") { false }

    AsyncFunction("print") { _: String, promise: Promise ->
      promise.reject(CodedException("UNSUPPORTED", "This build carries no NEXGO SDK", null))
    }
  }
}
