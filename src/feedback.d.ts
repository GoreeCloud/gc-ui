/** Web-alpha semantic primitives. All trust/privacy decisions belong to owning products. */
export type GcBadgeFamily = "icon" | "achievement" | "profile" | "status" | "role" | "verification" | "notification" | "recognition";
export type GcFeedbackTone = "neutral" | "info" | "positive" | "warning" | "negative";
export type GcAsyncState = "loading" | "ready" | "empty" | "offline" | "stale" | "error" | "permission-denied" | "timed-out" | "cancelled" | "unknown";
export type GcStatusState = "online" | "available" | "healthy" | "active" | "synced" | "away" | "busy" | "degraded" | "stale" | "conflict" | "failed" | "blocked" | "error" | "offline" | "inactive" | "pending" | "queued" | "syncing" | "unknown";
export declare const BADGE_FAMILIES: ReadonlyArray<GcBadgeFamily>;
export declare const FEEDBACK_TONES: ReadonlyArray<GcFeedbackTone>;
export declare const ASYNC_STATES: ReadonlyArray<GcAsyncState>;
export declare const STATUS_TONES: Readonly<Record<GcStatusState, GcFeedbackTone>>;
export interface GcBadgeOptions {
  label: string;
  family?: GcBadgeFamily;
  tone?: GcFeedbackTone;
  size?: "sm" | "md";
  icon?: string;
  issuer?: string;
  evidenceRef?: string;
  verifiedAt?: string;
  visibility?: "visible" | "hidden";
}
/** Passive badge only; verification evidence is required metadata, never frontend authorization. */
export declare function createBadge(options: GcBadgeOptions, doc?: Document): HTMLElement | null;
export declare function createStatusIndicator(options: {state?: GcStatusState; label: string}, doc?: Document): HTMLElement;
/** sensitive=true never exposes an exact count; hidden/zero returns null. */
export declare function createCountBadge(options: {
  count: number;
  scope?: string;
  max?: number;
  sensitive?: boolean;
  mode?: "auto" | "count" | "dot" | "hidden";
}, doc?: Document): HTMLElement | null;
/** Unknown duration is active-only, hidden with reduced motion or motion: static. Completion requires confirmation. */
export declare function createTaskProgress(options: {
  label: string;
  done?: number;
  total?: number;
  phase?: "queued" | "working" | "paused" | "failed" | "cancelled" | "complete";
  motion?: "auto" | "static";
  /** Optional caller-localized truthful status; default retains the legacy phase label. */
  statusLabel?: string;
  confirmed?: boolean;
}, doc?: Document): HTMLElement;
/** Caller replaces this region when real data, error, retry or recovery becomes available. */
export declare function createAsyncFeedback(options: {
  state?: GcAsyncState;
  label: string;
  rows?: number;
}, doc?: Document): HTMLElement;
/** Vertical layout position, not reading or task completion. */
export declare function scrollPercent(top: number, height: number, viewport: number): number;
/** Decode an already-authorized response. Byte count is decoded-body bytes, not wire size. Cancellation rejects promptly; underlying source cleanup may settle later. */
export declare function readTextStream(response: Response, options?: {
  signal?: AbortSignal;
  onChunk?: (text: string, bytes: number) => void;
  /** Defaults to 65536; hard maximum 16777216. */
  limit?: number;
}): Promise<{bytes: number; text: string}>;
export interface GcFeedbackController {
  refresh(): void;
  dispose(): void;
}
export declare function initScrollPosition(region: HTMLElement, options: {
  onChange: (percent: number) => void;
  axis?: "vertical" | "horizontal";
}): GcFeedbackController;
export declare function anchoredPopoverPosition(anchor: Pick<DOMRect, "left" | "right" | "top" | "bottom">,
  popup: {width: number; height: number}, viewport: {width: number; height: number},
  options?: {gap?: number; inset?: number; direction?: "ltr" | "rtl"}): {left: number; top: number};
export declare function initAnchoredPopover(trigger: HTMLElement, popup: HTMLElement, options?: {
  gap?: number; inset?: number;
}): GcFeedbackController;
export interface GcNotificationItem {
  id: string;
  title: string;
  group: string;
  read?: boolean;
}
export interface GcNotificationInbox {
  snapshot(): Array<Required<GcNotificationItem>>;
  readonly unreadCount: number;
  readonly canUndo: boolean;
  add(item: GcNotificationItem): boolean;
  read(id: string): boolean;
  markAllRead(): number;
  archive(id: string): boolean;
  undo(): boolean;
  dispose(): void;
}
/** In-memory, bounded advanced preview; caller owns authorization, persistence and delivery. */
export declare function createNotificationInbox(items?: GcNotificationItem[], options?: {
  capacity?: number;
}): GcNotificationInbox;
/** Descriptive, text-only tooltip; essential information must also be available without hover. */
export declare function initFeedbackTooltip(trigger: HTMLElement, tooltip: HTMLElement): GcFeedbackController;
