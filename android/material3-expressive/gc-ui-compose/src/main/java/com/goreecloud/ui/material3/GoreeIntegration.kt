package com.goreecloud.ui.material3

import androidx.compose.runtime.Immutable
import androidx.compose.ui.graphics.vector.ImageVector

/** How things stand between the app and one integration. */
enum class GoreeIntegrationState {
    /** In use, or built into the app. */
    Connected,
    /** It was set up, but does not work right now. */
    Attention,
    /** Its details are saved, and the person has not chosen to use it. */
    Saved,
    /** Nothing is set up, so nothing is sent. */
    Off
}

/** One line of what the person should know, such as "Last worked" and "Today, 7:02 AM". Never put a secret here. */
@Immutable
class GoreeIntegrationFact(val label: String, val value: String)

/** Something the person types in to connect. Nothing is filled in beforehand except what they saved themselves. */
@Immutable
class GoreeIntegrationField(
    /** The name under which the app gets the value. */
    val id: String,
    val label: String,
    /** Shows what belongs here. Never a real address or key. */
    val example: String = "",
    val help: String? = null,
    /** A password, token or key. It is hidden, and the whole page stays out of screenshots. */
    val secret: Boolean = false,
    /** What the person saved before. Not allowed for a secret. */
    val saved: String = ""
) {
    init {
        require(id.isNotBlank() && label.isNotBlank()) { "A field needs an id and a label" }
        require(!secret || saved.isEmpty()) { "A saved secret is never shown again" }
    }
}

/** What a test found. */
@Immutable
class GoreeIntegrationCheck(
    val good: Boolean,
    /** In two or three words, such as "Token refused". */
    val title: String,
    /** What it means and what to do. */
    val message: String,
    /** False for details that can never work. True for a missing connection, because they may be right. */
    val maySave: Boolean = good
)

/** How an app connects to something with details that the person types in. The app keeps them, encrypted. */
interface GoreeIntegrationConnection {
    val fields: List<GoreeIntegrationField>

    /** Tests [values], or what is saved when they are null. This is the only call that may contact the other side. */
    suspend fun test(values: Map<String, String>?): GoreeIntegrationCheck

    /** Saves the values and uses them. False means that nothing changed. */
    suspend fun save(values: Map<String, String>): Boolean

    /** Erases the details from this device. False means that nothing changed. */
    suspend fun remove(): Boolean
}

/** Something else that the person can do on the page of an integration, such as signing out. */
@Immutable
class GoreeIntegrationAction(val label: String, val onClick: () -> Unit)

/**
 * One thing that an app works with today, from GoreeCloud or from others. Leave out what is only planned.
 *
 * List the platform systems that apply to the app as [mandatory]. A mandatory one has no button to disconnect it, and
 * [about] says why the app needs it.
 */
@Immutable
class GoreeIntegration(
    /** Stays the same when the list changes. */
    val id: String,
    val name: String,
    val mandatory: Boolean,
    val state: GoreeIntegrationState,
    /** One short line for the list, such as "Signed in as alex" or "Off. Needs an API key". */
    val status: String,
    /** What it is for, in one or two sentences. */
    val about: String,
    /** A line icon on a 24-unit grid, drawn in the app's color. */
    val icon: ImageVector,
    /** Its own picture in its own colors. Shown once it is set up. */
    val logo: ImageVector? = null,
    /** Where it is, such as "identity.example.com". */
    val place: String? = null,
    val facts: List<GoreeIntegrationFact> = emptyList(),
    /** Where the data goes and how the details are kept. Shown before the person connects. */
    val privacy: String? = null,
    val connection: GoreeIntegrationConnection? = null,
    /** For one without typed details. With a [connection], its own test is used. */
    val test: (suspend () -> GoreeIntegrationCheck)? = null,
    /** Starts using one that is [GoreeIntegrationState.Saved]. False means that nothing changed. */
    val use: (suspend () -> Boolean)? = null,
    val action: GoreeIntegrationAction? = null
) {
    init {
        require(id.isNotBlank() && name.isNotBlank() && status.isNotBlank()) { "An integration needs an id, a name and a status" }
    }

    internal val tests: (suspend () -> GoreeIntegrationCheck)? get() = connection?.let { { it.test(null) } } ?: test

    internal val canDisconnect get() = connection != null && !mandatory && state != GoreeIntegrationState.Off

    /** What the screen shows after a test: a failed one turns "connected" into "needs attention". */
    internal fun shown(check: GoreeIntegrationCheck?): GoreeIntegrationState =
        if (state == GoreeIntegrationState.Connected && check?.good == false) GoreeIntegrationState.Attention else state
}

