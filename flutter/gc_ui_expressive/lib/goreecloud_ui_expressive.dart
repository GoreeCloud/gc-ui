import 'dart:ui' show ColorSpace;
import 'package:flutter/material.dart';
import 'src/generated/gc_ui_palettes.g.dart';

export 'src/feedback.dart';
export 'src/notification_inbox.dart';
export 'src/availability.dart';

/// Historical compatibility identifiers, not a list of allowed colors.
enum GoreeAccent { iris, lagoon, ember, moss }

@immutable
class GoreeCloudPalette {
  final Map<String, int> _roles;
  const GoreeCloudPalette._(this._roles);

  static GoreeCloudPalette forAppearance({
    required Brightness brightness,
    GoreeAccent accent = GoreeAccent.lagoon,
    Color? customAccent,
  }) {
    if (customAccent != null) {
      return fromColor(customAccent, brightness: brightness);
    }
    final mode = brightness == Brightness.dark ? 'dark' : 'light';
    final roles = generatedGoreePalettes['${accent.name}/$mode'];
    if (roles == null) throw StateError('Unknown GoreeCloud UI palette');
    return GoreeCloudPalette._(roles);
  }

  /// Any opaque sRGB accent seed, adjusted only for readable action roles.
  static GoreeCloudPalette fromColor(Color seed, {required Brightness brightness}) {
    if (seed.a != 1.0) {
      throw ArgumentError.value(seed, 'seed', 'Supply an opaque accent seed');
    }
    final dark = brightness == Brightness.dark;
    final mode = dark ? 'dark' : 'light';
    final roles = Map<String, int>.of(generatedGoreePalettes['neutral/$mode']!);
    final backgrounds = ['canvas', 'surface', 'surface-tonal'].map((r) => roles[r]!).toList();
    const black = 0xff000000;
    const white = 0xffffffff;
    int mix(int a, int b, double weight) {
      var result = 0xff000000;
      for (final shift in [16, 8, 0]) {
        final x = (a >> shift) & 255;
        final y = (b >> shift) & 255;
        result |= ((x * (1 - weight) + y * weight).round()) << shift;
      }
      return result;
    }
    double ratio(int a, int b) {
      final x = Color(a).computeLuminance();
      final y = Color(b).computeLuminance();
      return ((x > y ? x : y) + 0.05) / ((x < y ? x : y) + 0.05);
    }
    int foreground(int background) =>
        ratio(black, background) >= ratio(white, background) ? black : white;
    final srgb = seed.withValues(colorSpace: ColorSpace.sRGB);
    int channel(double value) => (value.clamp(0.0, 1.0) * 255).round();
    final source = 0xff000000 | (channel(srgb.r) << 16) |
        (channel(srgb.g) << 8) | channel(srgb.b);
    final endpoint = dark ? white : black;
    var brand = endpoint;
    for (var i = 0; i <= 100; i++) {
      final candidate = mix(source, endpoint, i / 100);
      if (backgrounds.every((background) => ratio(candidate, background) >= 4.5)) {
        brand = candidate;
        break;
      }
    }
    final container = mix(brand, roles['surface']!, 0.80);
    roles['brand'] = brand;
    roles['on-brand'] = foreground(brand);
    roles['brand-container'] = container;
    roles['on-brand-container'] = foreground(container);
    return GoreeCloudPalette._(Map.unmodifiable(roles));
  }

  Color role(String name) {
    final value = _roles[name];
    if (value == null) throw ArgumentError.value(name, 'name', 'Unknown GC UI role');
    return Color(value);
  }

  Color get canvas => role('canvas');
  Color get surface => role('surface');
  Color get tonalSurface => role('surface-tonal');
  Color get lensSolid => role('lens-solid');
  Color get text => role('text');
  Color get textSoft => role('text-soft');
  Color get brand => role('brand');
  Color get onBrand => role('on-brand');
  Color get brandContainer => role('brand-container');
  Color get onBrandContainer => role('on-brand-container');
  Color get outline => role('outline');
  Color get outlineSoft => role('outline-soft');
  Color get negative => role('negative');
  Color get onNegative => role('on-negative');
}

/// Flutter's supported Material 3 styled with canonical GC UI tokens.
/// This is an expressive-equivalent baseline, NOT full Jetpack Compose
/// Material 3 Expressive component/motion/shape-morph parity.
abstract final class GoreeCloudFlutterTheme {
  static const double radiusChip = generatedGoreeRadiusSM;
  static const double radiusButton = generatedGoreeRadiusMD;
  static const double radiusSurface = generatedGoreeRadiusLG;
  static const double radiusDialog = generatedGoreeRadiusXL;

