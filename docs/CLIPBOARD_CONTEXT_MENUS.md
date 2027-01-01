# GoreeCloud UI — Clipboard and content context menus

Internal document revision: rev.2. External document version: 1.0.0 (first edition).
Last edited: 2027-01-01T16:31:31+00:00.

## Status and API

This increment is an advanced web preview, not a release or a claim of native
SDK support. Import the shared module from @goreecloud/ui/clipboard. The
existing root and Stable foundation entry points are unchanged. The repository
owns the technical contract; each application owns its content authorization,
identity lifecycle, undo transaction model and content-specific operations.

- createPrivateClipboard: one in-memory item per app/profile instance, default
  1 MiB and five-minute lifetime, configurable within 16 MiB and one hour.
  Explicit clear/dispose, no history, persistence, global registry or background
  polling. No system clipboard read or write. Disposed instances reject reuse.
- createSystemTextClipboard: explicitly injected OS/browser bridge for text
  only. Invoke in a user-initiated action. Native permission and browser
  restrictions still apply; never bypass them or silently switch clipboards.
- createTextClipboardActions: copy, cut, paste as plain text, copy all, select
  all and clear selection in compatible connected HTML inputs and textareas.
  Require an application-supplied action authorization callback. A failed
  copy, revoked permission, cancelled beforeinput, stale selection or aborted
  asynchronous action cannot delete or replace the original text.
- initClipboardContextMenu: reuses initActionMenu and semantic native popovers,
  with consumer-defined data-gc-clipboard-action IDs, eligibility filtering,
  pointer anchoring, context-menu key and Shift+F10 support. Optional desktop
  pointer-up selection opening. Use a separate accessible menu trigger.
  Applications with document, image, table, file or code-specific selections
  can supply a distinct controller; it must validate permissions and state at
  execution, including after asynchronous work.
- bindTextClipboardShortcuts: opt-in routing scoped to the participating text
  control for Ctrl/Command+C/X/V/A and Shift+Ctrl/Command+V. Never silently
  falls back to the OS clipboard for a recognized shortcut. Preserves other
  shortcuts and IME composition. Do not bind protected credential fields.

The private store accepts text/plain, text/html, text/markdown, text/uri-list,
text/csv, application/json and PNG/JPEG/WebP byte arrays. Representations are
opaque and untrusted: the module does not decode, validate image signatures,
render HTML, follow links, parse JSON or execute code. Plain text editing only
accepts text/plain; application-specific rich-text adapters must sanitize their
own formats, validate file capabilities and require appropriate authorization.

## Example

Use a labeled textarea, a distinct button that opens text actions, and the
existing gc-menu native popover containing buttons with role=menuitem and unique
data-gc-clipboard-action attributes. Use an application authorization callback
that checks the current account, selection and document permissions; do not
provide an unconditional allow function in production.

    const clipboard = createPrivateClipboard();
    const actions = createTextClipboardActions(editor, {
      clipboard, authorize: action => currentEditorPolicyAllows(action)
    });
    const menu = initClipboardContextMenu(trigger, popover, {
      surface: editor, controller: actions, openOnSelection: true
    });
    const unbind = bindTextClipboardShortcuts(editor, { controller: actions });
    // On unmount, logout or profile switch:
    unbind(); menu.dispose(); actions.dispose(); clipboard.dispose();

The browser test fixture supplies real markup and synthetic data in
tests/clipboard-browser.html. Run the focused tests with
node --test tests/clipboard.test.js and the isolated Chromium acceptance via
the existing npm run browser:smoke workflow.

## Read-only text and code surfaces

Use createReadOnlyClipboardActions with a connected, read-only HTMLElement
whose entire selectable subtree shares one content-access policy. Copy and
clear-selection require one noncollapsed range wholly within that surface.
Select-all selects that surface only, not the page. Copy-all is admitted only
when the consumer provides an explicit synchronous readAll projection of
authorized plain text. Do not bind this controller to mixed-privilege,
editable, credential or hidden-content containers. Authorization is checked
on eligibility and execution, including immediately before clipboard writes.
The existing shared context menu supports these actions; cut and paste are
never exposed by the read-only controller. This does not render HTML, read
images or execute code. Touch and native selection acceptance remain separate.

## Privacy, security and platform boundaries

No network activity, telemetry, persistent history, sync, AI, permissions
requests at initialization, or background clipboard monitoring is built in.
The in-memory store rejects caller-classified sensitive items; the text adapter
refuses password, OTP and selected payment-autocomplete fields. Consumers must
also classify custom credential fields and enforce document/identity policy.
Instance isolation is not an OS/process security boundary: code with access
to the same instance can read it. JavaScript strings and returned copies cannot
be guaranteed to be erased from process memory. Clear on sign-out, lock,
profile changes and disposal; do not log payloads.

System clipboard writes initiated before cancellation cannot be recalled.
Cut and paste revalidate the current target, selected range, content, editability,
authorization and cancellation before editing. Pasting text is not executing
a command, importing a file or rendering HTML. Those actions require their own
secure consumer adapters. The initial text adapter uses browser setRangeText
and input events, not a verified native undo transaction; editors needing undo
must integrate the shared menu with their own transactional edit model.

The initial browser selection opening deliberately does not replace touch
selection handles or platform-native long-press menus. Native Android, iOS,
iPadOS, Linux, Windows and macOS adapters, rich formatting, file and structured
object operations, image validation, terminal paste safety, touch/selection
geometry, per-app adoption and assistive-technology acceptance remain open.
History, persistence, cross-device synchronization and AI are optional later
increments; no data egress is authorized by this preview. MIPS integration
must be verified separately and should keep ordinary clipboard use offline.
No version, release designation or production deployment is authorized here.