/** Every text of the page. Translate all of it together. */
@Immutable
data class GoreeIntegrationText(
    /** The name of this kind of device. */
    val device: String = "phone",
    val back: String = "Back",
    val title: String = "Integrations",
    /** %s is the name of the app. */
    val detail: String = "Everything %s works with today.",
    val thisDevice: String = "This $device",
    val mandatory: String = "Mandatory",
    val optional: String = "Optional",
    val footer: String = "Optional ones send nothing until you connect them.",
    /** %s says what is wrong, such as "Token refused". */
    val attention: String = "Needs attention. %s",
    val nowhereYet: String = "Nowhere yet",
    /** %s is the name of the integration. */
    val routeConnected: String = "This $device is connected to %s",
    val routeBroken: String = "The connection from this $device to %s does not work",
    val routeOff: String = "This $device is not connected to %s",
    val testAndConnect: String = "Test and connect",
    val test: String = "Test connection",
    val testAgain: String = "Test again",
    val testing: String = "Testing…",
    val saveUntested: String = "Save without a test",
    val change: String = "Enter new details",
    val use: String = "Use it",
    val disconnect: String = "Disconnect",
    /** %s is the name of the integration. */
    val disconnectTitle: String = "Disconnect %s?",
    val disconnectDetail: String = "Its details are erased from this $device. The rest of the app keeps working as before.",
    val disconnectElsewhere: String = "A token or key stays valid on the other side until you remove it there.",
    val keep: String = "Keep it",
    /** %s is the label of a field. */
    val show: String = "Show %s",
    val hide: String = "Hide %s",
    val notSaved: String = "This $device could not save the change. Try again."
)

/** The texts of the two AI connections in the list. The AI page itself uses [GoreeAiText]. */
@Immutable
data class GoreeAiIntegrationText(
    val serverAbout: String = "Optional. An AI that you run yourself.",
    val openRouterAbout: String = "Optional. Many AI models, with your own key. Some cost money.",
    val serverOff: String = "Off. Needs an address and a token",
    val openRouterOff: String = "Off. Needs an API key",
    val inUse: String = "In use",
    val saved: String = "Saved, not in use",
    val enterAgain: String = "Enter it again",
    val addressHelp: String = "Only encrypted addresses, starting with https.",
    val tokenHelp: String = "Your server makes one for each app.",
    val savedValue: String = "Saved and hidden",
    val works: String = "It works",
    val tokenRefused: String = "Token refused",
    val keyRefused: String = "Key refused",
    val wrongAddress: String = "Wrong address",
    val notTrusted: String = "Not trusted",
    val noConnection: String = "No connection",
    val tryLater: String = "Not tested"
)

private const val ADDRESS = "address"
private const val SECRET = "secret"

/**
 * A GoreeCloud AI server and OpenRouter for the list. They use the same saved details as [GoreeAiSettings], so nothing
 * is entered twice and both pages always agree. Call it while composing, so that the list follows every change.
 *
 * Set [hasAiFeature] to false in an app that does not use AI yet.
 */
