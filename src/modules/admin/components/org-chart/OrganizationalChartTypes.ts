import type { OrgChartLayout } from "d3-org-chart";
import type { OrganizationDepartmentDefinition, OrganizationRoleDefinition, OrgRoleLevel } from "@/config/organization";
import type { User } from "../../types/admin.types";

export type OrgChartLayoutDirection = OrgChartLayout;
export type OrgChartDensity = "tight" | "balanced" | "spacious";
export type OrgChartStatusFilter = "active" | "all" | "inactive";

export interface OrgChartPreferences {
  layout: OrgChartLayoutDirection;
  compact: boolean;
  density: OrgChartDensity;
  showDeptCode: boolean;
  showLocation: boolean;
  hideVacant: boolean;
}

export interface OrgChartNodeData {
  id: string;
  parentId: string | null;
  titleFa: string;
  titleEn: string;
  departmentId: string;
  departmentNameFa: string;
  departmentNameEn: string;
  departmentCode: string;
  roleCode?: string;
  level: OrgRoleLevel;
  isManagerial: boolean;
  isVacant: boolean;
  isInactive?: boolean;
  fullName: string;
  fullNameFa?: string;
  fullNameEn?: string;
  employeeId?: string;
  avatarUrl?: string;
  avatarColor: string;
  avatarInitial: string;
  email?: string;
  phone?: string;
  workLocation?: string;
  accentColor: string;
  user?: User;
  matchedUsers: User[];
  roleDef?: OrganizationRoleDefinition;
  departmentDef?: OrganizationDepartmentDefinition;
  isGovernanceSpine?: boolean;
  isStructuralGroup?: boolean;
  subtitleFa?: string;
  subtitleEn?: string;
  memberLines?: string[];
  memberEntries?: Array<{
    text: string;
    roleLabel?: string;
    isInactive: boolean;
    isVacant?: boolean;
    avatarUrl?: string;
    avatarColor?: string;
    avatarInitial?: string;
  }>;
  memberDetails?: Array<{
    user: User;
    roleTitleFa: string;
    roleTitleEn: string;
  }>;
  _highlighted?: boolean;
  _upToTheRootHighlighted?: boolean;
}

export interface OrgChartNodeRenderLabels {
  vacantLabel: string;
  additionalLabel: (count: number) => string;
  showDeptCode: boolean;
  showLocation: boolean;
  hasActiveHighlight?: boolean;
  highlightQuery?: string;
  highlightedTargetId?: string;
}

export interface OrgChartCanvasHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  fit: () => void;
  centerChart: () => void;
  centerNode: (nodeId: string) => void;
  expandAll: () => void;
  collapseAll: () => void;
  highlightPath: (nodeId: string, highlightQuery?: string) => void;
  highlightNode: (nodeId: string) => void;
  clearHighlight: () => void;
  exportPng: () => void;
  exportSvg: () => void;
}
