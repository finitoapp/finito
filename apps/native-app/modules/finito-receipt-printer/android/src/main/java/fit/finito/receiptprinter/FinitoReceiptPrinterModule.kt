package fit.finito.receiptprinter

import android.Manifest
import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothClass
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothSocket
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.os.Build
import android.provider.Settings
import android.util.Base64
import expo.modules.interfaces.permissions.Permissions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.IOException
import java.util.UUID
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

private val SERIAL_PORT_PROFILE = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB")
private const val CONNECT_TIMEOUT_MILLIS = 15_000L
private const val FALLBACK_RFCOMM_CHANNEL = 1
private const val IMAGING_PRINTER_BIT = 0x80
private const val DRAIN_BASE_MILLIS = 500L
private const val DRAIN_BYTES_PER_MILLI = 10
private const val PAIRED_DEVICES_CHANGE = "onPairedDevicesChange"

private fun printerError(code: String, message: String) = CodedException(code, message, null)

@SuppressLint("MissingPermission")
class FinitoReceiptPrinterModule : Module() {
  private val printQueue = Executors.newSingleThreadExecutor()
  private val watchdog = Executors.newSingleThreadScheduledExecutor()

  private val pairingChanges = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
      sendEvent(PAIRED_DEVICES_CHANGE)
    }
  }

  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("FinitoReceiptPrinter")

    Events(PAIRED_DEVICES_CHANGE)

    OnStartObserving(PAIRED_DEVICES_CHANGE) {
      val bondChanges = IntentFilter(BluetoothDevice.ACTION_BOND_STATE_CHANGED)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        context.registerReceiver(pairingChanges, bondChanges, Context.RECEIVER_NOT_EXPORTED)
      } else {
        context.registerReceiver(pairingChanges, bondChanges)
      }
    }

    OnStopObserving(PAIRED_DEVICES_CHANGE) {
      context.unregisterReceiver(pairingChanges)
    }

    AsyncFunction("requestPermission") { promise: Promise ->
      if (hasConnectPermission()) {
        promise.resolve(mapOf("granted" to true))
      } else {
        Permissions.askForPermissionsWithPermissionsManager(
          appContext.permissions ?: throw Exceptions.PermissionsModuleNotFound(),
          promise,
          Manifest.permission.BLUETOOTH_CONNECT
        )
      }
    }

    Function("listPairedDevices") {
      guarded {
        bondedDevices().map { device ->
          mapOf(
            "name" to (device.name ?: ""),
            "address" to device.address,
            "isPrinter" to isPrinter(device)
          )
        }
      }
    }

    AsyncFunction("print") { address: String, base64: String, promise: Promise ->
      val bytes = Base64.decode(base64, Base64.DEFAULT)
      printQueue.execute {
        try {
          guarded { send(address, bytes) }
          promise.resolve(null)
        } catch (exception: CodedException) {
          promise.reject(exception)
        } catch (exception: Exception) {
          promise.reject(printerError("WRITE_FAILED", exception.message ?: "Printing failed"))
        }
      }
    }

    Function("openBluetoothSettings") {
      context.startActivity(
        Intent(Settings.ACTION_BLUETOOTH_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      )
    }

    OnDestroy {
      printQueue.shutdownNow()
      watchdog.shutdownNow()
    }
  }

  private fun <T> guarded(block: () -> T): T =
    try {
      block()
    } catch (exception: SecurityException) {
      throw printerError("PERMISSION_DENIED", "Finito may not use Bluetooth")
    }

  private fun hasConnectPermission(): Boolean =
    Build.VERSION.SDK_INT < Build.VERSION_CODES.S ||
      context.checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) ==
      PackageManager.PERMISSION_GRANTED

  private fun enabledAdapter(): BluetoothAdapter {
    if (!hasConnectPermission()) throw printerError("PERMISSION_DENIED", "Finito may not use Bluetooth")
    val adapter = context.getSystemService(BluetoothManager::class.java)?.adapter
    if (adapter == null || !adapter.isEnabled) throw printerError("BLUETOOTH_OFF", "Bluetooth is off")
    return adapter
  }

  private fun bondedDevices(): Set<BluetoothDevice> = enabledAdapter().bondedDevices ?: emptySet()

  private fun isPrinter(device: BluetoothDevice): Boolean {
    val bluetoothClass = device.bluetoothClass ?: return false
    return bluetoothClass.majorDeviceClass == BluetoothClass.Device.Major.IMAGING &&
      (bluetoothClass.deviceClass and IMAGING_PRINTER_BIT) != 0
  }

  private fun send(address: String, bytes: ByteArray) {
    val printer = bondedDevices().firstOrNull { it.address == address }
      ?: throw printerError("NOT_PAIRED", "The printer is no longer paired")
    val socket = connect(printer)
    try {
      socket.outputStream.write(bytes)
      socket.outputStream.flush()
      Thread.sleep(DRAIN_BASE_MILLIS + bytes.size / DRAIN_BYTES_PER_MILLI)
    } catch (exception: IOException) {
      throw printerError("WRITE_FAILED", "The printer stopped taking the print")
    } finally {
      closeQuietly(socket)
    }
  }

  private fun connect(printer: BluetoothDevice): BluetoothSocket {
    val deadline = System.currentTimeMillis() + CONNECT_TIMEOUT_MILLIS
    return try {
      connectBefore(printer.createRfcommSocketToServiceRecord(SERIAL_PORT_PROFILE), deadline)
    } catch (byProfile: IOException) {
      try {
        connectBefore(rfcommChannel(printer, FALLBACK_RFCOMM_CHANNEL), deadline)
      } catch (byChannel: Exception) {
        throw printerError("NO_ANSWER", "The printer did not answer")
      }
    }
  }

  private fun connectBefore(socket: BluetoothSocket, deadline: Long): BluetoothSocket {
    val remaining = deadline - System.currentTimeMillis()
    if (remaining <= 0) {
      closeQuietly(socket)
      throw IOException("The printer did not answer in time")
    }
    val cancel = watchdog.schedule({ closeQuietly(socket) }, remaining, TimeUnit.MILLISECONDS)
    try {
      socket.connect()
      return socket
    } catch (exception: IOException) {
      closeQuietly(socket)
      throw exception
    } finally {
      cancel.cancel(false)
    }
  }

  private fun rfcommChannel(printer: BluetoothDevice, channel: Int): BluetoothSocket =
    printer.javaClass
      .getMethod("createRfcommSocket", Int::class.javaPrimitiveType)
      .invoke(printer, channel) as BluetoothSocket

  private fun closeQuietly(socket: BluetoothSocket) {
    try {
      socket.close()
    } catch (ignored: IOException) {
    }
  }
}
