/** Deferred web preview: owns pane visibility and focus, not application state. */
export interface AdaptivePaneOptions {
 primary: HTMLElement;
 detail: HTMLElement;
 back: HTMLElement;
 heading: HTMLElement;
 returnTarget: () => HTMLElement | null | undefined;
 fallback: HTMLElement;
 media?: MediaQueryList;
 beforeHideDetail?: () => void;
}
export interface AdaptivePaneController {
 showPrimary(options?: {focus?: boolean}): void;
 showDetail(): boolean;
 setAvailable(value: boolean): void;
 destroy(): void;
}
export declare function initAdaptivePane(options: AdaptivePaneOptions): Readonly<AdaptivePaneController>;
