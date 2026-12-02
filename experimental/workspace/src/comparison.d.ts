export const DAY_LABELS: readonly string[];
export interface Comparison {
  readonly primary: number;
  readonly baseline: number;
  readonly delta: number;
  readonly daily: { readonly label: string; readonly primary: number; readonly baseline: number; readonly delta: number };
}
export function compareSeries(primary: readonly number[], baseline: readonly number[], day: number): Comparison;
export function renderComparison(svg: SVGSVGElement, primary: readonly number[], baseline: readonly number[], day: number, options?: { compare?: boolean; type?: "line" | "area" }): Comparison;
