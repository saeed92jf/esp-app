"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import type { OrganizationDepartmentDefinition } from "@/config/organization";
import type { User } from "../../types/admin.types";
import type {
  OrgChartCanvasHandle,
  OrgChartNodeData,
  OrgChartPreferences,
} from "./OrganizationalChartTypes";
import { adaptOrganizationToD3Tree } from "./OrganizationalChartDataAdapter";
import { findMatchingChartNodes } from "./OrganizationalChartUtils";
import { OrganizationalChartSearch } from "./OrganizationalChartSearch";
import { OrganizationalChartToolbar } from "./OrganizationalChartToolbar";
import { OrganizationalChartSettingsPanel } from "./OrganizationalChartSettingsPanel";
import { OrganizationalChartCanvas } from "./OrganizationalChartCanvas";
import { OrganizationalChartDetails } from "./OrganizationalChartDetails";

const PREFS_STORAGE_KEY = "esp_org_chart_prefs_v1";

const DEFAULT_PREFERENCES: OrgChartPreferences = {
  layout: "top",
  compact: true,
  density: "balanced",
  showDeptCode: true,
  showLocation: true,
  hideVacant: false,
};

export interface OrganizationalChartProps {
  departments: OrganizationDepartmentDefinition[];
  users: User[];
  onAssignPosition: (opts: { user?: User; department: string; position: string }) => void;
  onOpenSourceEditor?: () => void;
}

