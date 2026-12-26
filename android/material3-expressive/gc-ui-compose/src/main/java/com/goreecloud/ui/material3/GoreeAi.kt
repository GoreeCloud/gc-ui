package com.goreecloud.ui.material3

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.AtomicFile
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.DataInputStream
import java.io.DataOutputStream
import java.io.File
import java.io.IOException
import java.io.InputStream
import java.net.HttpURLConnection
import java.net.URI
import java.net.URL
import java.security.GeneralSecurityException
import java.security.KeyStore
import java.security.UnrecoverableKeyException
import javax.crypto.AEADBadTagException
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import javax.net.ssl.SSLHandshakeException
import javax.net.ssl.SSLPeerUnverifiedException
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.json.JSONException
import org.json.JSONObject

/** Where the person's AI runs. */
enum class GoreeAiProvider { GoreeCloudAi, OpenRouter }

/** What the settings screen may show. It never holds a key or token. */
@Immutable
class GoreeAiState internal constructor(
    /** The one AI in use. Null means that AI is off. */
    val chosen: GoreeAiProvider? = null,
    val saved: Set<GoreeAiProvider> = emptySet(),
    val serverAddress: String? = null,
    /** The saved details can no longer be opened, for example after moving to a new phone. Ask for them again. */
    val mustEnterAgain: Boolean = false
)

/**
 * Everything needed for one request to the AI in use. Never show, log or store [secret].
 *
 * Requests work the same for both: send them to [address] plus "/chat/completions", with the secret as a bearer token.
 */
class GoreeAiAccess internal constructor(val provider: GoreeAiProvider, val address: String, val secret: String) {
    override fun toString() = "GoreeAiAccess($provider)"
}

/** The result of testing an OpenRouter key or a GoreeCloud AI server. */
sealed interface GoreeAiCheck {
    /** [dollarsLeft] is what an OpenRouter key's own spending limit still allows. Null means no limit, or a server. */
    class Works internal constructor(val dollarsLeft: Double?) : GoreeAiCheck
    data object Refused : GoreeAiCheck
    /** This key manages the person's OpenRouter account. An app must not hold it. */
    data object ManagesAccount : GoreeAiCheck
    data object NoConnection : GoreeAiCheck
    /** This device does not trust the server's certificate, so nothing was sent. */
    data object NotTrusted : GoreeAiCheck
    /** Something answered at this address, but it is not a GoreeCloud AI server that this app understands. */
    data object NotGoreeCloudAi : GoreeAiCheck
    /** The service answered, but not about the key. Trying again later may help. */
    data object TryLater : GoreeAiCheck
}

/**
 * The person's own AI: a GoreeCloud AI server or an OpenRouter key. Open it once and share it across the app.
 *
 * - AI is off until the person connects one. Nothing is preset.
 * - Only the person changes which one is in use. A failure or a removal never switches to the other.
 * - Keys and tokens are encrypted with a key that cannot leave the device, and are kept out of backups.
 */
