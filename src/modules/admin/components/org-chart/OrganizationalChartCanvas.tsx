"use client";

import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { SpinnerGap as Loader2 } from "@phosphor-icons/react";
import type { OrgChart, OrgChartHierarchyNode } from "d3-org-chart";
import type {
  OrgChartCanvasHandle,
  OrgChartDensity,
  OrgChartLayoutDirection,
  OrgChartNodeData,
  OrgChartNodeRenderLabels,
} from "./OrganizationalChartTypes";
import {
  getOrgChartNodeHeight,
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
  nodeLabels: OrgChartNodeRenderLabels;
  emptyLabel: string;
  onSelectNode: (node: OrgChartNodeData) => void;
}

function injectComputedExportStyles(container: HTMLElement | null): (() => void) | null {
  if (!container || typeof window === "undefined") return null;
  const svg = container.querySelector("svg");
  if (!svg) return null;

  const rootStyle = window.getComputedStyle(document.documentElement);
  const bg = rootStyle.getPropertyValue("--background").trim() || "#ffffff";
  const card = rootStyle.getPropertyValue("--card").trim() || "#ffffff";
  const fg = rootStyle.getPropertyValue("--foreground").trim() || "#0f172a";
  const muted = rootStyle.getPropertyValue("--muted").trim() || "#f1f5f9";
  const mutedFg = rootStyle.getPropertyValue("--muted-foreground").trim() || "#64748b";
  const border = rootStyle.getPropertyValue("--border").trim() || "#e2e8f0";
  const primary = rootStyle.getPropertyValue("--primary").trim() || "#2563eb";
  const fontBase =
    rootStyle.getPropertyValue("--font-base").trim() ||
    "'Shabnam', 'Inter', system-ui, -apple-system, sans-serif";
  const fontMono =
    rootStyle.getPropertyValue("--font-mono").trim() || "ui-monospace, SFMono-Regular, monospace";

  const styleEl = document.createElementNS("http://www.w3.org/2000/svg", "style");
  styleEl.setAttribute("data-export-vars", "true");
  styleEl.textContent = `
    svg, :root {
      --background: ${bg};
      --card: ${card};
      --foreground: ${fg};
      --muted: ${muted};
      --muted-foreground: ${mutedFg};
      --border: ${border};
      --primary: ${primary};
      --font-base: ${fontBase};
      --font-mono: ${fontMono};
      font-family: ${fontBase};
      background-color: ${bg};
    }
    path.link {
      fill: none !important;
      stroke: ${mutedFg};
    }
    foreignObject, foreignObject * {
      font-family: ${fontBase};
    }
  `;

  svg.insertBefore(styleEl, svg.firstChild);

  return () => {
    styleEl.remove();
  };
}

function buildChartDataSignature(nodes: OrgChartNodeData[]): string {
  return nodes
    .map((d) => {
      const holders = d.matchedUsers
        .map((u) => `${u.id}:${u.avatar ? "1" : "0"}`)
        .join(",");
      const entries = (d.memberEntries || [])
        .map((m) => `${m.text}:${m.roleLabel || ""}:${m.isVacant ? "1" : "0"}`)
        .join(",");
      return `${d.id}:${d.parentId || ""}:${d.isVacant ? "1" : "0"}:${d.isInactive ? "1" : "0"}:${d.fullName}:${d.titleFa}:${d.titleEn}:${holders}:${entries}`;
    })
    .join("|");
}

export const OrganizationalChartCanvas = forwardRef<
  OrgChartCanvasHandle,
  OrganizationalChartCanvasProps