  static ThemeData build({
    required Brightness brightness,
    GoreeAccent accent = GoreeAccent.lagoon,
    Color? customAccent,
  }) {
    final c = GoreeCloudPalette.forAppearance(brightness: brightness, accent: accent, customAccent: customAccent);
    final scheme = ColorScheme.fromSeed(
      seedColor: c.brand,
      brightness: brightness,
    ).copyWith(
      primary: c.brand,
      onPrimary: c.onBrand,
      primaryContainer: c.brandContainer,
      onPrimaryContainer: c.onBrandContainer,
      secondary: c.brand,
      onSecondary: c.onBrand,
      secondaryContainer: c.brandContainer,
      onSecondaryContainer: c.onBrandContainer,
      tertiary: c.brand,
      onTertiary: c.onBrand,
      tertiaryContainer: c.brandContainer,
      onTertiaryContainer: c.onBrandContainer,
      surface: c.surface,
      onSurface: c.text,
      surfaceContainerHighest: c.tonalSurface,
      outline: c.outline,
      outlineVariant: c.outlineSoft,
      error: c.negative,
      onError: c.onNegative,
      surfaceTint: c.brand,
    );
    const buttonShape = RoundedRectangleBorder(
      borderRadius: BorderRadius.all(Radius.circular(radiusButton)),
    );
    return ThemeData(
      useMaterial3: true,
      brightness: brightness,
      colorScheme: scheme,
      scaffoldBackgroundColor: c.canvas,
      cardTheme: CardTheme(
        elevation: 0,
        color: c.surface,
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.all(Radius.circular(radiusSurface)),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          shape: buttonShape,
          minimumSize: const Size(44, 44),
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          shape: buttonShape,
          minimumSize: const Size(44, 44),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          shape: buttonShape,
          minimumSize: const Size(44, 44),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          shape: buttonShape,
          minimumSize: const Size(44, 44),
        ),
      ),
      popupMenuTheme: const PopupMenuThemeData(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.all(Radius.circular(radiusSurface)),
        ),
      ),
      bottomSheetTheme: const BottomSheetThemeData(
        shape: RoundedRectangleBorder(
          // Sheets sit on the bottom edge, so only their top corners round.
          borderRadius: BorderRadius.vertical(top: Radius.circular(radiusDialog)),
        ),
      ),
      inputDecorationTheme: const InputDecorationTheme(
        border: OutlineInputBorder(
          borderRadius: BorderRadius.all(Radius.circular(radiusChip)),
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: c.lensSolid,
        elevation: 3,
        height: 72,
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
        indicatorShape: const StadiumBorder(),
      ),
      dialogTheme: const DialogTheme(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.all(Radius.circular(radiusDialog)),
        ),
      ),
    );
  }
}

/// Motion policy is consumer-owned; read Android/OS preference before animating.
abstract final class GoreeCloudMotion {
  static bool reduced(BuildContext context) => MediaQuery.disableAnimationsOf(context);
}

/// Compact, rounded and inset, for 2 to 5 genuine navigation destinations.
/// Put this in Scaffold.bottomNavigationBar so content reserves its height.
class GoreeCloudFloatingNavigation extends StatelessWidget {
  final List<NavigationDestination> destinations;
  final int selectedIndex;
  final ValueChanged<int> onDestinationSelected;

  const GoreeCloudFloatingNavigation({
    super.key,
    required this.destinations,
    required this.selectedIndex,
    required this.onDestinationSelected,
  });

  @override
  Widget build(BuildContext context) {
    if (destinations.length < 2 || destinations.length > 5) {
      throw ArgumentError.value(destinations.length, 'destinations',
          'Use 2–5 genuine compact destinations');
    }
    if (selectedIndex < 0 || selectedIndex >= destinations.length) {
      throw RangeError.index(selectedIndex, destinations);
    }
    return SafeArea(
      top: false,
      minimum: const EdgeInsets.fromLTRB(16, 8, 16, 8),
      child: Material(
        elevation: 3,
        color: Theme.of(context).colorScheme.surface,
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.all(
            Radius.circular(GoreeCloudFlutterTheme.radiusSurface),
          ),
        ),
        clipBehavior: Clip.antiAlias,
        child: NavigationBar(
          selectedIndex: selectedIndex,
          backgroundColor: Colors.transparent,
          elevation: 0,
          labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
          onDestinationSelected: (index) {
            if (index != selectedIndex) onDestinationSelected(index);
          },
          destinations: destinations,
        ),
      ),
    );
  }
}
