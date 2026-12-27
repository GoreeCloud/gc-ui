// Report format, version 3, for Android. The rules and examples are shared with
// ../report.mjs. No Android class, network, storage or collection is used here.
//
// A valid report is only well formed. That is no proof that somebody read it,
// that it holds no secrets, or that it may be sent. Text is never markup.
package com.goreecloud.ui.support

/** A record is a Map with text keys, as a JSON reader gives it. Whole numbers are Int or Long. */
class SupportReport private constructor(
    val kind: String,
    val product: String?,
    val fields: Map<String, String>,
    val context: Map<String, String>,
    val device: Map<String, String>?,
    val steps: List<String>,
    val evidence: List<SupportEvidence>,
) {
    /** The exact text that is sent and stored, and whose checksum the receipt names. Send it as UTF-8. */
    val body: String = buildString {
        append("{\"schemaVersion\":").append(VERSION).append(",\"kind\":").quoted(kind).append(",\"product\":")
        if (product == null) append("null") else quoted(product)
        append(",\"fields\":").record(fields).append(",\"context\":").record(context).append(",\"device\":")
        if (device == null) append("null") else record(device)
        append(",\"steps\":[")
        steps.forEachIndexed { i, step -> if (i > 0) append(','); quoted(step) }
        append("],\"evidence\":[")
        evidence.forEachIndexed { i, item ->
            if (i > 0) append(',')
            append("{\"kind\":").quoted(item.kind).append(",\"type\":").quoted(item.type).append(",\"size\":").append(item.size)
            append(",\"sha256\":").quoted(item.sha256)
            if (item.label != null) append(",\"label\":").quoted(item.label)
            append('}')
        }
        append("]}")
    }

    init {
        need(body.toByteArray(Charsets.UTF_8).size <= MOST_BYTES, "The report is too long")
    }

    companion object {
        const val VERSION = 3
        const val MOST_BYTES = 65536
        private val KEYS = listOf("schemaVersion", "kind", "product", "fields", "context", "device", "steps", "evidence")

        /** Characters, not bytes. Only the description is required. */
        val fieldLimits = mapOf("summary" to 160, "description" to 8000, "reproduction" to 4000, "expected" to 2000, "observed" to 2000, "benefit" to 2000)
        val fieldsOf = mapOf(
            "bug-report" to listOf("summary", "description", "reproduction", "expected", "observed"),
            "help-request" to listOf("summary", "description"),
            "feature-request" to listOf("summary", "description", "benefit"),
            "feedback" to listOf("summary", "description"),
            "security-report" to listOf("summary", "description", "reproduction"),
        )

        /** Chosen by the person, never measured. The interface translates the codes. */
        val contextChoices = mapOf(
            "connection" to listOf("online", "offline", "unstable", "unknown"),
            "outcome" to listOf("failed", "incomplete", "unexpected", "unknown"),
            "recurrence" to listOf("once", "sometimes", "always", "unknown"),
        )

        /** Checks a report and brings its entries into the one right order. Throws IllegalArgumentException. */
        fun of(value: Any?): SupportReport {
            val given = record(value, KEYS, KEYS, "Report")
            need(whole(given["schemaVersion"]) == VERSION.toLong(), "Unknown version of the report format")
            val kind = given["kind"]
            val names = fieldsOf[kind] ?: throw IllegalArgumentException("Unknown kind of report")
            val product = given["product"]
            need(product == null || (product is String && NAME.matches(product)), "Unknown product name")
            val filled = record(given["fields"], names, listOf("description"), "Fields")
            val fields = names.filter { it in filled }.associateWith { text(filled[it], fieldLimits.getValue(it), it != "summary", it) }
            val chosen = record(given["context"], contextChoices.keys, emptyList(), "Context")
            val context = contextChoices.keys.filter { it in chosen }.associateWith { name ->
                val choice = chosen[name]
                need(choice is String && choice in contextChoices.getValue(name), "Unknown choice for $name")
                choice as String
            }
            // Names of actions from a fixed list in the app. Typed text can't look like this.
            val steps = list(given["steps"], 40, "Steps").map {
                need(it is String && NAME.matches(it), "A step has to be the name of an action")
                it as String
            }
            need(kind == "bug-report" || (context.isEmpty() && steps.isEmpty()), "Only a bug report has context and steps")
            return SupportReport(kind as String, product as String?, fields, context, device(given["device"]), steps, evidence(given["evidence"]))
        }

        private fun device(value: Any?): Map<String, String>? {
            if (value == null) return null
            val limits = mapOf("appVersion" to 40, "system" to 60)
            val given = record(value, limits.keys, emptyList(), "Device")
            need(given.isNotEmpty(), "Device is empty")
            return limits.keys.filter { it in given }.associateWith { text(given[it], limits.getValue(it), false, "Device") }
        }

        private fun evidence(value: Any?): List<SupportEvidence> {
            val out = list(value, 5, "Evidence").map { item ->
                val given = record(item, listOf("kind", "type", "size", "sha256", "label"), listOf("kind", "type", "size", "sha256"), "Evidence")
                val rule = SupportEvidence.rules[given["kind"]] ?: throw IllegalArgumentException("Unknown kind of evidence")
                need(given["type"] in rule.types, "This type of file is not accepted")
                val size = whole(given["size"])
                need(size != null && size in 1..rule.bytes, "The size of a file is not accepted")
                val sha256 = given["sha256"]
                need(sha256 is String && SHA256.matches(sha256), "Every file needs its own checksum")
                val label = if ("label" in given) text(given["label"], 200, false, "Description of a file") else null
                SupportEvidence(given["kind"] as String, given["type"] as String, size!!, sha256 as String, label)
            }
            need(out.map { it.sha256 }.toSet().size == out.size, "Every file needs its own checksum")
            need(out.groupBy { it.kind }.all { (kind, items) -> items.size <= SupportEvidence.rules.getValue(kind).most }, "Too many files of one kind")
            return out
        }
    }
}

