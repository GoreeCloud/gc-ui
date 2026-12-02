/// Experimental workspace components; not included in the stable export.
library;

import 'package:flutter/material.dart';

enum GoreeOperationState {
  loading,
  ready,
  empty,
  offline,
  error,
  stale,
  permissionDenied,
  timedOut,
  cancelled,
  unknown,
}

const _labels = {
  GoreeOperationState.loading: 'Loading',
  GoreeOperationState.ready: 'Ready',
  GoreeOperationState.empty: 'No results',
  GoreeOperationState.offline: 'Offline',
  GoreeOperationState.error: 'Operation failed',
  GoreeOperationState.stale: 'Results may be stale',
  GoreeOperationState.permissionDenied: 'Permission denied',
  GoreeOperationState.timedOut: 'Timed out',
  GoreeOperationState.cancelled: 'Cancelled',
  GoreeOperationState.unknown: 'Unknown',
};

/// Uses the caller's existing Material/GoreeCloud theme. No implicit network,
/// persistent state, fabricated completion or automatic retry.
class GoreeWorkspaceFeedback extends StatelessWidget {
  final GoreeOperationState state;
  final VoidCallback? onRetry;
  const GoreeWorkspaceFeedback({super.key, required this.state, this.onRetry});

  @override
  Widget build(BuildContext context) {
    final label = _labels[state]!;
    final retryable = {
      GoreeOperationState.error,
      GoreeOperationState.offline,
      GoreeOperationState.timedOut,
    }.contains(state);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            Semantics(liveRegion: true, child: Text(label)),
            if (state == GoreeOperationState.loading)
              // Deliberately static; no indeterminate animation or fake percent.
              const Padding(
                padding: EdgeInsets.only(top: 8),
                child: Text('Waiting for confirmed results'),
              ),
            if (retryable && onRetry != null)
              TextButton(onPressed: onRetry, child: const Text('Retry')),
          ],
        ),
      ),
    );
  }
}

enum GoreeTraceState {
  review,
  approved,
  running,
  complete,
  declined,
  failed,
  cancelled
}

enum GoreeTraceAction { approve, decline, start, finish, fail, cancel, reset }

/// Local presentation contract only; callers must independently enforce
/// authorization and confirm real operation results before updating the state.
GoreeTraceState goreeTraceTransition(
    GoreeTraceState state, GoreeTraceAction action) {
  if (action == GoreeTraceAction.reset &&
      state != GoreeTraceState.review &&
      state != GoreeTraceState.running) {
    return GoreeTraceState.review;
  }
  final next = switch ((state, action)) {
    (GoreeTraceState.review, GoreeTraceAction.approve) =>
      GoreeTraceState.approved,
    (GoreeTraceState.review, GoreeTraceAction.decline) =>
      GoreeTraceState.declined,
    (GoreeTraceState.approved, GoreeTraceAction.start) =>
      GoreeTraceState.running,
    (GoreeTraceState.running, GoreeTraceAction.finish) =>
      GoreeTraceState.complete,
    (GoreeTraceState.running, GoreeTraceAction.fail) => GoreeTraceState.failed,
    (
      GoreeTraceState.review ||
          GoreeTraceState.approved ||
          GoreeTraceState.running,
      GoreeTraceAction.cancel
    ) =>
      GoreeTraceState.cancelled,
    _ => null,
  };
  if (next == null) throw StateError('Invalid trace transition');
  return next;
}

/// Accessible exact data readout. Static bars are decorative; each row
/// includes its actual value and limit as text.
class GoreeWorkspaceSeries extends StatelessWidget {
  final List<int> values;
  final int maximum;
  const GoreeWorkspaceSeries(
      {super.key, required this.values, this.maximum = 30});

  @override
  Widget build(BuildContext context) {
    if (values.length != 7 ||
        maximum <= 0 ||
        values.any((v) => v < 0 || v > maximum)) {
      throw ArgumentError('Expected seven bounded daily values');
    }
    final colors = Theme.of(context).colorScheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Total: ${values.fold<int>(0, (a, b) => a + b)}'),
            for (var i = 0; i < values.length; i++)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 4),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Day ${i + 1}: ${values[i]} of $maximum'),
                    ExcludeSemantics(
                      child: LinearProgressIndicator(
                        value: values[i] / maximum,
                        color: colors.onSurface,
                        backgroundColor: colors.surfaceContainerHighest,
                      ),
                    ),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }
}

/// Compact, accessible comparative series using the existing caller theme.
/// Values are validated before display. No animated or color-only encoding.
class GoreeWorkspaceComparison extends StatelessWidget {
  final List<int> primary;
  final List<int> baseline;
  final int maximum;
  final int day;
  final bool showComparison;
  const GoreeWorkspaceComparison({
    super.key,
    required this.primary,
    required this.baseline,
    this.maximum = 30,
    this.day = 0,
    this.showComparison = true,
  });

  @override
  Widget build(BuildContext context) {
    if (primary.length != 7 ||
        baseline.length != 7 ||
        maximum <= 0 ||
        day < 0 ||
        day >= 7 ||
        [...primary, ...baseline]
            .any((value) => value < 0 || value > maximum)) {
      throw ArgumentError('Invalid comparison series or day');
    }
    final a = primary.fold<int>(0, (sum, value) => sum + value);
    final b = baseline.fold<int>(0, (sum, value) => sum + value);
    String signed(int value) => value > 0 ? '+$value' : '$value';
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Primary total: $a'),
            if (showComparison)
              Text('Baseline total: $b; difference: ${signed(a - b)}'),
            Semantics(
              liveRegion: true,
              child: Text('Day ${day + 1}: primary ${primary[day]}'
                  '${showComparison ? ', baseline ${baseline[day]}, difference ${signed(primary[day] - baseline[day])}' : ''}'),
            ),
            for (var i = 0; i < 7; i++)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 4),
                child: Text('Day ${i + 1}: ${primary[i]} of $maximum'
                    '${showComparison ? ' / baseline ${baseline[i]}' : ''}'),
              ),
          ],
        ),
      ),
    );
  }
}
