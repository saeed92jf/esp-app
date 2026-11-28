"use client";

import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import type { OrgChart, OrgChartHierarchyNode } from "d3-org-chart";
import type {
  OrgChartCanvasHandle,
  OrgChartLayoutDirection,
  OrgChartNodeData,
  OrgChartNodeRenderLabels,
} from "./OrganizationalChartTypes";
import {
  ORG_CHART_NODE_HEIGHT,
  ORG_CHART_NODE_WIDTH,
  renderOrganizationalChartNodeHtml,
} from "./OrganizationalChartNode";

export interface OrganizationalChartCanvasProps {
  data: OrgChartNodeData[];
  layout: OrgChartLayoutDirection;
  compact: boolean;
  isRtl: boolean;
  nodeLabels: OrgChartNodeRenderLabels;
  emptyLabel: string;
  onSelectNode: (node: OrgChartNodeData) => void;
}

export const OrganizationalChartCanvas = forwardRef<
  OrgChartCanvasHandle,
  OrganizationalChartCanvasProps
>(function OrganizationalChartCanvas(
  { data, layout, compact, isRtl, nodeLabels, emptyLabel, onSelectNode },
  ref
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<OrgChart<OrgChartNodeData> | null>(null);
  const onSelectNodeRef = useRef(onSelectNode);
  const isRtlRef = useRef(isRtl);
  const nodeLabelsRef = useRef(nodeLabels);
  const hasFittedInitialRef = useRef(false);

  onSelectNodeRef.current = onSelectNode;
  isRtlRef.current = isRtl;
  nodeLabelsRef.current = nodeLabels;

  useImperativeHandle(
    ref,
    () => ({
      zoomIn: () => {
        chartRef.current?.zoomIn();
      },
      zoomOut: () => {
        chartRef.current?.zoomOut();
      },
      fit: () => {
        chartRef.current?.fit({ animate: true, scale: true });
      },
      centerChart: () => {
        const rootId = data[0]?.id;
        if (rootId && chartRef.current) {
          chartRef.current.setCentered(rootId).render();
        } else {
          chartRef.current?.fit({ animate: true, scale: true });
        }
      },
      centerNode: (nodeId: string) => {
        chartRef.current?.setCentered(nodeId).render();
      },
      expandAll: () => {
        chartRef.current?.expandAll().fit({ animate: true, scale: true });
      },
      collapseAll: () => {
        chartRef.current?.collapseAll().fit({ animate: true, scale: true });
      },
      highlightPath: (nodeId: string) => {
        if (!chartRef.current) return;
        chartRef.current
          .clearHighlighting()
          .setUpToTheRootHighlighted(nodeId)
          .setCentered(nodeId)
          .render();
      },
      highlightNode: (nodeId: string) => {
        if (!chartRef.current) return;
        chartRef.current
          .clearHighlighting()
          .setHighlighted(nodeId)
          .setCentered(nodeId)
          .render();
      },
      clearHighlight: () => {
        chartRef.current?.clearHighlighting();
      },
    }),
    [data]
  );

  // Initialize d3-org-chart once on mount in browser environment & clean up on unmount
  useEffect(() => {
    let isMounted = true;
    const containerEl = containerRef.current;
    if (!containerEl) return;

    let resizeObserver: ResizeObserver | null = null;

    (async () => {
      const { OrgChart: D3OrgChart } = await import("d3-org-chart");
      if (!isMounted || !containerRef.current) return;

      const chart = new D3OrgChart<OrgChartNodeData>()
        .container(containerRef.current)
        .nodeId((d) => d.id)
        .parentNodeId((d) => d.parentId)
        .nodeWidth(() => ORG_CHART_NODE_WIDTH)
        .nodeHeight(() => ORG_CHART_NODE_HEIGHT)
        .childrenMargin(() => 56)
        .siblingsMargin(() => 24)
        .neighbourMargin(() => 64)
        .compactMarginBetween(() => 24)
        .compactMarginPair(() => 72)
        .rootMargin(36)
        .duration(350)
        .initialExpandLevel(2)
        .setActiveNodeCentered(true)
        .defaultFont("inherit")
        .svgWidth(containerRef.current.clientWidth || 1000)
        .svgHeight(containerRef.current.clientHeight || 620)
        .nodeContent((d: OrgChartHierarchyNode<OrgChartNodeData>) =>
          renderOrganizationalChartNodeHtml(d, isRtlRef.current, nodeLabelsRef.current)
        )
        .buttonContent(({ node }) => {
          const count = node.data._directSubordinates || 0;
          const isExpanded = Boolean(node._expanded);
          const bg = isExpanded ? "#2563eb" : "hsl(var(--card))";
          const color = isExpanded ? "#ffffff" : "hsl(var(--foreground))";
          const border = isExpanded ? "#2563eb" : "hsl(var(--border))";
          return `
            <div style="display:inline-flex;align-items:center;justify-content:center;gap:3px;min-width:34px;height:22px;padding:0 7px;border-radius:9999px;background:${bg};color:${color};border:1.5px solid ${border};font-size:10px;font-weight:700;box-shadow:0 2px 6px rgba(0,0,0,0.1);cursor:pointer;">
              <span>${isExpanded ? "−" : "+"}</span>
              <span>${count}</span>
            </div>
          `;
        })
        .linkUpdate(function (d: OrgChartHierarchyNode<OrgChartNodeData>) {
          const isPath = Boolean(d._upToTheRootHighlighted);
          this.setAttribute("stroke", isPath ? "#2563eb" : "hsl(var(--border))");
          this.setAttribute("stroke-width", isPath ? "2.5" : "1.5");
          this.setAttribute("stroke-opacity", isPath ? "0.95" : "0.85");
        })
        .onNodeClick((d: OrgChartHierarchyNode<OrgChartNodeData>) => {
          onSelectNodeRef.current(d.data);
        });

      chartRef.current = chart;

      if (data.length > 0) {
        chart.data(data).layout(layout).compact(compact).render();
        if (!hasFittedInitialRef.current) {
          hasFittedInitialRef.current = true;
          setTimeout(() => {
            chartRef.current?.fit({ animate: false, scale: true });
          }, 80);
        }
      }

      if (typeof ResizeObserver !== "undefined" && containerRef.current) {
        resizeObserver = new ResizeObserver((entries) => {
          const entry = entries[0];
          if (!entry || !chartRef.current) return;
          const { width, height } = entry.contentRect;
          if (width > 100 && height > 100) {
            chartRef.current.svgWidth(width).svgHeight(height);
          }
        });
        resizeObserver.observe(containerRef.current);
      }
    })();

    return () => {
      isMounted = false;
      resizeObserver?.disconnect();
      chartRef.current = null;
      if (containerEl) {
        containerEl.innerHTML = "";
      }
    };
    // Only initialize once per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Controlled updates when data, layout, compact, or locale labels change
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    if (data.length === 0) {
      if (containerRef.current) {
        containerRef.current.innerHTML = "";
      }
      return;
    }

    chart
      .data(data)
      .layout(layout)
      .compact(compact)
      .nodeContent((d: OrgChartHierarchyNode<OrgChartNodeData>) =>
        renderOrganizationalChartNodeHtml(d, isRtl, nodeLabels)
      )
      .render();
  }, [data, layout, compact, isRtl, nodeLabels]);

  return (
    <div className="relative w-full h-[640px] sm:h-[700px] rounded-3xl border border-border/60 bg-card/60 shadow-inner overflow-hidden">
      {data.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground pointer-events-none">
          {emptyLabel}
        </div>
      )}
      <div
        ref={containerRef}
        dir="ltr"
        className="w-full h-full cursor-grab active:cursor-grabbing [&_.svg-chart-container]:w-full [&_.svg-chart-container]:h-full"
      />
    </div>
  );
});
