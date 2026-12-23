/** Advanced preview; not a package export. */
export type ActionSurface = "palette" | "toolbar" | "menu" | "shortcut" | "bulk" | "lens";
export type ActionState = "enabled" | "disabled" | "planned" | "in-development" | "unavailable" | "hidden";
export type ActionResult = "completed" | "cancelled" | "failed" | "busy" | Exclude<ActionState, "enabled" | "hidden">;
export interface ActionDescriptor {
  readonly id: string;
  readonly label: string;
  readonly keywords?: string;
  readonly surfaces: readonly ActionSurface[];
  readonly run: (context: {signal: AbortSignal}) => void | "cancelled" | Promise<void | "cancelled">;
}
export interface ActionRegistry {
  list(options: {surface: ActionSurface; query?: string}): readonly Readonly<{id: string; label: string; keywords: string; state: Exclude<ActionState,"hidden">; busy: boolean}>[];
  invoke(id: string, options: {surface: ActionSurface; signal?: AbortSignal}): Promise<Readonly<{status: ActionResult}>>;
}
export function createActionRegistry(options: {actions: readonly ActionDescriptor[]; availability: (id:string) => ActionState}): ActionRegistry;
export function createPaletteActionHandler(registry: ActionRegistry): (button: HTMLButtonElement, context: {signal: AbortSignal}) => Promise<void>;
