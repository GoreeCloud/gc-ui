# Native Android Expressive text controls

Use these source components within GoreeCloudExpressiveTheme. See the
[official Android foundation](ANDROID_MATERIAL3_EXPRESSIVE.md).

- GoreeExpressiveSearch: controlled TextFieldValue, explicit Search/IME action,
  clear action and optional decorative leading icon. No automatic requests.
- GoreeExpressiveTextInput: labeled, rounded field with host-provided validation,
  supporting text, read-only and keyboard configuration.
- GoreeExpressiveComposer: multiline controlled draft, explicit submit,
  optional attachment callback, pending state, and Unicode code-point limit.
  The limit blocks submission rather than silently truncating text or IME input.
  Provide a localized limitMessage, particularly for error feedback.

Preserve the complete TextFieldValue (selection and composition). Never
auto-submit while composing text. Hosts must update pending state promptly,
deduplicate requests, preserve drafts on failures and clear them only after
confirmed success. The attachment callback is not a file picker or permission
request. No storage, network or service integration is built into these controls.
Provide localized labels, decorative icons with null descriptions, and sufficient
width for actions; large text, RTL, IME, TalkBack and device rendering still
require acceptance. Code-point count is not grapheme count.
