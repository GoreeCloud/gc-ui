import type {ActionRegistry,ActionSurface,ActionResult,ActionState} from "./action-registry.js";
export type ActionOutcome = Readonly<{status:ActionResult}>;
export interface ActionControlBinding {
  id:string; button:HTMLButtonElement; label:HTMLElement; detail?:HTMLElement;
}
export interface ActionSurfaceAdapter {
  invoke(id:string, options:{surface:ActionSurface;signal?:AbortSignal}):Promise<ActionOutcome>;
  handler(surface:ActionSurface, attribute:"data-gc-command"|"data-aw-action"|"data-gc-action"):
    (button:HTMLButtonElement, context:{signal:AbortSignal})=>Promise<void>;
  project(surface:ActionSurface, bindings:ActionControlBinding[], options:{
    stateText:Partial<Record<ActionState,string>>;busyText?:string;
  }):void;
}
export function createActionSurfaceAdapter(registry:ActionRegistry, options?:{onChange?:()=>void}):ActionSurfaceAdapter;
export function bindActionShortcuts(root:HTMLElement,adapter:ActionSurfaceAdapter,options:{
  bindings:readonly {id:string;key:string;shift?:boolean}[];
  isActive?:()=>boolean;onOutcome?:(outcome:ActionOutcome,id:string)=>void;
}):Readonly<{dispose():void}>;
