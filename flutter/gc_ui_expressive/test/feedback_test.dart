import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:goreecloud_ui_expressive/goreecloud_ui_expressive.dart';

void main() {
  test('rejects invented completion and malformed measurement', () {
    for (final values in [(null, 4), (2, null), (-1, 4), (5, 4), (0, 0)]) {
      expect(
          () => GoreeTaskFeedback(
              phase: GoreeFeedbackPhase.working,
              done: values.$1,
              total: values.$2),
          throwsArgumentError);
    }
    expect(() => GoreeTaskFeedback(phase: GoreeFeedbackPhase.complete),
        throwsArgumentError);
    expect(
        () => GoreeTaskFeedback(
            phase: GoreeFeedbackPhase.complete,
            done: 1,
            total: 2,
            confirmed: true),
        throwsArgumentError);
    expect(
        GoreeTaskFeedback(phase: GoreeFeedbackPhase.complete, confirmed: true)
            .fraction,
        1);
    expect(
        GoreeTaskFeedback(phase: GoreeFeedbackPhase.working, done: 1, total: 4)
            .fraction,
        .25);
  });

  Future<void> render(
    WidgetTester tester,
    GoreeTaskFeedback state, {
    bool reduced = false,
    bool rtl = false,
    bool highContrast = false,
    String status = 'Working',
    VoidCallback? action,
  }) async {
    await tester.pumpWidget(MaterialApp(
      theme: GoreeCloudFlutterTheme.build(
          brightness: Brightness.dark, accent: GoreeAccent.iris),
      home: Scaffold(
          body: MediaQuery(
        data: MediaQueryData(
            disableAnimations: reduced,
            highContrast: highContrast,
            textScaler: TextScaler.linear(2)),
        child: Directionality(
          textDirection: rtl ? TextDirection.rtl : TextDirection.ltr,
          child: Align(
            alignment: Alignment.topCenter,
            child: SizedBox(
                width: 280,
                child: GoreeCloudTaskFeedback(
                  state: state,
                  label: 'Review documents',
                  status: status,
                  actionLabel: action == null ? null : 'Retry',
                  onAction: action,
                )),
          ),
        ),
      )),
    ));
    await tester.pump();
    expect(tester.takeException(), isNull);
  }

  testWidgets('measured progress uses canonical accent and visible count',
      (tester) async {
    await render(tester,
        GoreeTaskFeedback(phase: GoreeFeedbackPhase.working, done: 1, total: 3),
        rtl: true, highContrast: true);
    final bar = tester
        .widget<LinearProgressIndicator>(find.byType(LinearProgressIndicator));
    expect(bar.value, closeTo(1 / 3, .00001));
    expect(
        bar.color,
        GoreeCloudPalette.forAppearance(
                brightness: Brightness.dark, accent: GoreeAccent.iris)
            .brand);
    expect(find.text('1 / 3'), findsOneWidget);
    expect(
        bar.backgroundColor,
        GoreeCloudPalette.forAppearance(
                brightness: Brightness.dark, accent: GoreeAccent.iris)
            .surface);
  });

  testWidgets('unknown-duration motion is restricted to active work',
      (tester) async {
    for (final phase in GoreeFeedbackPhase.values) {
      if (phase == GoreeFeedbackPhase.complete) continue;
      await render(tester, GoreeTaskFeedback(phase: phase));
      expect(find.byType(LinearProgressIndicator),
          phase == GoreeFeedbackPhase.working ? findsOneWidget : findsNothing);
    }
    await render(tester, GoreeTaskFeedback(phase: GoreeFeedbackPhase.working),
        reduced: true);
    expect(find.byType(LinearProgressIndicator), findsNothing);
    expect(find.text('Working'), findsOneWidget);
  });

  testWidgets('failure keeps truthful state and invokes real recovery action',
      (tester) async {
    final semantics = tester.ensureSemantics();
    var retries = 0;
    await render(tester,
        GoreeTaskFeedback(phase: GoreeFeedbackPhase.failed, done: 1, total: 3),
        status: 'Unable to load guide', action: () => retries++);
    expect(find.text('Unable to load guide'), findsOneWidget);
    expect(find.bySemanticsLabel('Unable to load guide'), findsOneWidget);
    expect(find.text('1 / 3'), findsOneWidget);
    await tester.tap(find.text('Retry'));
    await tester.pump();
    expect(retries, 1);
    semantics.dispose();
  });
}
