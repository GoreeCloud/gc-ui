package com.goreecloud.ui.multiplatform

/** Operation state supplied by the consumer, not by the presentation layer. */
enum class GoreeFeedbackPhase { Queued, Working, Paused, Failed, Cancelled, Complete }

class GoreeTaskFeedback(
    val phase: GoreeFeedbackPhase,
    val done: Long? = null,
    val total: Long? = null,
    confirmed: Boolean = false
) {
    init {
        require((done == null) == (total == null)) { "Supply both measurement values or neither" }
        if (done != null && total != null) {
            require(total > 0 && done in 0L..total) { "Invalid measurement" }
        }
        require(phase != GoreeFeedbackPhase.Complete || (confirmed && (total == null || done == total))) {
            "Completion requires confirmation and finished work"
        }
    }

    val fraction: Float?
        get() = if (done != null && total != null) {
            val measured = (done.toDouble() / total.toDouble()).toFloat()
            // Keep incomplete counts below 100% even at Long precision limits.
            if (done < total) measured.coerceAtMost(0.99999994f) else 1f
        } else if (phase == GoreeFeedbackPhase.Complete) 1f else null

    /** Unknown-duration animation is opt-in and only appropriate during active work. */
    fun showIndeterminate(reducedMotion: Boolean): Boolean =
        phase == GoreeFeedbackPhase.Working && fraction == null && !reducedMotion
}
