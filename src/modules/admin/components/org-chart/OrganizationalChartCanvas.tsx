"use client";

import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from "react";
import type { OrgChart, OrgChartHierarchyNode } from "d3-org-chart";
import type {
  OrgChartCanvasHandle,
  OrgChartDensity,
  OrgChartLayoutDirection,
  OrgChartNodeData,
  OrgChartNodeRenderLabels,
} from "./OrganizationalChartTypes";
import {
  ORG_CHART_NODE_HEIGHT,
  ORG_CHART_NODE_WIDTH,
  renderOrganizationalChartNodeHtml,
} from "./OrganizationalChartNode";

const DENSITY_CONFIG: Record<
  OrgChartDensity,
  { childrenMargin: number; siblingsMargin: number; neighbourMargin: number; compactBetween: number; compactPair: number }
> = {
  tight: { childrenMargin: 40, siblingsMargin: 14, neighbourMargin: 40, compactBetween: 16, compactPair: 52 },
  balanced: { childrenMargin: 56, siblingsMargin: 24, neighbourMargin: 64, compactBetween: 24, compactPair: 72 },
  spacious: { childrenMargin: 76, siblingsMargin: 36, neighbourMargin: 88, compactBetween: 36, compactPair: 96 },
};

export interface OrganizationalChartCanvasProps {
  data: OrgChartNodeData[];
  layout: OrgChartLayoutDirection;
  compact: boolean;
  density: OrgChartDensity;
  isRtl: boolean;
  isFullscreen: boolean;
  nodeLabels: OrgChartNodeRenderLabels;
  emptyLabel: string;
  onSelectNode: (node: OrgChartNodeData) => void;
}

export const OrganizationalChartCanvas = forwardRef<
  OrgChartCanvasHandle,
  OrganizationalChartCanvasProps
