import type {
  OrganizationDepartmentDefinition,
  OrganizationRoleDefinition,
} from "@/config/organization";

export type OrgTreeNodeType = "department" | "manager" | "position";

export interface OrgTreeNode {
  /** Namespaced unique node id: "dept::<deptId>" or "role::<deptId>::<roleId>" */
  id: string;
  /** Original entity id (departmentId or role.id) */
  rawId: string;
  type: OrgTreeNodeType;
  departmentId: string;
  department?: OrganizationDepartmentDefinition;
  role?: OrganizationRoleDefinition;
  children: OrgTreeNode[];
}

export interface FlattenedOrgTreeItem extends OrgTreeNode {
  parentId: string | null;
  depth: number;
  index: number;
}

export interface ProjectedDropResult {
  depth: number;
  maxDepth: number;
  minDepth: number;
  parentId: string | null;
  targetDepartmentId: string;
  targetParentTitle: string;
  targetOverIndex: number;
  previousSiblingId: string | null;
}