fun goreeAiIntegrations(
    ai: GoreeAi,
    hasAiFeature: Boolean = true,
    text: GoreeAiIntegrationText = GoreeAiIntegrationText(),
    aiText: GoreeAiText = GoreeAiText()
): List<GoreeIntegration> = GoreeAiProvider.entries.map { provider ->
    val server = provider == GoreeAiProvider.GoreeCloudAi
    val state = ai.state
    val saved = provider in state.saved
    val host = state.serverAddress?.removePrefix("https://")
    val about = if (server) text.serverAbout else text.openRouterAbout
    GoreeIntegration(
        id = "ai-" + provider.name, name = if (server) aiText.server else aiText.openRouter, mandatory = false,
        state = when {
            state.chosen == provider -> GoreeIntegrationState.Connected
            saved -> GoreeIntegrationState.Saved
            else -> GoreeIntegrationState.Off
        },
        status = when {
            state.chosen == provider -> text.inUse
            saved -> text.saved
            state.mustEnterAgain -> text.enterAgain
            server -> text.serverOff
            else -> text.openRouterOff
        },
        about = if (hasAiFeature) about else about + " " + aiText.noFeatureYet,
        icon = if (server) IntegrationIcons.sparkles else IntegrationIcons.key,
        logo = if (server) IntegrationIcons.goreeCloudAi else null,
        place = if (server) host else "openrouter.ai".takeIf { saved },
        facts = if (!saved) emptyList() else listOfNotNull(
            state.serverAddress?.takeIf { server }?.let { GoreeIntegrationFact(aiText.address, it) },
            GoreeIntegrationFact(if (server) aiText.token else aiText.key, text.savedValue)
        ),
        privacy = (if (server) aiText.whereServer else aiText.whereOpenRouter) + " " + aiText.encrypted,
        connection = AiConnection(ai, provider, text, aiText),
        use = { ai.choose(provider) }
    )
}

private class AiConnection(
    private val ai: GoreeAi, private val provider: GoreeAiProvider, private val text: GoreeAiIntegrationText, private val aiText: GoreeAiText
) : GoreeIntegrationConnection {
    private val server = provider == GoreeAiProvider.GoreeCloudAi

    override val fields = listOfNotNull(
        GoreeIntegrationField(ADDRESS, aiText.address, aiText.addressHint, text.addressHelp, saved = ai.state.serverAddress.orEmpty()).takeIf { server },
        GoreeIntegrationField(SECRET, if (server) aiText.token else aiText.key, help = text.tokenHelp.takeIf { server }, secret = true)
    )

    override suspend fun test(values: Map<String, String>?): GoreeIntegrationCheck {
        val check = when {
            server && values == null -> ai.checkServer()
            server -> ai.checkServer(values!![ADDRESS].orEmpty(), values[SECRET].orEmpty())
            else -> ai.checkOpenRouter(values?.get(SECRET))
        }
        val verdict = aiVerdict(check, provider, aiText)
        val title = when (check) {
            null, GoreeAiCheck.NotGoreeCloudAi -> text.wrongAddress
            is GoreeAiCheck.Works -> text.works
            GoreeAiCheck.Refused -> if (server) text.tokenRefused else text.keyRefused
            GoreeAiCheck.ManagesAccount -> text.keyRefused
            GoreeAiCheck.NotTrusted -> text.notTrusted
            GoreeAiCheck.NoConnection -> text.noConnection
            GoreeAiCheck.TryLater -> text.tryLater
        }
        return GoreeIntegrationCheck(verdict.good, title, verdict.message, verdict.maySave)
    }

    // The person connects this one here, so it is also the one they choose.
    override suspend fun save(values: Map<String, String>): Boolean {
        val secret = values[SECRET].orEmpty()
        return (if (server) ai.saveServer(values[ADDRESS].orEmpty(), secret) else ai.saveOpenRouter(secret)) && ai.choose(provider)
    }

    override suspend fun remove() = ai.remove(provider)
}

/** GoreeCloud UI itself: it applies to every app with a screen, is built in and contacts nobody. */
fun goreeUiIntegration(
    status: String = "Built in, sends nothing",
    about: String = "Mandatory. It draws the buttons, menus and icons of this app. It is part of the app and contacts nobody."
) = GoreeIntegration(
    id = "goreecloud-ui", name = "GoreeCloud UI", mandatory = true, state = GoreeIntegrationState.Connected, status = status,
    about = about, icon = IntegrationIcons.window, logo = IntegrationIcons.goreeCloudUi
)
