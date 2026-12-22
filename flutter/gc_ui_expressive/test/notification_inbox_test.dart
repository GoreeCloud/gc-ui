import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:goreecloud_ui_expressive/goreecloud_ui_expressive.dart';

GoreeNotification item(Map<String, dynamic> value) => GoreeNotification(
      id: value['id'] as String,
      title: value['title'] as String,
      group: value['group'] as String,
      read: value['read'] as bool? ?? false,
    );

void main() {
  test('shared web and Flutter notification lifecycle trace', () {
    final fixture = jsonDecode(File('test/fixtures/notification_lifecycle.json')
        .readAsStringSync()) as Map<String, dynamic>;
    final inbox = GoreeNotificationInbox(
      capacity: fixture['capacity'] as int,
      items: (fixture['items'] as List).cast<Map<String, dynamic>>().map(item),
    );
    for (final step
        in (fixture['steps'] as List).cast<Map<String, dynamic>>()) {
      final Object? result;
      switch (step['op']) {
        case 'add':
          result = inbox.add(item(step['item'] as Map<String, dynamic>));
        case 'read':
          result = inbox.read(step['id'] as String);
        case 'archive':
          result = inbox.archive(step['id'] as String);
        case 'markAllRead':
          result = inbox.markAllRead();
        case 'undo':
          result = inbox.undo();
        case 'dispose':
          inbox.dispose();
          result = null;
        default:
          fail('Unknown trace operation');
      }
      expect(result, step['result'], reason: step.toString());
      expect(inbox.snapshot().map((n) => n.id), step['ids']);
      expect(inbox.unreadCount, step['unread']);
      expect(inbox.canUndo, step['undo']);
    }
  });

  test('snapshots are immutable and detached from later read changes', () {
    final a = GoreeNotification(id: 'a', title: 'A', group: 'Review');
    final inbox = GoreeNotificationInbox(items: [a]);
    final snapshot = inbox.snapshot();
    expect(() => snapshot.clear(), throwsUnsupportedError);
    expect(inbox.read('a'), isTrue);
    expect(snapshot.single.read, isFalse);
    expect(inbox.snapshot().single.read, isTrue);
    inbox.dispose();
    inbox.dispose();
    expect(inbox.archive('a'), isFalse);
    expect(inbox.read('a'), isFalse);
  });

  test('validates bounds, duplicate IDs and metadata', () {
    for (final capacity in [0, 1001]) {
      expect(
          () => GoreeNotificationInbox(capacity: capacity), throwsRangeError);
    }
    final a = GoreeNotification(id: 'a', title: 'A', group: 'Review');
    expect(() => GoreeNotificationInbox(items: [a, a]), throwsArgumentError);
    expect(
      () => GoreeNotificationInbox(capacity: 1, items: [
        a,
        GoreeNotification(id: 'b', title: 'B', group: 'Review'),
      ]),
      throwsArgumentError,
    );
    for (final invalid in ['', ' ', 'x' * 513]) {
      expect(() => GoreeNotification(id: invalid, title: 'A', group: 'Review'),
          throwsArgumentError);
      expect(() => GoreeNotification(id: 'a', title: invalid, group: 'Review'),
          throwsArgumentError);
      expect(() => GoreeNotification(id: 'a', title: 'A', group: invalid),
          throwsArgumentError);
    }
  });
}
