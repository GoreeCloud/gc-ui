import 'package:flutter/material.dart';

/// Explicitly unfinished native actions. These are not authorization states.
enum GoreeUnavailableState { planned, inDevelopment, unavailable }

/// A visible placeholder with local-only, accessible availability feedback.
/// The API deliberately accepts no operational callback. Localize the three
/// text fields in the consumer; labels and message must describe the state.
class GoreeCloudUnavailableAction extends StatefulWidget {
  final GoreeUnavailableState state;
  final String label;
  final String status;
  final String message;

  /// Direction of the localized copy, if different from the interface.
  /// Null preserves the ambient Directionality.
  final TextDirection? copyDirection;

  const GoreeCloudUnavailableAction({
    super.key,
    required this.state,
    required this.label,
    required this.status,
    required this.message,
    this.copyDirection,
  });

  @override
  State<GoreeCloudUnavailableAction> createState() =>
      _GoreeCloudUnavailableActionState();
}

class _GoreeCloudUnavailableActionState
    extends State<GoreeCloudUnavailableAction> {
  bool _announced = false;

  @override
  void didUpdateWidget(covariant GoreeCloudUnavailableAction oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.state != widget.state ||
        oldWidget.label != widget.label ||
        oldWidget.status != widget.status ||
        oldWidget.message != widget.message) {
      _announced = false;
    }
  }

  @override
  Widget build(BuildContext context) {
    if ([widget.label, widget.status, widget.message]
        .any((value) => value.trim().isEmpty)) {
      throw ArgumentError('Use meaningful feature, status and feedback labels');
    }
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        OutlinedButton(
          style: OutlinedButton.styleFrom(minimumSize: const Size(44, 44)),
          onPressed: () {
            if (!_announced) setState(() => _announced = true);
          },
          child: Text(
            '${widget.label} · ${widget.status}',
            textDirection: widget.copyDirection,
          ),
        ),
        if (_announced)
          Semantics(
            liveRegion: true,
            child: Text(widget.message, textDirection: widget.copyDirection),
          ),
      ],
    );
  }
}