@Stable
class GoreeAi internal constructor(
    private val vault: AiVault,
    private val io: CoroutineDispatcher = Dispatchers.IO,
    private val ask: (address: String, key: String, read: (Int, String?) -> GoreeAiCheck) -> GoreeAiCheck = ::askAboutKey
) {
    var state by mutableStateOf(GoreeAiState())
        private set

    private val lock = Mutex()

    /** Saves or replaces the key. It is used at once only if nothing was saved before. False means nothing changed. */
    suspend fun saveOpenRouter(key: String): Boolean {
        val secret = aiSecret(key) ?: return false
        return change { it.withOpenRouter(secret) }
    }

    /** Like [saveOpenRouter], for a server. The address needs HTTPS, except on this device itself. */
    suspend fun saveServer(address: String, token: String): Boolean {
        val place = aiServerAddress(address) ?: return false
        val secret = aiSecret(token) ?: return false
        return change { it.withServer(place, secret) }
    }

    /** Null turns AI off and keeps what is saved. */
    suspend fun choose(provider: GoreeAiProvider?): Boolean = change { it.choosing(provider) }

    /** Removing the one in use turns AI off. */
    suspend fun remove(provider: GoreeAiProvider): Boolean = change { it.without(provider) }

    /**
     * Gives [other], such as a new account, the same connections and the same choice, in place of what it had. The app
     * never sees the secrets. Only do this when the person asked for it. False means nothing changed.
     */
    suspend fun copyTo(other: GoreeAi): Boolean {
        val saved = lock.withLock { withContext(io) { attempt { read() } } } ?: return false
        return other === this || other.change { saved }
    }

    /** Ask for this just before each request and do not keep it. Null means that AI is off, so send nothing. */
    suspend fun access(): GoreeAiAccess? = lock.withLock { withContext(io) { attempt { read()?.access() } } }

    /** Tests a key by asking OpenRouter about it, which costs nothing. Without a [key], it tests the saved one. */
    suspend fun checkOpenRouter(key: String? = null): GoreeAiCheck {
        val secret = if (key != null) aiSecret(key)
            else lock.withLock { withContext(io) { attempt { read()?.openRouterKey } } }
        return if (secret == null) GoreeAiCheck.Refused
            else withContext(io) { ask(OPENROUTER_ADDRESS, secret, ::openRouterCheck) }
    }

    /** Tests a server by asking it about the token. Null means that the address is not one [saveServer] accepts. */
    suspend fun checkServer(address: String, token: String): GoreeAiCheck? {
        val place = aiServerAddress(address) ?: return null
        val secret = aiSecret(token) ?: return GoreeAiCheck.Refused
        return withContext(io) { ask(place + SERVER_PATH, secret, ::serverCheck) }
    }

    /** Tests the saved server. Null means that none is saved. */
    suspend fun checkServer(): GoreeAiCheck? {
        val saved = lock.withLock { withContext(io) { attempt { read() } } }
        return checkServer(saved?.serverAddress ?: return null, saved.serverToken ?: return null)
    }

    internal suspend fun load() = lock.withLock {
        val found = withContext(io) { attempt { read()?.state() ?: GoreeAiState(mustEnterAgain = true) } }
        if (found != null) state = found
    }

    // Finishes even if the person leaves the screen, so the screen and the saved details always agree.
    private suspend fun change(edit: (AiConnections) -> AiConnections?): Boolean = withContext(NonCancellable) {
        lock.withLock {
            val next = withContext(io) {
                attempt { edit(read() ?: AiConnections())?.also { if (it.isEmpty) vault.clear() else vault.write(it.toBytes()) } }
            }
            if (next != null) state = next.state()
            next != null
        }
    }

    /** Null when the saved details are lost for good. */
    private fun read(): AiConnections? = try {
        vault.read()?.let(AiConnections::from) ?: AiConnections()
    } catch (_: AiVaultLost) {
        null
    }

    /** A device problem that may pass, such as full storage, leaves everything as it was. */
    private inline fun <T> attempt(action: () -> T?): T? = try {
        action()
    } catch (_: IOException) {
        null
    } catch (_: GeneralSecurityException) {
        null
    } catch (_: java.security.ProviderException) {
        null
    }

    companion object {
        const val OPENROUTER_ADDRESS = "https://openrouter.ai/api/v1"

        suspend fun open(context: Context): GoreeAi =
            GoreeAi(KeystoreAiVault(context.applicationContext)).also { it.load() }

        /**
         * For an app where one person switches between several accounts. Each [account] has its own file and its own
         * encryption key, so removing the details of one never locks those of another. The app picks the name and keeps
         * it: 1 to 64 lowercase letters and digits. Without one, use the other [open].
         */
        suspend fun open(context: Context, account: String): GoreeAi =
            GoreeAi(KeystoreAiVault(context.applicationContext, aiVaultName(account))).also { it.load() }
    }
}