export function OrganizationalChart({
  departments,
  users,
  onAssignPosition,
  onOpenSourceEditor,
}: OrganizationalChartProps) {
  const locale = useLocale();
  const isRtl = locale === "fa";
  const t = useTranslations("Admin.orgChartUi");

  const canvasRef = useRef<OrgChartCanvasHandle | null>(null);

  const [preferences, setPreferences] = useState<OrgChartPreferences>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = window.localStorage.getItem(PREFS_STORAGE_KEY);
        if (saved) {
          return { ...DEFAULT_PREFERENCES, ...JSON.parse(saved) };
        }
      } catch {
        // ignore storage parse error
      }
    }
    return DEFAULT_PREFERENCES;
  });

  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeMatchIndex, setActiveMatchIndex] = useState<number>(0);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const [detailsNode, setDetailsNode] = useState<OrgChartNodeData | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState<boolean>(false);

  const updatePreferences = useCallback((patch: Partial<OrgChartPreferences>) => {
    setPreferences((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota error
      }
      return next;
    });
  }, []);

  const resetPreferences = useCallback(() => {
    setPreferences(DEFAULT_PREFERENCES);
    try {
      window.localStorage.removeItem(PREFS_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const treeData = useMemo(
    () =>
      adaptOrganizationToD3Tree(
        departments,
        users,
        isRtl,
        locale,
        selectedDepartmentId,
        preferences.hideVacant
      ),
    [departments, users, isRtl, locale, selectedDepartmentId, preferences.hideVacant]
  );

  const stats = useMemo(() => {
    const total = treeData.length;
    const occupied = treeData.filter((n) => !n.isVacant).length;
    const vacant = total - occupied;
    return { total, occupied, vacant };
  }, [treeData]);

  const totalRolesCount = useMemo(
    () => departments.reduce((sum, d) => sum + (d.roles?.length || 0), 0),
    [departments]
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
      showDeptCode: preferences.showDeptCode,
      showLocation: preferences.showLocation,
    }),
    [t, preferences.showDeptCode, preferences.showLocation]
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
    <div
      className={
        isFullscreen
          ? "fixed inset-0 z-50 bg-background p-4 flex flex-col gap-3 overflow-hidden animate-in fade-in duration-150"
          : "w-full space-y-3 animate-in fade-in duration-150"
      }
    >
      {/* Search, Stats & Controls Bar */}
      <div className="p-3.5 rounded-2xl bg-card border border-border/60 flex flex-col gap-2.5 shadow-2xs shrink-0">
        <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-2.5">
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
            layout={preferences.layout}
            onLayoutChange={(layout) => updatePreferences({ layout })}
            compact={preferences.compact}
            onCompactToggle={() => updatePreferences({ compact: !preferences.compact })}
            selectedDepartmentId={selectedDepartmentId}
            onDepartmentChange={setSelectedDepartmentId}
            departmentOptions={departmentOptions}
            showSettings={showSettings}
            onToggleSettings={() => setShowSettings((prev) => !prev)}
            isFullscreen={isFullscreen}
            onToggleFullscreen={() => setIsFullscreen((prev) => !prev)}
            onZoomIn={() => canvasRef.current?.zoomIn()}
            onZoomOut={() => canvasRef.current?.zoomOut()}
            onFit={() => canvasRef.current?.fit()}
            onCenter={() => canvasRef.current?.centerChart()}
            onExpandAll={() => canvasRef.current?.expandAll()}
            onCollapseAll={() => canvasRef.current?.collapseAll()}
            onExportPng={() => canvasRef.current?.exportPng()}
            onExportSvg={() => canvasRef.current?.exportSvg()}
            labels={{
              zoomIn: t("zoomIn"),
              zoomOut: t("zoomOut"),
              fitToScreen: t("fitToScreen"),
              centerChart: t("centerChart"),
              expandAll: t("expandAll"),
              collapseAll: t("collapseAll"),
              layoutTop: t("layoutTop"),
              layoutBottom: t("layoutBottom"),
              layoutLeft: t("layoutLeft"),
              layoutRight: t("layoutRight"),
              compactMode: t("compactMode"),
              spreadMode: t("spreadMode"),
              filterDepartment: t("filterDepartment"),
              layoutSettingsBtn: t("layoutSettingsBtn"),
              exportPng: t("exportPng"),
              exportSvg: t("exportSvg"),
              fullscreen: t("fullscreen"),
              exitFullscreen: t("exitFullscreen"),
            }}
          />
        </div>

        {/* Live Compact Stats Row */}
        <div className="flex items-center gap-2 flex-wrap pt-1 border-t border-border/30 text-[11px]">
          <Badge variant="secondary" className="text-[10px] font-medium fa-num px-2 py-0.5 rounded-lg">
            {t("statsTotal", { count: stats.total })}
          </Badge>
          <Badge variant="outline" className="text-[10px] font-medium fa-num px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25">
            {t("statsOccupied", { count: stats.occupied })}
          </Badge>
          <Badge variant="outline" className="text-[10px] font-medium fa-num px-2 py-0.5 rounded-lg bg-muted/50 text-muted-foreground">
            {t("statsVacant", { count: stats.vacant })}
          </Badge>
        </div>
      </div>

      {/* Collapsible Layout & Source Settings Panel */}
      {showSettings && (
        <OrganizationalChartSettingsPanel
          preferences={preferences}
          onUpdatePreferences={updatePreferences}
          onResetDefaults={resetPreferences}
          onOpenSourceEditor={onOpenSourceEditor}
          departmentsCount={departments.length}
          rolesCount={totalRolesCount}
          labels={{
            title: t("layoutSettingsTitle"),
            sourceLocationLabel: t("sourceLocationLabel"),
            sourceLocationDesc: t("sourceLocationDesc"),
            openSourceEditorBtn: t("openSourceEditorBtn"),
            layoutTop: t("layoutTop"),
            layoutBottom: t("layoutBottom"),
            layoutLeft: t("layoutLeft"),
            layoutRight: t("layoutRight"),
            densityLabel: t("densityLabel"),
            densityTight: t("densityTight"),
            densityBalanced: t("densityBalanced"),
            densitySpacious: t("densitySpacious"),
            compactMode: t("compactMode"),
            spreadMode: t("spreadMode"),
            showDeptCodeLabel: t("showDeptCodeLabel"),
            showLocationLabel: t("showLocationLabel"),
            hideVacantLabel: t("hideVacantLabel"),
            resetLayoutBtn: t("resetLayoutBtn"),
          }}
        />
      )}

      {/* d3-org-chart Interactive Canvas */}
      <OrganizationalChartCanvas
        ref={canvasRef}
        data={treeData}
        layout={preferences.layout}
        compact={preferences.compact}
        density={preferences.density}
        isRtl={isRtl}
        isFullscreen={isFullscreen}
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
