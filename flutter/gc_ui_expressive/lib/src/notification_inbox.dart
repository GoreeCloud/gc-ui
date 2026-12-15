/// A caller-authorized, immutable local notification. No OS delivery or storage.
final class GoreeNotification {
  final String id;
  final String title;
  final String group;
  final bool read;

  GoreeNotification({
    required this.id,
    required this.title,
    required this.group,
    this.read = false,
  }) {
    for (final value in [id, title, group]) {
      if (value.trim().isEmpty || value.length > 512) {
        throw ArgumentError('Invalid notification metadata');
      }
    }
  }

  GoreeNotification _asRead() =>
      GoreeNotification(id: id, title: title, group: group, read: true);
}

/// Bounded session model, deliberately independent of UI and platform services.
/// Use on the owning isolate; callers rebuild their UI after successful changes.
/// Capacity includes the single retained undo entry. No automatic eviction.
final class GoreeNotificationInbox {
  final int capacity;
  final _entries = <String, GoreeNotification>{};
  String? _undoId;
  bool _disposed = false;

  GoreeNotificationInbox({
    Iterable<GoreeNotification> items = const [],
    this.capacity = 100,
  }) {
    if (capacity < 1 || capacity > 1000) {
      throw RangeError.range(capacity, 1, 1000, 'capacity');
    }
    for (final item in items) {
      if (!add(item)) {
        throw ArgumentError('Duplicate or over-capacity initial notification');
      }
    }
  }

  List<GoreeNotification> snapshot() =>
      List.unmodifiable(_entries.values.where((item) => item.id != _undoId));

  int get unreadCount =>
      _entries.values.where((item) => item.id != _undoId && !item.read).length;

  bool get canUndo => !_disposed && _undoId != null;

  GoreeNotification? _active(String id) =>
      _disposed || id == _undoId ? null : _entries[id];

  bool add(GoreeNotification item) {
    if (_disposed ||
        _entries.length >= capacity ||
        _entries.containsKey(item.id)) {
      return false;
    }
    _entries[item.id] = item;
    return true;
  }

  bool read(String id) {
    final item = _active(id);
    if (item == null || item.read) return false;
    _entries[id] = item._asRead();
    return true;
  }

  int markAllRead() {
    if (_disposed) return 0;
    final ids = _entries.values
        .where((item) => item.id != _undoId && !item.read)
        .map((item) => item.id)
        .toList();
    for (final id in ids) {
      read(id);
    }
    return ids.length;
  }

  bool archive(String id) {
    if (_active(id) == null) return false;
    if (_undoId != null) _entries.remove(_undoId);
    _undoId = id;
    return true;
  }

  bool undo() {
    if (!canUndo) return false;
    _undoId = null;
    return true;
  }

  void dispose() {
    _disposed = true;
    _undoId = null;
    _entries.clear();
  }
}
