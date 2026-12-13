package fit.finito.nexgoprinter

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.Typeface
import android.os.Build
import android.util.Base64
import android.util.Log
import com.nexgo.oaf.apiv3.APIProxy
import com.nexgo.oaf.apiv3.SdkResult
import com.nexgo.oaf.apiv3.device.printer.AlignEnum
import com.nexgo.oaf.apiv3.device.printer.GrayLevelEnum
import com.nexgo.oaf.apiv3.device.printer.LineOptionEntity
import com.nexgo.oaf.apiv3.device.printer.OnPrintListener
import com.nexgo.oaf.apiv3.device.printer.Printer
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

// Checked on an N92 on 2026-12-13: receipts are space-padded to 32 monospace columns on
// 384 dots, and MONOSPACE advances 0.6 em, so 12 dots a character at size 20.
private const val FONT_SIZE = 20
private val GRAY_LEVEL = GrayLevelEnum.LEVEL_2
private const val TEAR_OFF_FEED_PX = 96

private const val RECEIPT_LINE_WIDTH = 32
private const val PRINT_TIMEOUT_MILLIS = 30_000L

private fun printerError(code: String, message: String) = CodedException(code, message, null)

private fun printFailure(code: Int) = when (code) {
  SdkResult.Printer_PaperLack -> printerError("OUT_OF_PAPER", "The printer is out of paper")
  SdkResult.Printer_TooHot -> printerError("OVERHEATED", "The printer is too hot")
  SdkResult.Printer_Busy -> printerError("BUSY", "The printer is busy")
  else -> printerError("WRITE_FAILED", "The printer failed with code $code")
}

private fun requireSuccess(code: Int) {
  if (code != SdkResult.Success) throw printFailure(code)
}

/**
 * The NEXGO N92's built-in printer, through the NEXGO SmartPOS SDK. The SDK
 * binds to a system library only NEXGO's firmware has, so it is touched only
 * on a NEXGO and always behind a catch of Throwable.
 */
class FinitoNexgoPrinterModule : Module() {
  private val printQueue = Executors.newSingleThreadExecutor()

  private val context: Context
    get() = appContext.reactContext?.applicationContext ?: throw Exceptions.ReactContextLost()

  // Not cached when it throws, so a failed start is tried again next time.
  private val printer: Printer by lazy { APIProxy.getDeviceEngine(context).printer }

  override fun definition() = ModuleDefinition {
    Name("FinitoNexgoPrinter")

    Function("isAvailable") {
      isNexgo() &&
        try {
          printer.initPrinter() == SdkResult.Success
        } catch (throwable: Throwable) {
          Log.w("FinitoNexgoPrinter", "The NEXGO printer is not available", throwable)
          false
        }
    }

    AsyncFunction("print") { rowsJson: String, promise: Promise ->
      printQueue.execute {
        try {
          if (!isNexgo()) throw printerError("UNSUPPORTED", "This device has no NEXGO printer")
          requireSuccess(print(JSONObject(rowsJson).getJSONArray("rows")))
          promise.resolve(null)
        } catch (exception: CodedException) {
          promise.reject(exception)
        } catch (error: LinkageError) {
          promise.reject(printerError("UNSUPPORTED", "The NEXGO SDK is not available"))
        } catch (throwable: Throwable) {
          promise.reject(printerError("WRITE_FAILED", throwable.message ?: "Printing failed"))
        }
      }
    }

    OnDestroy {
      printQueue.shutdownNow()
    }
  }

  private fun isNexgo() = Build.MANUFACTURER.equals("NEXGO", ignoreCase = true)

  /** Prints the rows and waits for the printer's answer, so prints never overlap. */
  private fun print(rows: JSONArray): Int {
    requireSuccess(printer.initPrinter())
    printer.setTypeface(Typeface.MONOSPACE)
    printer.setGray(GRAY_LEVEL)
    for (index in 0 until rows.length()) {
      val row = rows.getJSONObject(index)
      when (val type = row.getString("type")) {
        "text" -> {
          val large = row.optString("size") == "large"
          appendText(row.getString("text"), align(row.optString("align")), row.optBoolean("emphasis") || large, large)
        }
        "separator" -> appendText("-".repeat(RECEIPT_LINE_WIDTH), AlignEnum.LEFT, false, false)
        "image" -> requireSuccess(
          printer.appendImage(
            rasterBitmap(row.getInt("width"), row.getInt("height"), Base64.decode(row.getString("dots"), Base64.DEFAULT)),
            AlignEnum.CENTER
          )
        )
        else -> throw IllegalArgumentException("Unknown print row type $type")
      }
    }
    printer.feedPaper(TEAR_OFF_FEED_PX)

    val answered = CountDownLatch(1)
    var result = SdkResult.Success
    requireSuccess(
      printer.startPrint(
        true,
        OnPrintListener { code ->
          result = code
          answered.countDown()
        }
      )
    )
    if (!answered.await(PRINT_TIMEOUT_MILLIS, TimeUnit.MILLISECONDS)) {
      throw printerError("NO_ANSWER", "The printer did not answer")
    }
    return result
  }

  private fun appendText(text: String, align: AlignEnum, bold: Boolean, tall: Boolean) {
    val options = LineOptionEntity().apply {
      isBold = bold
      isZoomY = tall
    }
    requireSuccess(printer.appendPrnStr(text, FONT_SIZE, align, options))
  }

  private fun align(name: String) = when (name) {
    "center" -> AlignEnum.CENTER
    "right" -> AlignEnum.RIGHT
    else -> AlignEnum.LEFT
  }

  /** 1 bit a dot, rows of ceil(width / 8) bytes, the leftmost dot in the high bit, 1 black. */
  private fun rasterBitmap(width: Int, height: Int, dots: ByteArray): Bitmap {
    val rowBytes = (width + 7) / 8
    require(width > 0 && height > 0 && dots.size >= rowBytes * height) { "The image's dots do not fill ${width}x$height" }
    val pixels = IntArray(width * height) { index ->
      val x = index % width
      val byte = dots[(index / width) * rowBytes + x / 8].toInt()
      if (byte and (0x80 ushr (x % 8)) != 0) Color.BLACK else Color.WHITE
    }
    return Bitmap.createBitmap(pixels, width, height, Bitmap.Config.ARGB_8888)
  }
}
