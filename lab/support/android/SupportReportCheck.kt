// Runs the shared examples against the Android version. Argument: examples.json
package com.goreecloud.ui.support

import java.io.File
import java.security.MessageDigest

/** Reads the examples only. Not for data from outside. */
private class Reader(private val s: String) {
    private var at = 0
    private fun skip() { while (at < s.length && s[at] in " \n\r\t") at++ }
    private fun eat(c: Char) { skip(); check(s[at] == c) { "expected $c at $at" }; at++ }
    fun value(): Any? {
        skip()
        return when (s[at]) {
            '{' -> { val out = linkedMapOf<String, Any?>(); at++; skip(); if (s[at] == '}') at++ else while (true) { skip(); val k = text(); eat(':'); out[k] = value(); skip(); if (s[at++] == '}') break }; out }
            '[' -> { val out = mutableListOf<Any?>(); at++; skip(); if (s[at] == ']') at++ else while (true) { out += value(); skip(); if (s[at++] == ']') break }; out }
            '"' -> text()
            'n' -> { at += 4; null }
            't' -> { at += 4; true }
            'f' -> { at += 5; false }
            else -> { val from = at; while (at < s.length && s[at] in "-+.eE0123456789") at++; s.substring(from, at).let { it.toLongOrNull() ?: it.toDouble() } }
        }
    }
    private fun text(): String = buildString {
        at++
        while (s[at] != '"') {
            if (s[at] != '\\') { append(s[at++]); continue }
            at++
            when (val c = s[at++]) { 'n' -> append('\n'); 't' -> append('\t'); 'r' -> append('\r'); 'b' -> append('\b'); 'f' -> append('\u000c'); 'u' -> { append(s.substring(at, at + 4).toInt(16).toChar()); at += 4 }; else -> append(c) }
        }
        at++
    }
}

private fun long(v: Any?): Any? = when {
    v is Map<*, *> && "repeat" in v -> (v["repeat"] as String).repeat((v["times"] as Long).toInt())
    v is Map<*, *> -> v.mapValues { long(it.value) }
    v is List<*> -> v.map { long(it) }
    else -> v
}

private fun sha(t: String) = MessageDigest.getInstance("SHA-256").digest(t.toByteArray(Charsets.UTF_8)).joinToString("") { "%02x".format(it) }
private fun refused(work: () -> Unit) = try { work(); false } catch (_: IllegalArgumentException) { true }

fun main(args: Array<String>) {
    val wrong = mutableListOf<String>()
    var count = 0
    fun ok(name: Any?, fine: Boolean) { count++; if (!fine) wrong += name.toString() }
    val all = long(Reader(File(args[0]).readText()).value()) as Map<*, *>
    for (e in all["accepted"] as List<*>) {
        e as Map<*, *>
        val report = SupportReport.of(e["report"])
        ok(e["name"], sha(report.body) == e["sha256"] && ("body" !in e || report.body == e["body"]))
        ok("again: ${e["name"]}", SupportReport.of(Reader(report.body).value()).body == report.body)
    }
    for (e in all["refused"] as List<*>) { e as Map<*, *>; ok(e["name"], refused { SupportReport.of(e["report"]) }) }
    val r = all["receipts"] as Map<*, *>
    val request = r["requestId"] as String
    val place = r["destinationId"] as String
    val sum = r["sha256"] as String
    for (e in r["accepted"] as List<*>) ok("receipt", SupportReceipt.of(e, request, place, sum).reference == (e as Map<*, *>)["reference"])
    for (e in r["refused"] as List<*>) { e as Map<*, *>; ok(e["name"], refused { SupportReceipt.of(e["receipt"], request, place, sum) }) }
    val unknown = mapOf("requestId" to request, "destinationId" to place, "status" to "unknown")
    ok("unknown request", SupportReceipt.isUnknown(unknown, request, place))
    for (bad in listOf(null, "", emptyMap<String, Any>(), mapOf("status" to "unknown"), unknown + ("more" to 1), unknown + ("status" to "accepted"))) ok("no clear answer: $bad", !SupportReceipt.isUnknown(bad, request, place))
    println("$count checked, ${wrong.size} wrong")
    wrong.forEach { println("WRONG $it") }
    if (wrong.isNotEmpty() || count < 80) kotlin.system.exitProcess(1)
}
