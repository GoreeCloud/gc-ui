export type ClipboardMime = "text/plain" | "text/html" | "text/markdown" | "text/uri-list" |
  "text/csv" | "application/json" | "image/png" | "image/jpeg" | "image/webp";
export type ClipboardItem = { mime: ClipboardMime; data: string | Uint8Array; sensitive?: boolean };
export interface TextClipboard {
  readText(): string | null | Promise<string | null>;
  writeText(text: string): void | Promise<void>;
}
export interface PrivateClipboard extends TextClipboard {
  write(item: ClipboardItem): void;
  read(): Readonly<{ mime: ClipboardMime; data: string | Uint8Array }> | null;
  clear(): void;
  dispose(): void;
}
export declare function createPrivateClipboard(options?: { maxBytes?: number; ttlMs?: number }): PrivateClipboard;
export declare function createSystemTextClipboard(clipboard: Pick<Clipboard, "readText" | "writeText">): TextClipboard;
export type TextClipboardAction = "copy" | "cut" | "paste" | "copy-all" | "select-all" | "clear-selection";
export interface ClipboardActionController {
  available(): string[];
  execute(action: string, context?: { signal?: AbortSignal }): void | Promise<void>;
}
export declare function createTextClipboardActions(target: HTMLInputElement | HTMLTextAreaElement, options: {
  clipboard: TextClipboard;
  authorize(action: TextClipboardAction): boolean;
  maxPasteBytes?: number;
}): ClipboardActionController & { dispose(): void };
export declare function initClipboardContextMenu(trigger: HTMLElement, menu: HTMLElement, options: {
  surface: HTMLElement;
  controller: ClipboardActionController;
  openOnSelection?: boolean;
}): { openAt(x: number, y: number): boolean; open(): boolean; close(returnFocus?: boolean): void; dispose(): void };
/** Opt-in, per-control keyboard routing; does not fall through to the OS clipboard. */
export declare function bindTextClipboardShortcuts(surface: HTMLInputElement | HTMLTextAreaElement, options: {
  controller: ClipboardActionController;
  onError?: () => void;
}): () => void;

export declare function createReadOnlyClipboardActions(surface: HTMLElement, options: {
  clipboard: Pick<TextClipboard, "writeText">;
  authorize(action: "copy" | "copy-all" | "select-all" | "clear-selection"): boolean;
  readAll?: () => string;
  maxBytes?: number;
}): ClipboardActionController & { dispose(): void };
