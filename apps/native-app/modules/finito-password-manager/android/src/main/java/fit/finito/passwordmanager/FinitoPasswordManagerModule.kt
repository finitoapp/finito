package fit.finito.passwordmanager

import android.content.pm.PackageManager
import android.os.Build
import androidx.credentials.CreatePasswordRequest
import androidx.credentials.CredentialManager
import androidx.credentials.GetCredentialRequest
import androidx.credentials.GetPasswordOption
import androidx.credentials.PasswordCredential
import androidx.credentials.exceptions.CreateCredentialCancellationException
import androidx.credentials.exceptions.CreateCredentialException
import androidx.credentials.exceptions.CreateCredentialNoCreateOptionException
import androidx.credentials.exceptions.CreateCredentialProviderConfigurationException
import androidx.credentials.exceptions.CreateCredentialUnsupportedException
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import com.google.android.gms.common.ConnectionResult
import com.google.android.gms.common.GoogleApiAvailabilityLight
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/**
 * Saves a password to the phone's password manager and reads one back
 * (account/0015), both through Android's Credential Manager, whose own sheet
 * asks the user. The password is the account's recovery phrase: it is never
 * logged, and no error carries it or the provider's message.
 */
class FinitoPasswordManagerModule : Module() {
  private val context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("FinitoPasswordManager")

    /**
     * Whether the device can have a password manager at all. One that is
     * there but switched off only shows when saving: `save` then answers
     * "unavailable".
     */
    Function("isAvailable") {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
        context.packageManager.hasSystemFeature(PackageManager.FEATURE_CREDENTIALS)
      } else {
        GoogleApiAvailabilityLight.getInstance()
          .isGooglePlayServicesAvailable(context) == ConnectionResult.SUCCESS
      }
    }

    // Answers "saved" only once the password manager confirmed it.
    AsyncFunction("save") Coroutine { username: String, password: String ->
      withContext(Dispatchers.Main) {
        val activity = appContext.throwingActivity
        try {
          CredentialManager.create(activity)
            .createCredential(activity, CreatePasswordRequest(username, password))
          "saved"
        } catch (_: CreateCredentialCancellationException) {
          "cancelled"
        } catch (_: CreateCredentialNoCreateOptionException) {
          "unavailable"
        } catch (_: CreateCredentialProviderConfigurationException) {
          "unavailable"
        } catch (_: CreateCredentialUnsupportedException) {
          "unavailable"
        } catch (_: CreateCredentialException) {
          "failed"
        }
      }
    }

    // The chosen password, null when the user closed the sheet; rejects when there is none.
    AsyncFunction("read") Coroutine { ->
      withContext(Dispatchers.Main) {
        val activity = appContext.throwingActivity
        try {
          val response = CredentialManager.create(activity)
            .getCredential(activity, GetCredentialRequest(listOf(GetPasswordOption())))
          (response.credential as? PasswordCredential)?.password
        } catch (_: GetCredentialCancellationException) {
          null
        } catch (_: GetCredentialException) {
          throw CodedException("NO_PASSWORD", "No password was read", null)
        }
      }
    }
  }
}