/** The saved details and the rules for changing them. */
internal class AiConnections(
    val chosen: GoreeAiProvider? = null,
    val openRouterKey: String? = null,
    val serverAddress: String? = null,
    val serverToken: String? = null
) {
    private val saved = buildSet {
        if (serverAddress != null) add(GoreeAiProvider.GoreeCloudAi)
        if (openRouterKey != null) add(GoreeAiProvider.OpenRouter)
    }
    val isEmpty get() = saved.isEmpty()

    fun state() = GoreeAiState(chosen, saved, serverAddress)

    fun access() = when (chosen) {
        GoreeAiProvider.GoreeCloudAi -> GoreeAiAccess(chosen, serverAddress!! + SERVER_PATH, serverToken!!)
        GoreeAiProvider.OpenRouter -> GoreeAiAccess(chosen, GoreeAi.OPENROUTER_ADDRESS, openRouterKey!!)
        null -> null
    }

    // The first connection is used at once. Later ones wait for the person to choose them.
    fun withOpenRouter(key: String) =
        AiConnections(if (isEmpty) GoreeAiProvider.OpenRouter else chosen, key, serverAddress, serverToken)

    fun withServer(address: String, token: String) =
        AiConnections(if (isEmpty) GoreeAiProvider.GoreeCloudAi else chosen, openRouterKey, address, token)

    /** Null when that one is not saved. */
    fun choosing(provider: GoreeAiProvider?) =
        if (provider != null && provider !in saved) null
        else AiConnections(provider, openRouterKey, serverAddress, serverToken)

    fun without(provider: GoreeAiProvider): AiConnections {
        val left = chosen.takeIf { it != provider }
        return when (provider) {
            GoreeAiProvider.GoreeCloudAi -> AiConnections(left, openRouterKey)
            GoreeAiProvider.OpenRouter -> AiConnections(left, null, serverAddress, serverToken)
        }
    }

    fun toBytes(): ByteArray = ByteArrayOutputStream().also { bytes ->
        DataOutputStream(bytes).run {
            writeByte(FORMAT)
            for (value in listOf(chosen?.name, openRouterKey, serverAddress, serverToken)) writeUTF(value.orEmpty())
        }
    }.toByteArray()

    companion object {
        private const val FORMAT = 1

        /** Anything unexpected counts as lost, so a damaged value can never pick a server or key. */
        fun from(bytes: ByteArray): AiConnections = try {
            DataInputStream(ByteArrayInputStream(bytes)).run {
                if (readUnsignedByte() != FORMAT) throw AiVaultLost()
                val (chosen, key, address, token) = List(4) { readUTF().ifEmpty { null } }
                val whole = AiConnections(chosen?.let(GoreeAiProvider::valueOf), key, address, token)
                val valid = available() == 0 && (address == null) == (token == null) &&
                    (whole.chosen == null || whole.chosen in whole.saved) &&
                    (address == null || aiServerAddress(address) == address)
                if (valid) whole else throw AiVaultLost()
            }
        } catch (_: IOException) {
            throw AiVaultLost()
        } catch (_: IllegalArgumentException) {
            throw AiVaultLost()
        }
    }
}

/** A key or token goes into a request header, so only plain visible characters are accepted. */
internal fun aiSecret(typed: String): String? =
    typed.trim().takeIf { it.length in 8..1024 && it.all { c -> c in '!'..'~' } }

private const val SERVER_PATH = "/v1"

/** The address in one standard form, or null when it is not a safe server address. */
internal fun aiServerAddress(typed: String): String? {
    val uri = try { URI(typed.trim()) } catch (_: java.net.URISyntaxException) { return null }
    val scheme = uri.scheme?.lowercase()
    val host = uri.host?.lowercase() ?: return null
    val thisDevice = host == "localhost" || host == "127.0.0.1" || host == "[::1]"
    if (scheme != "https" && !(scheme == "http" && thisDevice)) return null
    if (uri.rawUserInfo != null || uri.rawQuery != null || uri.rawFragment != null) return null
    if (uri.port == 0 || uri.port > 65535 || typed.length > 2048) return null
    val port = if (uri.port == -1) "" else ":${uri.port}"
    return "$scheme://$host$port${uri.normalize().rawPath.orEmpty().trimEnd('/').removeSuffix(SERVER_PATH)}"
}

private const val LONGEST_ANSWER = 64 * 1024

private fun askAboutKey(address: String, key: String, read: (Int, String?) -> GoreeAiCheck): GoreeAiCheck = try {
    val connection = URL("$address/key").openConnection() as HttpURLConnection
    try {
        connection.instanceFollowRedirects = false // The key must never follow a redirect to another place.
        connection.useCaches = false
        connection.connectTimeout = 10_000
        connection.readTimeout = 15_000
        connection.setRequestProperty("Authorization", "Bearer $key")
        connection.setRequestProperty("Accept", "application/json")
        val status = connection.responseCode
        read(status, if (status == 200) connection.inputStream.use { it.readAtMost(LONGEST_ANSWER) } else null)
    } finally {
        connection.disconnect()
    }
} catch (_: SSLHandshakeException) {
    GoreeAiCheck.NotTrusted
} catch (_: SSLPeerUnverifiedException) {
    GoreeAiCheck.NotTrusted
} catch (_: IOException) {
    GoreeAiCheck.NoConnection
} catch (_: SecurityException) {
    GoreeAiCheck.NoConnection // The app has no permission to use the internet.
}