>(function OrganizationalChartCanvas(
  { data, layout, compact, density, isRtl, nodeLabels, emptyLabel, onSelectNode },
  ref
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<OrgChart<OrgChartNodeData> | null>(null);
  const [isChartReady, setIsChartReady] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const onSelectNodeRef = useRef(onSelectNode);
  const isRtlRef = useRef(isRtl);
  const nodeLabelsRef = useRef(nodeLabels);
  const dataRef = useRef(data);
  const hasActiveHighlightRef = useRef(false);
  const lastDataSigRef = useRef<string>("");
  const lastLayoutRef = useRef<OrgChartLayoutDirection>(layout);
  const lastCompactRef = useRef<boolean>(compact);
  const lastDensityRef = useRef<OrgChartDensity>(density);
  const lastLabelsSigRef = useRef<string>("");
  const hasFittedInitialRef = useRef(false);

  onSelectNodeRef.current = onSelectNode;
  isRtlRef.current = isRtl;
  nodeLabelsRef.current = {
    ...nodeLabels,
    hasActiveHighlight: hasActiveHighlightRef.current,
    highlightQuery: nodeLabelsRef.current?.highlightQuery || "",
    highlightedTargetId: nodeLabelsRef.current?.highlightedTargetId || "",
  };
  dataRef.current = data;

  const dataSignature = useMemo(() => buildChartDataSignature(data), [data]);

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
      highlightPath: (nodeId: string, highlightQuery?: string) => {
        if (!chartRef.current) return;
        hasActiveHighlightRef.current = true;
        nodeLabelsRef.current = {
          ...nodeLabelsRef.current,
          hasActiveHighlight: true,
          highlightQuery: highlightQuery || "",
          highlightedTargetId: nodeId,
        };
        chartRef.current
          .clearHighlighting()
          .setUpToTheRootHighlighted(nodeId)
          .setCentered(nodeId)
          .nodeContent((d: OrgChartHierarchyNode<OrgChartNodeData>) =>
            renderOrganizationalChartNodeHtml(d, isRtlRef.current, nodeLabelsRef.current)
          )
          .render();
      },
      highlightNode: (nodeId: string) => {
        if (!chartRef.current) return;
        hasActiveHighlightRef.current = true;
        nodeLabelsRef.current = {
          ...nodeLabelsRef.current,
          hasActiveHighlight: true,
          highlightQuery: "",
          highlightedTargetId: nodeId,
        };
        chartRef.current
          .clearHighlighting()
          .setHighlighted(nodeId)
          .setCentered(nodeId)
          .nodeContent((d: OrgChartHierarchyNode<OrgChartNodeData>) =>
            renderOrganizationalChartNodeHtml(d, isRtlRef.current, nodeLabelsRef.current)
          )
          .render();
      },
      clearHighlight: () => {
        if (!chartRef.current) return;
        const wasActive = hasActiveHighlightRef.current;
        hasActiveHighlightRef.current = false;
        nodeLabelsRef.current = {
          ...nodeLabelsRef.current,
          hasActiveHighlight: false,
          highlightQuery: "",
          highlightedTargetId: "",
        };
        chartRef.current.clearHighlighting();
        if (wasActive) {
          chartRef.current
            .nodeContent((d: OrgChartHierarchyNode<OrgChartNodeData>) =>
              renderOrganizationalChartNodeHtml(d, isRtlRef.current, nodeLabelsRef.current)
            )
            .render();
        }
      },
      exportPng: () => {
        if (!chartRef.current || !containerRef.current) return;
        setIsExporting(true);
        setTimeout(() => {
          if (!chartRef.current || !containerRef.current) {
            setIsExporting(false);
            return;
          }
          const cleanup = injectComputedExportStyles(containerRef.current);
          const bg =
            window.getComputedStyle(document.documentElement).getPropertyValue("--background").trim() ||
            "#ffffff";
          let finished = false;
          const finishExport = () => {
            if (finished) return;
            finished = true;
            cleanup?.();
            setIsExporting(false);
          };
          try {
            chartRef.current.exportImg({
              full: true,
              scale: 4,
              save: true,
              backgroundColor: bg,
            });
          } catch {
            finishExport();
          }
          setTimeout(finishExport, 1600);
        }, 60);
      },
      exportSvg: () => {
        if (!chartRef.current) return;
        const cleanup = injectComputedExportStyles(containerRef.current);
        chartRef.current.exportSvg();
        cleanup?.();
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
        .nodeHeight((d) => getOrgChartNodeHeight(d.data))
        .childrenMargin(() => spacing.childrenMargin)
        .siblingsMargin(() => spacing.siblingsMargin)
        .neighbourMargin(() => spacing.neighbourMargin)
        .compactMarginBetween(() => spacing.compactBetween)
        .compactMarginPair(() => spacing.compactPair)
        .rootMargin(36)
        .duration(150)
        .initialExpandLevel(0)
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
        .nodeUpdate(function () {
          const rect = this.querySelector?.(".node-rect");
          if (rect) {
            rect.setAttribute("stroke", "none");
            rect.setAttribute("stroke-width", "0");
            rect.setAttribute("fill", "none");
          }
        })
        .linkUpdate(function (d: OrgChartHierarchyNode<OrgChartNodeData>) {
          const isPath = Boolean(d.data?._upToTheRootHighlighted || d._upToTheRootHighlighted);
          const isSearchActive = hasActiveHighlightRef.current;
          this.setAttribute("stroke", isPath ? "#d97706" : "var(--muted-foreground)");
          this.setAttribute("stroke-width", isPath ? "3.5" : isSearchActive ? "1.2" : "1.5");
          this.setAttribute("stroke-opacity", isPath ? "1" : isSearchActive ? "0.14" : "0.45");
          this.setAttribute("fill", "none");
          if (isPath && this.parentNode) {
            this.parentNode.appendChild(this);
          }
        })
        .onNodeClick((d: OrgChartHierarchyNode<OrgChartNodeData>) => {
          onSelectNodeRef.current(d.data);
        });

      chartRef.current = chart;

      const initialData = dataRef.current;
      if (initialData.length > 0) {
        lastDataSigRef.current = buildChartDataSignature(initialData);
        lastLabelsSigRef.current = labelsSignature;
        chart
          .data(initialData.map((d) => ({ ...d })))
          .layout(layout)
          .compact(compact)
          .render();

        setIsChartReady(true);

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
        .nodeHeight((d) => getOrgChartNodeHeight(d.data))
        .layout(layout)
        .compact(compact)
        .duration(150)
        .childrenMargin(() => spacing.childrenMargin)
        .siblingsMargin(() => spacing.siblingsMargin)
        .neighbourMargin(() => spacing.neighbourMargin)
        .compactMarginBetween(() => spacing.compactBetween)
        .compactMarginPair(() => spacing.compactPair)
        .nodeContent((d: OrgChartHierarchyNode<OrgChartNodeData>) =>
          renderOrganizationalChartNodeHtml(d, isRtlRef.current, nodeLabelsRef.current)
        )
        .render();

      setIsChartReady(true);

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
          renderOrganizationalChartNodeHtml(d, isRtlRef.current, nodeLabelsRef.current)
        )
        .render();

      if (layoutChanged) {
        chart.fit({ animate: true, scale: true });
      }
    }
  }, [data, dataSignature, layout, compact, density, isRtl, nodeLabels, labelsSignature]);

  return (
    <div className="relative w-full h-[540px] sm:h-[600px] lg:h-auto lg:flex-1 lg:min-h-[360px] rounded-3xl border border-border/60 bg-card/60 shadow-inner overflow-hidden">
      {!isChartReady && data.length > 0 && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2.5 bg-card/80 backdrop-blur-xs">
          <Loader2 className="size-7 animate-spin text-primary" />
          <span className="text-xs font-medium text-muted-foreground">
            {isRtl ? "در حال بارگذاری چارت سازمانی..." : "Loading organizational chart..."}
          </span>
        </div>
      )}
      {isExporting && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 bg-background/70 backdrop-blur-xs">
          <Loader2 className="size-6 animate-spin text-primary" />
          <span className="text-xs font-semibold text-foreground">
            {isRtl ? "در حال آماده‌سازی خروجی باکیفیت..." : "Generating high-resolution PNG..."}
          </span>
        </div>
      )}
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
