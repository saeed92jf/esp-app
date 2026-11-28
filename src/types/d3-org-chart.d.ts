declare module "d3-org-chart" {
  export type OrgChartLayout = "top" | "left" | "right" | "bottom";

  export interface OrgChartHierarchyNode<T = Record<string, unknown>> {
    id?: string;
    data: T & {
      _centered?: boolean;
      _centeredWithDescendants?: boolean;
      _expanded?: boolean;
      _directSubordinates?: number;
      _totalSubordinates?: number;
      _directSubordinatesPaging?: number;
    };
    parent?: OrgChartHierarchyNode<T> | null;
    children?: Array<OrgChartHierarchyNode<T>>;
    depth: number;
    height: number;
    width?: number;
    x?: number;
    y?: number;
    _expanded?: boolean;
    _highlighted?: boolean;
    _upToTheRootHighlighted?: boolean;
    leaves: () => Array<OrgChartHierarchyNode<T>>;
    descendants: () => Array<OrgChartHierarchyNode<T>>;
  }

  export interface OrgChartState<T = Record<string, unknown>> {
    data?: T[] | null;
    layout?: OrgChartLayout;
    compact?: boolean;
    svgWidth?: number;
    svgHeight?: number;
    root?: OrgChartHierarchyNode<T>;
    allNodes?: Array<OrgChartHierarchyNode<T>>;
    [key: string]: unknown;
  }

  export class OrgChart<T = Record<string, unknown>> {
    constructor();
    container(selectorOrElement: string | HTMLElement): this;
    data(data: T[] | null): this;
    nodeId(fn: (d: T) => string): this;
    parentNodeId(fn: (d: T) => string | null | undefined): this;
    svgWidth(width: number): this;
    svgHeight(height: number): this;
    nodeWidth(fn: (d: OrgChartHierarchyNode<T>) => number): this;
    nodeHeight(fn: (d: OrgChartHierarchyNode<T>) => number): this;
    childrenMargin(fn: (d: OrgChartHierarchyNode<T>) => number): this;
    siblingsMargin(fn: (d: OrgChartHierarchyNode<T>) => number): this;
    neighbourMargin(fn: (n1: OrgChartHierarchyNode<T>, n2: OrgChartHierarchyNode<T>) => number): this;
    compactMarginBetween(fn: (d: OrgChartHierarchyNode<T>) => number): this;
    compactMarginPair(fn: (d: OrgChartHierarchyNode<T>) => number): this;
    rootMargin(margin: number): this;
    duration(ms: number): this;
    layout(layout: OrgChartLayout): this;
    compact(isCompact: boolean): this;
    initialZoom(level: number): this;
    initialExpandLevel(level: number): this;
    setActiveNodeCentered(centered: boolean): this;
    defaultFont(font: string): this;
    nodeContent(fn: (d: OrgChartHierarchyNode<T>, index: number, arr: Array<OrgChartHierarchyNode<T>>, state: OrgChartState<T>) => string): this;
    buttonContent(fn: (params: { node: OrgChartHierarchyNode<T>; state: OrgChartState<T> }) => string): this;
    onNodeClick(fn: (d: OrgChartHierarchyNode<T>) => void): this;
    onExpandOrCollapse(fn: (d: OrgChartHierarchyNode<T>) => void): this;
    linkUpdate(fn: (this: SVGPathElement, d: OrgChartHierarchyNode<T>, index: number) => void): this;
    nodeUpdate(fn: (this: SVGGElement, d: OrgChartHierarchyNode<T>, index: number) => void): this;
    render(): this;
    fit(options?: { animate?: boolean; nodes?: Array<OrgChartHierarchyNode<T>>; scale?: boolean; onCompleted?: () => void }): this;
    zoomIn(): this;
    zoomOut(): this;
    setExpanded(id: string, expandedFlag?: boolean): this;
    setCentered(nodeId: string): this;
    setHighlighted(nodeId: string): this;
    setUpToTheRootHighlighted(nodeId: string): this;
    clearHighlighting(): this;
    expandAll(): this;
    collapseAll(): this;
    exportImg(options?: { full?: boolean; scale?: number; save?: boolean; backgroundColor?: string }): this;
    exportSvg(): this;
    getChartState(): OrgChartState<T>;
  }
}
