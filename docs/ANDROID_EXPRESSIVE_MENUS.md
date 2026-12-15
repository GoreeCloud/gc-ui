# Native Android Expressive menus and settings

Source components for the governed GoreeCloudExpressiveTheme:

- GoreeExpressiveMenu: anchor-relative Material dropdown/context action menu;
  host supplies expansion state, localized actions and dismissal.
- GoreeCommandPalette: locally filtered commands, matching labels and descriptions;
  no remote discovery, authorization or automatic execution.
- GoreeExpressiveBottomSheet: native modal bottom sheet, explicit dismissal and
  rounded upper corners. Experimental Material API is isolated in this adapter;
  consumers can use the nonmodal command list or dropdown if inappropriate.
- GoreeSettingsAction: flat semantic settings action row. Use the existing
  GoreeExpressiveSwitch for boolean settings, not a second nested click target.

Use unique stable action IDs, actual callbacks, meaningful localized labels,
and decorative icons without duplicate content descriptions. Destructive color
is not confirmation: hosts own confirmation, authorization and persistence.
Disabled commands stay visible but inactive. Dismissal does not prove success.
Palette search is local and does not submit on typing. Hosts own focus placement,
keyboard shortcuts and navigation; native keyboard/TalkBack/RTL/large-text,
sheet gesture and device visual acceptance still require testing.

Native list rows use the current trailing-content Material ListItem API and
propagate enabled state. Modal sheet state uses explicit Hidden/Expanded
values via rememberBottomSheetState; partial expansion stays disabled.
Runtime gesture, dismissal and assistive-technology checks remain required.
