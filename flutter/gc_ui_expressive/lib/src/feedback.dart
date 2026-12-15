import 'package:flutter/material.dart';

/// Caller-owned operation phases. This does not start work or deliver notices.
enum GoreeFeedbackPhase { queued, working, paused, failed, cancelled, complete }

/// Validated, immutable feedback data. Completion requires explicit evidence.
@immutable
class GoreeTaskFeedback {
  final GoreeFeedbackPhase phase;
  final int? done;
  final int? total;

  GoreeTaskFeedback({
    required this.phase,
    this.done,
    this.total,
    bool confirmed = false,
  }) {
    if ((done == null) != (total == null) ||
        (total != null && (total! <= 0 || done! < 0 || done! > total!))) {
      throw ArgumentError('Expected measured 0 <= done <= total');
    }
    if (phase == GoreeFeedbackPhase.complete &&
        (!confirmed || (total != null && done != total))) {
      throw ArgumentError('Completion requires confirmation and finished work');
    }
  }

  double? get fraction => total == null
      ? (phase == GoreeFeedbackPhase.complete ? 1.0 : null)
      : done! / total!;
}

/// Inline task feedback using the existing GC UI Material theme.
/// All visible copy is caller-localized; recovery actions are real callbacks.
/// Indeterminate animation is used only while working and motion is permitted.
class GoreeCloudTaskFeedback extends StatelessWidget {
  final GoreeTaskFeedback state;
  final String label;
  final String status;
  final String? actionLabel;
  final VoidCallback? onAction;

  const GoreeCloudTaskFeedback({
    super.key,
    required this.state,
    required this.label,
    required this.status,
    this.actionLabel,
    this.onAction,
  });

  @override
  Widget build(BuildContext context) {
    if (label.trim().isEmpty ||
        status.trim().isEmpty ||
        ((actionLabel == null) != (onAction == null)) ||
        (actionLabel != null && actionLabel!.trim().isEmpty)) {
      throw ArgumentError('Use meaningful labels and paired action callbacks');
    }
    final scheme = Theme.of(context).colorScheme;
    final failed = state.phase == GoreeFeedbackPhase.failed;
    final active = state.phase == GoreeFeedbackPhase.working;
    final fraction = state.fraction;
    final reduced = MediaQuery.disableAnimationsOf(context) ||
        MediaQuery.accessibleNavigationOf(context);
    final highContrast = MediaQuery.highContrastOf(context);
    final measured = state.done != null;
    final count = measured ? '${state.done} / ${state.total}' : null;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(label, style: Theme.of(context).textTheme.titleSmall),
        const SizedBox(height: 4),
        Semantics(
          // Do not turn every progress tick into an assertive announcement.
          child: Text(status,
              style:
                  TextStyle(color: failed ? scheme.error : scheme.onSurface)),
        ),
        if (count != null) ...[
          const SizedBox(height: 4),
          Text(count, style: Theme.of(context).textTheme.bodySmall),
        ],
        if (fraction != null || (active && !reduced)) ...[
          const SizedBox(height: 8),
          ExcludeSemantics(
            child: DecoratedBox(
              decoration: BoxDecoration(
                border:
                    highContrast ? Border.all(color: scheme.onSurface) : null,
                borderRadius: BorderRadius.circular(5),
              ),
              child: Padding(
                padding: EdgeInsets.all(highContrast ? 1 : 0),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(4),
                  child: LinearProgressIndicator(
                    value: fraction,
                    minHeight: 6,
                    color: failed ? scheme.error : scheme.primary,
                    backgroundColor:
                        highContrast ? scheme.surface : scheme.outlineVariant,
                  ),
                ),
              ),
            ),
          ),
        ],
        if (onAction != null) ...[
          const SizedBox(height: 8),
          Align(
            alignment: AlignmentDirectional.centerStart,
            child: TextButton(
              style: TextButton.styleFrom(
                minimumSize: const Size(44, 44),
              ),
              onPressed: onAction,
              child: Text(actionLabel!),
            ),
          ),
        ],
      ],
    );
  }
}
