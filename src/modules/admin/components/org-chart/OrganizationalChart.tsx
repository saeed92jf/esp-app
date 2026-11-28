"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { OrganizationDepartmentDefinition } from "@/config/organization";
import type { User } from "../../types/admin.types";
import type {
  OrgChartCanvasHandle,
  OrgChartLayoutDirection,
  OrgChartNodeData,
} from "./OrganizationalChartTypes";
import { adaptOrganizationToD3Tree } from "./OrganizationalChartDataAdapter";
import { findMatchingChartNodes } from "./OrganizationalChartUtils";
import { OrganizationalChartSearch } from "./OrganizationalChartSearch";
import { OrganizationalChartToolbar } from "./OrganizationalChartToolbar";
import { OrganizationalChartCanvas } from "./OrganizationalChartCanvas";
import { OrganizationalChartDetails } from "./OrganizationalChartDetails";

export interface OrganizationalChartProps {
  departments: OrganizationDepartmentDefinition[];
  users: User[];
  onAssignPosition: (opts: { user?: User; department: string; position: string }) => void;
}

export function OrganizationalChart({
  departments,
  users,
  onAssignPosition,
}: OrganizationalChartProps) {
  const locale = useLocale();
  const isRtl = locale === "fa";
  const t = useTranslations("Admin.orgChartUi");

  const canvasRef = useRef<OrgChartCanvasHandle | null>(null);

  const [layout, setLayout] = useState<OrgChartLayoutDirection>("top");
  const [compact, setCompact] = useState<boolean>(true);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeMatchIndex, setActiveMatchIndex] = useState<number>(0);

  const [detailsNode, setDetailsNode] = useState<OrgChartNodeData | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState<boolean>(false);

  const treeData = useMemo(
    () => adaptOrganizationToD3Tree(departments, users, isRtl, locale, selectedDepartmentId),
    [departments, users, isRtl, locale, selectedDepartmentId]
  );

  const departmentOptions = useMemo(
    () => [
      {
        value: "all",
        label: t("allDepartments"),
        hint: `${departments.length}`,
      },
      ...departments.map((d) => ({
        value: d.id,
        label: isRtl ? d.nameFa : d.nameEn,
        hint: d.code,
      })),
    ],
    [departments, isRtl, t]
  );

  const matchingNodes = useMemo(
    () => findMatchingChartNodes(treeData, searchQuery),
    [treeData, searchQuery]
  );

  // Highlight hierarchy path when search matches change
  useEffect(() => {
    if (!searchQuery.trim()) {
      setActiveMatchIndex(0);
      canvasRef.current?.clearHighlight();
      return;
    }

    if (matchingNodes.length === 0) {
      setActiveMatchIndex(0);
      canvasRef.current?.clearHighlight();
      return;
    }

    const safeIndex = Math.min(activeMatchIndex, matchingNodes.length - 1);
    const targetNode = matchingNodes[safeIndex];
    if (targetNode) {
      canvasRef.current?.highlightPath(targetNode.id);
    }
  }, [searchQuery, matchingNodes, activeMatchIndex]);

  const handlePrevMatch = useCallback(() => {
    if (matchingNodes.length === 0) return;
    setActiveMatchIndex((prev) => (prev - 1 + matchingNodes.length) % matchingNodes.length);
  }, [matchingNodes.length]);

  const handleNextMatch = useCallback(() => {
    if (matchingNodes.length === 0) return;
    setActiveMatchIndex((prev) => (prev + 1) % matchingNodes.length);
  }, [matchingNodes.length]);

  const handleClearSearch = useCallback(() => {
    setSearchQuery("");
    setActiveMatchIndex(0);
    canvasRef.current?.clearHighlight();
  }, []);

  const handleSelectNode = useCallback((node: OrgChartNodeData) => {
    setDetailsNode(node);
    setIsDetailsOpen(true);
  }, []);

  const handleFocusNode = useCallback((nodeId: string) => {
    canvasRef.current?.highlightPath(nodeId);
  }, []);

  const nodeLabels = useMemo(
    () => ({
      vacantLabel: t("vacant"),
      additionalLabel: (count: number) => t("additionalHolders", { count }),
    }),
    [t]
  );

  const parentNode = useMemo(() => {
    if (!detailsNode?.parentId) return null;
    return treeData.find((n) => n.id === detailsNode.parentId) || null;
  }, [detailsNode, treeData]);

  const subordinateNodes = useMemo(() => {
    if (!detailsNode) return [];
    return treeData.filter((n) => n.parentId === detailsNode.id);
  }, [detailsNode, treeData]);

  return (
    <div className="w-full space-y-3 animate-in fade-in duration-150">
      {/* Search & Controls Bar */}
      <div className="p-3.5 rounded-2xl bg-card border border-border/60 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 shadow-2xs">
        <OrganizationalChartSearch
          query={searchQuery}
          onQueryChange={(val) => {
            setSearchQuery(val);
            setActiveMatchIndex(0);
          }}
          matchCount={matchingNodes.length}
          activeMatchIndex={activeMatchIndex}
          onPrevMatch={handlePrevMatch}
          onNextMatch={handleNextMatch}
          onClear={handleClearSearch}
          labels={{
            placeholder: t("searchPlaceholder"),
            clear: t("clearSearch"),
            prev: t("prevMatch"),
            next: t("nextMatch"),
            matchCount: (current, total) => t("matchCount", { current, total }),
            noMatches: t("noMatches"),
          }}
        />

        <OrganizationalChartToolbar
          layout={layout}
          onLayoutChange={setLayout}
          compact={compact}
          onCompactToggle={() => setCompact((prev) => !prev)}
          selectedDepartmentId={selectedDepartmentId}
          onDepartmentChange={setSelectedDepartmentId}
          departmentOptions={departmentOptions}
          onZoomIn={() => canvasRef.current?.zoomIn()}
          onZoomOut={() => canvasRef.current?.zoomOut()}
          onFit={() => canvasRef.current?.fit()}
          onCenter={() => canvasRef.current?.centerChart()}
          onExpandAll={() => canvasRef.current?.expandAll()}
          onCollapseAll={() => canvasRef.current?.collapseAll()}
          labels={{
            zoomIn: t("zoomIn"),
            zoomOut: t("zoomOut"),
            fitToScreen: t("fitToScreen"),
            centerChart: t("centerChart"),
            expandAll: t("expandAll"),
            collapseAll: t("collapseAll"),
            layoutTop: t("layoutTop"),
            layoutLeft: t("layoutLeft"),
            layoutRight: t("layoutRight"),
            compactMode: t("compactMode"),
            spreadMode: t("spreadMode"),
            filterDepartment: t("filterDepartment"),
          }}
        />
      </div>

      {/* d3-org-chart Interactive Canvas */}
      <OrganizationalChartCanvas
        ref={canvasRef}
        data={treeData}
        layout={layout}
        compact={compact}
        isRtl={isRtl}
        nodeLabels={nodeLabels}
        emptyLabel={t("emptyChart")}
        onSelectNode={handleSelectNode}
      />

      {/* Node Details Modal */}
      <OrganizationalChartDetails
        open={isDetailsOpen}
        onOpenChange={setIsDetailsOpen}
        node={detailsNode}
        parentNode={parentNode}
        subordinateNodes={subordinateNodes}
        isRtl={isRtl}
        locale={locale}
        onAssignPosition={onAssignPosition}
        onFocusNode={handleFocusNode}
        labels={{
          detailsTitle: t("detailsTitle"),
          departmentLabel: t("departmentLabel"),
          positionLabel: t("positionLabel"),
          employeeIdLabel: t("employeeIdLabel"),
          workLocationLabel: t("workLocationLabel"),
          emailLabel: t("emailLabel"),
          phoneLabel: t("phoneLabel"),
          reportsToLabel: t("reportsToLabel"),
          subordinatesLabel: t("subordinatesLabel"),
          assignedStaffLabel: t("assignedStaffLabel"),
          assignOrEditBtn: t("assignOrEditBtn"),
          focusInChartBtn: t("focusInChartBtn"),
          closeBtn: t("closeBtn"),
          vacantLabel: t("vacant"),
          noSubordinates: t("noSubordinates"),
        }}
      />
    </div>
  );
}