/** A file that goes with the report. Its bytes are what the person saw, with hidden parts painted over. */
class SupportEvidence internal constructor(val kind: String, val type: String, val size: Long, val sha256: String, val label: String?) {
    class Rule internal constructor(val types: List<String>, val bytes: Long, val most: Int)
    companion object {
        val rules: Map<String, Rule> = mapOf(
            "picture" to Rule(listOf("image/png", "image/jpeg", "image/webp"), 10_000_000, 4),
            "log" to Rule(listOf("text/plain"), 100_000, 1),
        )
    }
}

class SupportReceipt private constructor(val requestId: String, val destinationId: String, val reference: String, val sha256: String, val receivedAt: String) {
    companion object {
        private val KEYS = listOf("requestId", "destinationId", "status", "reference", "sha256", "receivedAt")
        private val UNKNOWN_KEYS = listOf("requestId", "destinationId", "status")

        /** A receipt for exactly this request, destination and checksum. Everything else throws. */
        fun of(value: Any?, requestId: String, destinationId: String, sha256: String): SupportReceipt {
            val given = record(value, KEYS, KEYS, "Receipt")
            need(REQUEST.matches(requestId) && given["requestId"] == requestId, "The receipt is for another request")
            need(DESTINATION.matches(destinationId) && given["destinationId"] == destinationId, "The receipt comes from another destination")
            need(SHA256.matches(sha256) && given["sha256"] == sha256, "The receipt is for another report")
            need(given["status"] == "accepted", "The report was not accepted")
            val reference = given["reference"]
            val receivedAt = given["receivedAt"]
            need(reference is String && REFERENCE.matches(reference), "The receipt has no ticket number")
            need(receivedAt is String && MOMENT.matches(receivedAt), "The receipt has no time")
            return SupportReceipt(requestId, destinationId, reference as String, sha256, receivedAt as String)
        }

        /** "This request never arrived". It has to name both, so that an error page can't pass for it. */
        fun isUnknown(value: Any?, requestId: String, destinationId: String): Boolean = try {
            val given = record(value, UNKNOWN_KEYS, UNKNOWN_KEYS, "Answer")
            REQUEST.matches(requestId) && DESTINATION.matches(destinationId) &&
                given["requestId"] == requestId && given["destinationId"] == destinationId && given["status"] == "unknown"
        } catch (_: IllegalArgumentException) {
            false
        }
    }
}

private val NAME = Regex("[a-z][a-z0-9-]{0,39}")
private val REQUEST = Regex("[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}")
private val DESTINATION = Regex("[A-Za-z0-9][A-Za-z0-9_-]{0,79}")
private val REFERENCE = Regex("[A-Za-z0-9][A-Za-z0-9_-]{0,39}")
private val SHA256 = Regex("[0-9a-f]{64}")
private val MOMENT = Regex("[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\\.[0-9]{1,9})?Z")

private fun need(fine: Boolean, why: String) {
    if (!fine) throw IllegalArgumentException(why)
}

private fun record(value: Any?, allowed: Collection<String>, required: Collection<String>, what: String): Map<*, *> {
    need(value is Map<*, *>, "$what has to be a record")
    val given = (value as Map<*, *>).toMap()
    need(given.keys.all { it in allowed }, "$what has an unknown entry")
    need(given.keys.containsAll(required), "$what lacks an entry")
    return given
}

private fun list(value: Any?, most: Int, what: String): List<Any?> {
    need(value is List<*> && value.size <= most, "$what has to be a short list")
    return (value as List<*>).toList()
}

private fun whole(value: Any?): Long? = when (value) {
    is Int -> value.toLong()
    is Long -> value
    else -> null
}

/** Plain text that is the same in UTF-8 everywhere. Lines end with \n. Lengths are characters. */
private fun text(value: Any?, most: Int, lines: Boolean, what: String): String {
    need(value is String, "$what has to be text")
    val t = value as String
    var count = 0
    var i = 0
    while (i < t.length) {
        val c = t[i]
        need(c.code >= 32 || (lines && (c == '\n' || c == '\t')), "$what holds a control character")
        need(c.code < 127 || c.code > 159, "$what holds a control character")
        if (c.isSurrogate()) {
            need(c.isHighSurrogate() && i + 1 < t.length && t[i + 1].isLowSurrogate(), "$what holds half a character")
            i += 1
        }
        i += 1
        count += 1
    }
    need(t.any { !blank(it) }, "$what is empty")
    need(count <= most, "$what is too long")
    return t
}

/** The same characters that JavaScript's trim() takes away. Kotlin's own list differs. */
private fun blank(c: Char): Boolean = c in "\t\n\u000b\u000c\r \u00a0\u1680\u2028\u2029\u202f\u205f\u3000\ufeff" || c in '\u2000'..'\u200a'

private fun StringBuilder.record(values: Map<String, String>): StringBuilder {
    append('{')
    values.entries.forEachIndexed { i, (name, value) -> if (i > 0) append(','); quoted(name).append(':').quoted(value) }
    return append('}')
}

private fun StringBuilder.quoted(t: String): StringBuilder {
    append('"')
    for (c in t) when (c) {
        '"' -> append("\\\"")
        '\\' -> append("\\\\")
        '\n' -> append("\\n")
        '\t' -> append("\\t")
        else -> append(c)
    }
    return append('"')
}
