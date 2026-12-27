/** Experimental source contract; lab-only; excluded from package. */
export type RefreshOutcome<T> = { state: "updated"; value: T } |
  { state: "unchanged" | "offline" | "permission-denied" | "error" };
export type RefreshResult = RefreshOutcome<unknown>["state"] | "timed-out" | "cancelled";
export type RefreshState = RefreshResult | "idle" | "refreshing";
export interface RefreshOptions<T> {
  load(context: { signal: AbortSignal }): RefreshOutcome<T> | Promise<RefreshOutcome<T>>;
  /** Synchronous application of current data; never mutate view in load. */
  commit(value: T): void;
  timeoutMs?: number;
}
export interface RefreshController {
  refresh(): Promise<RefreshResult>;
  cancel(): void;
  dispose(): void;
  readonly busy: boolean;
}
export declare function createRefreshController<T>(options: RefreshOptions<T> & {
  onState?: (state: RefreshState) => void;
}): RefreshController & { readonly state: RefreshState };
export declare function initContentRefresh<T>(options: RefreshOptions<T> & {
  region: HTMLElement;
  status: HTMLElement;
  /** Milliseconds between quiet updates, at least 15000. 0 or left out: none. */
  every?: number;
  touch?: boolean;
  threshold?: number;
  labels?: Partial<Record<RefreshState | "pulling" | "ready", string>>;
}): RefreshController;