internal fun InputStream.readAtMost(limit: Int): String? {
    val bytes = ByteArrayOutputStream()
    val part = ByteArray(4096)
    while (true) {
        val count = read(part)
        if (count < 0) return bytes.toString("UTF-8")
        if (bytes.size() + count > limit) return null
        bytes.write(part, 0, count)
    }
}

internal fun openRouterCheck(status: Int, answer: String?): GoreeAiCheck {
    if (status == 401 || status == 403) return GoreeAiCheck.Refused
    if (status != 200 || answer == null) return GoreeAiCheck.TryLater
    return try {
        val key = JSONObject(answer).getJSONObject("data")
        if (key.optBoolean("is_management_key") || key.optBoolean("is_provisioning_key")) GoreeAiCheck.ManagesAccount
        else if (!key.has("limit_remaining")) GoreeAiCheck.TryLater
        else if (key.isNull("limit_remaining")) GoreeAiCheck.Works(null)
        else GoreeAiCheck.Works(key.getDouble("limit_remaining").coerceAtLeast(0.0))
    } catch (_: JSONException) {
        GoreeAiCheck.TryLater
    }
}

/** The GoreeCloud AI repository describes what a server answers, in docs/SERVER.md. */
internal fun serverCheck(status: Int, answer: String?): GoreeAiCheck {
    if (status == 401 || status == 403) return GoreeAiCheck.Refused
    if (status == 429 || status >= 500) return GoreeAiCheck.TryLater
    if (status != 200 || answer == null) return GoreeAiCheck.NotGoreeCloudAi
    return try {
        val data = JSONObject(answer).getJSONObject("data")
        if (data.optString("service") == "goreecloud-ai" && data.optInt("api") == 1) GoreeAiCheck.Works(null)
        else GoreeAiCheck.NotGoreeCloudAi
    } catch (_: JSONException) {
        GoreeAiCheck.NotGoreeCloudAi
    }
}

/** The saved details exist but can never be opened again. */
internal class AiVaultLost : Exception()

internal interface AiVault {
    /** Null when nothing is saved. Throws [AiVaultLost] when it cannot be opened again. */
    fun read(): ByteArray?
    fun write(plain: ByteArray)
    fun clear()
}

/** The name becomes part of a file name, so nothing else is accepted. */
internal fun aiVaultName(account: String): String {
    require(account.length in 1..64 && account.all { it in 'a'..'z' || it in '0'..'9' }) { "Not a name for an account" }
    return "goree_ai.$account"
}

/** One encrypted file that Android leaves out of backups and moves to a new phone. */
internal class KeystoreAiVault(context: Context, name: String = "goree_ai") : AiVault {
    internal val path = File(context.noBackupFilesDir, name)
    internal val alias = "$name.v1"
    private val file = AtomicFile(path)

    override fun read(): ByteArray? {
        val stored = try { file.readFully() } catch (_: java.io.FileNotFoundException) { return null }
        if (stored.size <= IV_SIZE) throw AiVaultLost()
        val key = key() ?: throw AiVaultLost()
        return try {
            Cipher.getInstance(CIPHER).run {
                init(Cipher.DECRYPT_MODE, key, GCMParameterSpec(TAG_BITS, stored, 0, IV_SIZE))
                doFinal(stored, IV_SIZE, stored.size - IV_SIZE)
            }
        } catch (_: AEADBadTagException) {
            throw AiVaultLost()
        }
    }

    override fun write(plain: ByteArray) {
        val sealed = try {
            Cipher.getInstance(CIPHER).run {
                init(Cipher.ENCRYPT_MODE, key() ?: newKey())
                iv + doFinal(plain)
            }
        } finally {
            plain.fill(0)
        }
        val out = file.startWrite()
        try {
            out.write(sealed)
            file.finishWrite(out)
        } catch (problem: IOException) {
            file.failWrite(out)
            throw problem
        }
    }

    override fun clear() {
        file.delete()
        if (path.exists()) throw IOException("The saved AI details were not removed")
        store().deleteEntry(alias)
    }

    private fun store() = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }

    private fun key(): SecretKey? = try {
        store().getKey(alias, null) as? SecretKey
    } catch (_: UnrecoverableKeyException) {
        null
    }

    private fun newKey(): SecretKey = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore").run {
        init(
            KeyGenParameterSpec.Builder(alias, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build()
        )
        generateKey()
    }

    private companion object {
        const val CIPHER = "AES/GCM/NoPadding"
        const val IV_SIZE = 12
        const val TAG_BITS = 128
    }
}
