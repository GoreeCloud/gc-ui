/** Local in-memory membership history; advanced preview only. */
export interface MembershipSnapshot {
 readonly revision:number; readonly members:readonly string[];
 readonly canUndo:boolean; readonly canRedo:boolean;
 readonly undoLabel:string|null; readonly redoLabel:string|null;
}
export interface MembershipResult {
 readonly status:"changed"|"unchanged"|"stale"|"unavailable";
 readonly changed:number; readonly snapshot:MembershipSnapshot;
}
export interface MembershipHistory {
 snapshot():MembershipSnapshot;
 apply(operation:{ids:readonly string[];member:boolean;label:string;expectedRevision:number}):MembershipResult;
 undo(expectedRevision:number):MembershipResult;
 redo(expectedRevision:number):MembershipResult;
 dispose():void;
}
export function createMembershipHistory(options:{ids:readonly string[];initial?:readonly string[];limit?:number}):MembershipHistory;
