/** Preview-only local attachment metadata. Not upload validation. */
export interface AttachmentMetadata {
 readonly id: number;
 readonly name: string;
 readonly size: number;
 readonly type: string;
}
export interface AttachmentSelectionResult {
 readonly items: readonly AttachmentMetadata[];
 readonly rejected: number;
}
export interface AttachmentSelection {
 add(files: Iterable<File | null | undefined>): AttachmentSelectionResult;
 remove(id: number): boolean;
 clear(): void;
 snapshot(): readonly AttachmentMetadata[];
 files(): readonly File[];
}
export declare function createAttachmentSelection(options?: {maxFiles?: number; maxBytes?: number}): AttachmentSelection;
