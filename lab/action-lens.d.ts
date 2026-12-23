import type {ActionRegistry,ActionResult} from "./action-registry.js";
import type {ActionSurfaceAdapter} from "./action-surfaces.js";
export interface LensContext {readonly key:string;readonly kind:string}
export interface LensRule {readonly id:string;readonly when:(context:LensContext)=>boolean;readonly reason:string;readonly label?:string|((context:LensContext)=>string)}
export interface LensProjection {readonly key:string|null;readonly items:readonly Readonly<{id:string;label:string;reason:string}>[]}
export function createActionLens(options:{registry:ActionRegistry;adapter:ActionSurfaceAdapter;context:()=>LensContext;rules:readonly LensRule[];limit?:1|2|3}):Readonly<{
 snapshot():LensProjection;
 invoke(projection:LensProjection,id:string,options?:{signal?:AbortSignal}):Promise<Readonly<{status:ActionResult|"stale"}>>;
 dispose():void;
}>;
