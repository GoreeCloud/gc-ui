import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:goreecloud_ui_expressive/workspace_preview.dart';

void main() {
  test('trace cannot run before approval', () {
    expect(
        () => goreeTraceTransition(
            GoreeTraceState.review, GoreeTraceAction.start),
        throwsStateError);
    final approved =
        goreeTraceTransition(GoreeTraceState.review, GoreeTraceAction.approve);
    final running = goreeTraceTransition(approved, GoreeTraceAction.start);
    expect(goreeTraceTransition(running, GoreeTraceAction.finish),
        GoreeTraceState.complete);
    expect(goreeTraceTransition(running, GoreeTraceAction.cancel),
        GoreeTraceState.cancelled);
    expect(() => goreeTraceTransition(running, GoreeTraceAction.reset),
        throwsStateError);
  });
  testWidgets('feedback retries only when explicitly available',
      (tester) async {
    int retries = 0;
    await tester.pumpWidget(MaterialApp(
        home: Scaffold(
            body: GoreeWorkspaceFeedback(
      state: GoreeOperationState.offline,
      onRetry: () => retries++,
    ))));
    expect(find.text('Offline'), findsOneWidget);
    await tester.tap(find.text('Retry'));
    expect(retries, 1);
    await tester.pumpWidget(MaterialApp(
        home: Scaffold(
            body: GoreeWorkspaceFeedback(
      state: GoreeOperationState.permissionDenied,
      onRetry: () => retries++,
    ))));
    expect(find.text('Retry'), findsNothing);
  });
  testWidgets('series exposes exact data and total', (tester) async {
    await tester.pumpWidget(const MaterialApp(
        home: Scaffold(
            body: SingleChildScrollView(
      child: GoreeWorkspaceSeries(values: [12, 18, 16, 24, 20, 28, 26]),
    ))));
    expect(find.text('Total: 144'), findsOneWidget);
    expect(find.text('Day 6: 28 of 30'), findsOneWidget);
  });
  testWidgets(
      'comparison exposes exact signed differences and can hide baseline',
      (tester) async {
    Future<void> render(bool compare) async {
      await tester.pumpWidget(MaterialApp(
          home: Scaffold(
              body: SingleChildScrollView(
        child: GoreeWorkspaceComparison(
          primary: const [12, 18, 16, 24, 20, 28, 26],
          baseline: const [9, 13, 17, 14, 19, 22, 18],
          day: 2,
          showComparison: compare,
        ),
      ))));
    }

    await render(true);
    expect(find.text('Primary total: 144'), findsOneWidget);
    expect(find.text('Baseline total: 112; difference: +32'), findsOneWidget);
    expect(find.text('Day 3: primary 16, baseline 17, difference -1'),
        findsOneWidget);
    await render(false);
    expect(find.text('Day 3: primary 16'), findsOneWidget);
    expect(find.text('Baseline total: 112; difference: +32'), findsNothing);
  });
}
