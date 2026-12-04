export type ChartType = "line" | "area" | "stacked" | "radial" | "heatmap";
export const CHART_TYPES: readonly ChartType[];
export interface ChartPoint { readonly x: number; readonly y: number; readonly value: number }
export interface ChartData {
  readonly points: readonly ChartPoint[];
  readonly total: number;
  readonly maximum: number;
  readonly capacity: number;
}
export function chartData(values: readonly number[], maximum?: number): ChartData;
export function renderChart(svg: SVGSVGElement, type: ChartType, values: readonly number[]): void;