>(function OrganizationalChartCanvas(
  { data, layout, compact, density, isRtl, isFullscreen, nodeLabels, emptyLabel, onSelectNode },
  ref
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<OrgChart<OrgChartNodeData> | null>(null);
  const onSelectNodeRef = useRef(onSelectNode);
  const isRtlRef = useRef(isRtl);
  const nodeLabelsRef = useRef(nodeLabels);
  const dataRef = useRef(data);
  const lastDataSigRef = useRef<string>("");
  const lastLayoutRef = useRef<OrgChartLayoutDirection>(layout);
  const lastCompactRef = useRef<boolean>(compact);
  const lastDensityRef = useRef<OrgChartDensity>(density);
  const lastLabelsSigRef = useRef<string>("");
  const hasFittedInitialRef = useRef(false);

  onSelectNodeRef.current = onSelectNode;
  isRtlRef.current = isRtl;
  nodeLabelsRef.current = nodeLabels;
  dataRef.current = data;

  const dataSignature = useMemo(
    () =>
      data
        .map(
          (d) =>
            `${d.id}:${d.parentId || ""}:${d.fullName}:${d.titleFa}:${d.titleEn}:${d.matchedUsers.length}`
        )
        .join("|"),
    [data]
  );

  const labelsSignature = `${isRtl}:${nodeLabels.showDeptCode}:${nodeLabels.showLocation}:${nodeLabels.vacantLabel}`;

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
        const rootId = dataRef.current[0]?.id;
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
      exportPng: () => {
        chartRef.current?.exportImg({ full: true, scale: 3, save: true });
      },
      exportSvg: () => {
        chartRef.current?.exportSvg();
      },
    }),
    []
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

      const spacing = DENSITY_CONFIG[density];

      const chart = new D3OrgChart<OrgChartNodeData>()
        .container(containerRef.current)
        .nodeId((d) => d.id)
        .parentNodeId((d) => d.parentId)
        .nodeWidth(() => ORG_CHART_NODE_WIDTH)
        .nodeHeight(() => ORG_CHART_NODE_HEIGHT)
        .childrenMargin(() => spacing.childrenMargin)
        .siblingsMargin(() => spacing.siblingsMargin)
        .neighbourMargin(() => spacing.neighbourMargin)
        .compactMarginBetween(() => spacing.compactBetween)
        .compactMarginPair(() => spacing.compactPair)
        .rootMargin(36)
        .duration(300)
        .initialExpandLevel(2)
        .setActiveNodeCentered(false)
        .defaultFont("var(--font-base, 'Shabnam', 'Inter', system-ui, sans-serif)")
        .svgWidth(containerRef.current.clientWidth || 1000)
        .svgHeight(containerRef.current.clientHeight || 640)
        .nodeContent((d: OrgChartHierarchyNode<OrgChartNodeData>) =>
          renderOrganizationalChartNodeHtml(d, isRtlRef.current, nodeLabelsRef.current)
        )
        .buttonContent(({ node }) => {
          const count = node.data._directSubordinates || 0;
          const isExpanded = Boolean(node._expanded);
          const bg = isExpanded ? "#2563eb" : "var(--card)";
          const color = isExpanded ? "#ffffff" : "var(--foreground)";
          const border = isExpanded ? "#2563eb" : "var(--border)";
          return `
            <div style="font-family:var(--font-mono, monospace);display:inline-flex;align-items:center;justify-content:center;gap:3px;min-width:34px;height:22px;padding:0 7px;border-radius:9999px;background:${bg};color:${color};border:1px solid ${border};font-size:10px;font-weight:600;box-shadow:0 2px 5px rgba(0,0,0,0.1);cursor:pointer;">
              <span>${isExpanded ? "−" : "+"}</span>
              <span>${count}</span>
            </div>
          `;
        })
        .linkUpdate(function (d: OrgChartHierarchyNode<OrgChartNodeData>) {
          const isPath = Boolean(d._upToTheRootHighlighted);
          this.setAttribute("stroke", isPath ? "#2563eb" : "var(--muted-foreground)");
          this.setAttribute("stroke-width", isPath ? "2.5" : "1.5");
          this.setAttribute("stroke-opacity", isPath ? "0.95" : "0.45");
          this.setAttribute("fill", "none");
        })
        .onNodeClick((d: OrgChartHierarchyNode<OrgChartNodeData>) => {
          onSelectNodeRef.current(d.data);
        });

      chartRef.current = chart;

      const initialData = dataRef.current;
      if (initialData.length > 0) {
        lastDataSigRef.current = initialData
          .map(
            (d) =>
              `${d.id}:${d.parentId || ""}:${d.fullName}:${d.titleFa}:${d.titleEn}:${d.matchedUsers.length}`
          )
          .join("|");
        lastLabelsSigRef.current = labelsSignature;
        chart
          .data(initialData.map((d) => ({ ...d })))
          .layout(layout)
          .compact(compact)
          .render();

        if (!hasFittedInitialRef.current) {
          hasFittedInitialRef.current = true;
          setTimeout(() => {
            chartRef.current?.fit({ animate: false, scale: true });
          }, 100);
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

  // Controlled updates: preserve expanded branches & only re-render when structure/layout/display changes
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    if (data.length === 0) {
      lastDataSigRef.current = "";
      if (containerRef.current) {
        containerRef.current.innerHTML = "";
      }
      return;
    }

    const dataChanged = dataSignature !== lastDataSigRef.current;
    const layoutChanged =
      layout !== lastLayoutRef.current ||
      compact !== lastCompactRef.current ||
      density !== lastDensityRef.current;
    const labelsChanged = labelsSignature !== lastLabelsSigRef.current;

    if (!dataChanged && !layoutChanged && !labelsChanged) {
      return;
    }

    const spacing = DENSITY_CONFIG[density];

    if (dataChanged) {
      const expandedIds = new Set<string>();
      const state = chart.getChartState();
      const allNodes = state?.allNodes as Array<OrgChartHierarchyNode<OrgChartNodeData>> | undefined;
      if (Array.isArray(allNodes)) {
        for (const n of allNodes) {
          if (n.data?._expanded || n._expanded) {
            if (n.data?.id) expandedIds.add(n.data.id);
          }
        }
      }

      const nextData = data.map((item) => ({
        ...item,
        ...(expandedIds.has(item.id) ? { _expanded: true } : {}),
      }));

      lastDataSigRef.current = dataSignature;
      lastLayoutRef.current = layout;
      lastCompactRef.current = compact;
      lastDensityRef.current = density;
      lastLabelsSigRef.current = labelsSignature;

      chart
        .data(nextData)
        .layout(layout)
        .compact(compact)
        .childrenMargin(() => spacing.childrenMargin)
        .siblingsMargin(() => spacing.siblingsMargin)
        .neighbourMargin(() => spacing.neighbourMargin)
        .compactMarginBetween(() => spacing.compactBetween)
        .compactMarginPair(() => spacing.compactPair)
        .nodeContent((d: OrgChartHierarchyNode<OrgChartNodeData>) =>
          renderOrganizationalChartNodeHtml(d, isRtl, nodeLabels)
        )
        .render();

      if (!hasFittedInitialRef.current) {
        hasFittedInitialRef.current = true;
        setTimeout(() => {
          chartRef.current?.fit({ animate: false, scale: true });
        }, 100);
      }
    } else {
      lastLayoutRef.current = layout;
      lastCompactRef.current = compact;
      lastDensityRef.current = density;
      lastLabelsSigRef.current = labelsSignature;

      chart
        .layout(layout)
        .compact(compact)
        .childrenMargin(() => spacing.childrenMargin)
        .siblingsMargin(() => spacing.siblingsMargin)
        .neighbourMargin(() => spacing.neighbourMargin)
        .compactMarginBetween(() => spacing.compactBetween)
        .compactMarginPair(() => spacing.compactPair)
        .nodeContent((d: OrgChartHierarchyNode<OrgChartNodeData>) =>
          renderOrganizationalChartNodeHtml(d, isRtl, nodeLabels)
        )
        .render();

      if (layoutChanged) {
        chart.fit({ animate: true, scale: true });
      }
    }
  }, [data, dataSignature, layout, compact, density, isRtl, nodeLabels, labelsSignature]);

  return (
    <div
      className={
        isFullscreen
          ? "relative w-full flex-1 min-h-0 rounded-2xl border border-border/60 bg-card/70 shadow-inner overflow-hidden"
          : "relative w-full h-[640px] sm:h-[700px] rounded-3xl border border-border/60 bg-card/60 shadow-inner overflow-hidden"
      }
    >
      {data.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground pointer-events-none">
          {emptyLabel}
        </div>
      )}
      <div
        ref={containerRef}
        dir="ltr"
        style={{ fontFamily: "var(--font-base, 'Shabnam', 'Inter', system-ui, sans-serif)" }}
        className="w-full h-full cursor-grab active:cursor-grabbing [&_.svg-chart-container]:w-full [&_.svg-chart-container]:h-full"
      />
    </div>
  );
});
