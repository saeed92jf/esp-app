import * as echarts from "echarts/core";
import {
  BarChart,
  LineChart,
  PieChart,
  GaugeChart,
  HeatmapChart,
  TreemapChart,
  RadarChart,
  FunnelChart,
  ScatterChart,
} from "echarts/charts";
import {
  TitleComponent,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  VisualMapComponent,
  DatasetComponent,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";

let isRegistered = false;

export function ensureEChartsRegistered() {
  if (isRegistered) return;
  echarts.use([
    BarChart,
    LineChart,
    PieChart,
    GaugeChart,
    HeatmapChart,
    TreemapChart,
    RadarChart,
    FunnelChart,
    ScatterChart,
    TitleComponent,
    TooltipComponent,
    GridComponent,
    LegendComponent,
    VisualMapComponent,
    DatasetComponent,
    CanvasRenderer,
  ]);
  isRegistered = true;
}

export function initEChart(el: HTMLElement): echarts.ECharts {
  ensureEChartsRegistered();
  return echarts.init(el, undefined, { renderer: "canvas" });
}

export type { EChartsCoreOption as EChartsOption } from "echarts/core";
