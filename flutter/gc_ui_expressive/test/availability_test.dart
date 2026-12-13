import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:goreecloud_ui_expressive/goreecloud_ui_expressive.dart';

void main() {
  const action = GoreeCloudUnavailableAction(
    state: GoreeUnavailableState.inDevelopment,
    label: 'Backup automation',
    status: 'In Development',
    message: 'Backup automation is in development.',
  );

  Future<void> render(WidgetTester tester, Widget child) async {
    await tester.pumpWidget(MaterialApp(
      theme: GoreeCloudFlutterTheme.build(brightness: Brightness.dark),
      home: Scaffold(
        body: MediaQuery(
          data: const MediaQueryData(textScaler: TextScaler.linear(2)),
          child: Directionality(
            textDirection: TextDirection.rtl,
            child: Align(
              alignment: Alignment.topCenter,
              child: SizedBox(width: 280, child: child),
            ),
          ),
        ),
      ),
    ));
    await tester.pump();
  }

  testWidgets('visible status and local feedback survive repeated activation',
      (tester) async {
    final semantics = tester.ensureSemantics();
    await render(tester, action);
    expect(find.text('Backup automation · In Development'), findsOneWidget);
    expect(find.text('Backup automation is in development.'), findsNothing);
    await tester.tap(find.byType(OutlinedButton));
    await tester.pump();
    expect(find.bySemanticsLabel('Backup automation is in development.'),
        findsOneWidget);
    await tester.tap(find.byType(OutlinedButton));
    await tester.pump();
    expect(find.text('Backup automation is in development.'), findsOneWidget);
    expect(tester.takeException(), isNull);
    semantics.dispose();
  });

  testWidgets('native keyboard focus activates informational feedback',
      (tester) async {
    await render(tester, action);
    await tester.sendKeyEvent(LogicalKeyboardKey.tab);
    await tester.pump();
    await tester.sendKeyEvent(LogicalKeyboardKey.enter);
    await tester.pump();
    expect(find.text('Backup automation is in development.'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('localized copy direction is independent of the RTL shell',
      (tester) async {
    await render(
        tester,
        const GoreeCloudUnavailableAction(
          state: GoreeUnavailableState.inDevelopment,
          label: 'Backup automation',
          status: 'In Development',
          message: 'Backup automation is in development.',
          copyDirection: TextDirection.ltr,
        ));
    final label = find.text('Backup automation · In Development');
    expect(tester.widget<Text>(label).textDirection, TextDirection.ltr);
    expect(Directionality.of(tester.element(label)), TextDirection.rtl);
    await tester.tap(find.byType(OutlinedButton));
    await tester.pump();
    final message = find.text('Backup automation is in development.');
    expect(tester.widget<Text>(message).textDirection, TextDirection.ltr);
    expect(tester.takeException(), isNull);
    await render(tester, action);
    expect(tester.widget<Text>(label).textDirection, isNull);
  });

  testWidgets(
      'state changes clear previous feedback and preserve the new label',
      (tester) async {
    await render(tester, action);
    await tester.tap(find.byType(OutlinedButton));
    await tester.pump();
    await render(
      tester,
      const GoreeCloudUnavailableAction(
        state: GoreeUnavailableState.unavailable,
        label: 'Backup automation',
        status: 'Unavailable',
        message: 'Backup automation is unavailable.',
      ),
    );
    expect(find.text('Backup automation is in development.'), findsNothing);
    expect(find.text('Backup automation · Unavailable'), findsOneWidget);
    await tester.tap(find.byType(OutlinedButton));
    await tester.pump();
    expect(find.text('Backup automation is unavailable.'), findsOneWidget);
  });
}
