export type ReceiptState = "review" | "approved" | "running" | "complete" | "failed" | "declined" | "cancelled";
export interface Receipt {
  readonly operationId: string;
  readonly revision: number;
  readonly state: ReceiptState;
  readonly evidenceId: string | null;
  readonly done: number | null;
  readonly total: number | null;
}
export interface ReceiptReport {
  operationId: string;
  revision: number;
  state: ReceiptState;
  evidenceId?: string | null;
  done?: number | null;
  total?: number | null;
}
export function beginReceipt(operationId: string): Receipt;
export function applyReceipt(current: Receipt, report: ReceiptReport): Receipt;
