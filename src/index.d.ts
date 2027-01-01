export type { WindowCommandAction, WindowCommandContext, WindowCommandNodesController } from "./window-command-nodes.js";
export { initWindowCommandNodes } from "./window-command-nodes.js";
export type GcMode = "auto" | "light" | "dark";
export type GcAccent = "neutral" | "iris" | "lagoon" | "ember" | "moss";
export type GcContrast = "normal" | "more";
export type GcTransparency = "auto" | "reduce";
export type GcGlass = "auto" | "on" | "off";
export declare const ACCENTS: readonly GcAccent[];
export declare const MODES: readonly GcMode[];
export declare const TRANSPARENCY_MODES: readonly GcTransparency[];
export declare const GLASS_MODES: readonly GcGlass[];
export declare function contrastRatio(a: string, b: string): number;
export declare function getAccentColor(accent: GcAccent, mode?: "light" | "dark"): string;
export declare function deriveAccent(hex: string, mode?: "light" | "dark"): Readonly<{
  brand: string; onBrand: string; brandContainer: string; onBrandContainer: string;
}>;
export declare function applyTheme(root: HTMLElement, options?: { mode?: GcMode; accent?: GcAccent; contrast?: GcContrast; transparency?: GcTransparency; glass?: GcGlass; customAccent?: string }): { mode: GcMode; accent: GcAccent; contrast: GcContrast };
export declare const ICON_NAMES: readonly string[];
export declare function hasIcon(name: string): boolean;
export declare function iconSvg(name: string, options?: { size?: number; decorative?: boolean }): string;
export declare function defineCustomElements(registry?: CustomElementRegistry): boolean;
export declare function initTabs(tablist: HTMLElement): () => void;
export declare function openDialog(dialog: HTMLDialogElement, invoker?: HTMLElement | null): void;
export declare function closeDialog(dialog: HTMLDialogElement): void;
export declare function toast(message: string, options?: { region?: HTMLElement; kind?: "info" | "positive" | "warning" | "negative"; duration?: number }): HTMLElement;
export declare function bindThemeControls(root: HTMLElement, modeElement?: HTMLSelectElement, accentElement?: HTMLSelectElement): () => void;

export declare function initAccordion(container: HTMLElement, options?: { single?: boolean }): () => void;
export declare function initToggleGroup(container: HTMLElement, options?: { onChange?: (button: HTMLButtonElement) => void }): () => void;
export declare function bindRangeOutput(input: HTMLInputElement, output: HTMLOutputElement, options?: { format?: (value: string) => string }): () => void;
export declare function initDrawer(dialog: HTMLDialogElement, openButton: HTMLElement, closeButton: HTMLElement): () => void;
export declare function createThemeController(root: HTMLElement, options?: { mode?: GcMode; accent?: GcAccent; contrast?: GcContrast; transparency?: GcTransparency; glass?: GcGlass; customAccent?: string }): { update: (options?: { mode?: GcMode; accent?: GcAccent; contrast?: GcContrast; transparency?: GcTransparency; glass?: GcGlass; customAccent?: string | null }) => { mode: GcMode; accent: GcAccent; contrast: GcContrast }; dispose: () => void };

export declare function matchesCommand(query: string, label: string, keywords?: string): boolean;
export declare function initCommandPalette(dialog: HTMLDialogElement, options: {
  trigger?: HTMLElement | null;
  shortcut?: boolean;
  observeMutations?: boolean;
  onSelect: (button: HTMLButtonElement, context: { signal: AbortSignal }) => void | Promise<void>;
}): { open: () => void; close: () => void; refresh: () => void; dispose: () => void };

export declare function initActionMenu(trigger: HTMLElement, menu: HTMLElement, options: {
  onSelect: (item: HTMLButtonElement, context: { signal: AbortSignal }) => void | Promise<void>;
}): { open: (last?: boolean) => void; openAt: (x: number, y: number) => void; close: (returnFocus?: boolean) => void; dispose: () => void };

export declare function initSortableTable(table: HTMLTableElement, options?: {
  locale?: string;
  onSort?: (state: {column: number | null; direction: "ascending" | "descending" | "none"; rows: HTMLTableRowElement[]}) => void;
}): { sortBy: (column: number, direction?: "ascending" | "descending") => void; reset: () => void; refresh: () => number; dispose: () => void };

export declare function initTreeView(tree: HTMLElement, options?: {
  onSelect?: (item: HTMLElement) => void;
  onActivate?: (item: HTMLElement) => void;
  locale?: string;
}): { select: (item: HTMLElement) => boolean; refresh: () => boolean; expand: (item: HTMLElement) => boolean; collapse: (item: HTMLElement) => boolean; dispose: () => void };

export declare function initCombobox(input: HTMLInputElement, list: HTMLElement, options?: {
  onSelect?: (option: HTMLElement, value: string) => void | Promise<void>;
}): { open: () => void; close: () => void; refresh: () => void; dispose: () => void };

export declare function initBottomNavigation(nav: HTMLElement, options?: {
  onNavigate?: (link: HTMLAnchorElement) => boolean | void;
  content?: HTMLElement;
}): { select: (link: HTMLAnchorElement) => boolean; sync: () => void; dispose: () => void };

/** Tablet/desktop rail that collapses to icon-only destinations; native links navigate. */
export declare function initNavigationRail(rail: HTMLElement, options?: {
  collapsed?: boolean;
  unknownRoute?: "preserve" | "clear";
}): {
  readonly collapsed: boolean;
  setCollapsed: (collapsed: boolean) => boolean;
  toggle: () => boolean;
  sync: () => void;
  dispose: () => void;
};

/** A sidebar for phones on a native modal dialog. It opens over the page, or moves the page aside. */
export declare function initSidebar(sidebar: HTMLDialogElement, opener: HTMLButtonElement, options?: {
  /** The page beside it. Needed with aside, as a gc-sidebar-page. With stay it makes room, and is the body when left out. */
  page?: HTMLElement;
  aside?: boolean;
  /** Let the back action close it in browsers that do not do that themselves. Uses one history entry while it is open. */
  back?: boolean;
  /** Stay open beside the page where there is room: true from 840px, or a media query. */
  stay?: boolean | string;
}): { readonly isOpen: boolean; readonly stays: boolean; open: () => boolean; close: () => boolean; dispose: () => void };

/** Intercepts intentionally planned native controls and announces honest availability. */
export declare function initAvailabilityFeedback(root: HTMLElement | Document, options?: {
  region?: HTMLElement;
  notify?: (message: string) => void;
}): () => void;
export { SIGNAL_STATES, SIGNAL_FILTERS, summarizeSignals, initSignalBoard } from "./signal-board.js";
export type { GcSignalState, GcSignalFilter } from "./signal-board.js";

export { BADGE_FAMILIES, FEEDBACK_TONES, ASYNC_STATES, STATUS_TONES, createBadge, createStatusIndicator, createCountBadge, createTaskProgress, createAsyncFeedback } from "./feedback.js";
export type { GcBadgeFamily, GcFeedbackTone, GcAsyncState, GcStatusState } from "./feedback.js";
