import { arrayMove } from "@dnd-kit/sortable";
import type {
  OrganizationDepartmentDefinition,
  OrganizationRoleDefinition,
} from "@/config/organization";
import type {
  FlattenedOrgTreeItem,
  OrgTreeNode,
  OrgTreeNodeType,
  ProjectedDropResult,
} from "./OrgSortableTreeTypes";

export const ORG_TREE_INDENT_PX = 28;

export function makeDeptTreeId(deptId: string): string {
  return `dept::${deptId}`;
}

export function makeRoleTreeId(deptId: string, roleId: string): string {
  return `role::${deptId}::${roleId}`;
}

export function classifyOrgRoleType(
  role: OrganizationRoleDefinition
): Extract<OrgTreeNodeType, "manager" | "position"> {
  return role.isManagerial ||
    role.level === "executive" ||
    role.level === "management" ||
    role.level === "supervisor"
    ? "manager"
    : "position";
}

/**
 * Resolves explicit parentRoleId relationships, or infers clean default nesting
 * when a department has not stored explicit parentRoleId pointers yet.
 */
export function buildEffectiveRoleParentMap(
  roles: OrganizationRoleDefinition[]
): Map<string, string | undefined> {
  const map = new Map<string, string | undefined>();
  const roleIds = new Set(roles.map((r) => r.id));
  const hasExplicitHierarchy = roles.some(
    (r) => r.parentRoleId && roleIds.has(r.parentRoleId)
  );

  if (hasExplicitHierarchy) {
    for (const r of roles) {
      map.set(
        r.id,
        r.parentRoleId && roleIds.has(r.parentRoleId) ? r.parentRoleId : undefined
      );
    }
    return map;
  }

  const topMgr = roles.find(
    (r) => r.level === "management" || r.level === "executive"
  );
  const supervisors = roles.filter((r) => r.level === "supervisor");

  for (const r of roles) {
    if (r.id === topMgr?.id) {
      map.set(r.id, undefined);
    } else if (r.level === "supervisor" && topMgr) {
      map.set(r.id, topMgr.id);
    } else if (
      supervisors.length === 1 &&
      r.level !== "management" &&
      r.level !== "executive"
    ) {
      map.set(r.id, supervisors[0].id);
    } else if (
      topMgr &&
      r.level !== "management" &&
      r.level !== "executive"
    ) {
      map.set(r.id, topMgr.id);
    } else {
      map.set(r.id, undefined);
    }
  }
  return map;
}

/**
 * Builds a nested department -> manager -> position tree ready for flattening.
 */
export function buildNestedOrgTree(
  departments: OrganizationDepartmentDefinition[],
  searchFilter = ""
): OrgTreeNode[] {
  const q = searchFilter.trim().toLowerCase();

  return departments
    .map((dept): OrgTreeNode | null => {
      const roles = dept.roles || [];
      const parentMap = buildEffectiveRoleParentMap(roles);

      const nodeByRoleId = new Map<string, OrgTreeNode>();
      for (const role of roles) {
        nodeByRoleId.set(role.id, {
          id: makeRoleTreeId(dept.id, role.id),
          rawId: role.id,
          type: classifyOrgRoleType(role),
          departmentId: dept.id,
          role,
          children: [],
        });
      }

      const rootRoleNodes: OrgTreeNode[] = [];
      for (const role of roles) {
        const node = nodeByRoleId.get(role.id);
        if (!node) continue;
        const parentRoleId = parentMap.get(role.id);
        const parentNode = parentRoleId ? nodeByRoleId.get(parentRoleId) : undefined;
        if (parentNode && parentNode.id !== node.id) {
          parentNode.children.push(node);
        } else {
          rootRoleNodes.push(node);
        }
      }

      if (q) {
        const deptMatches =
          dept.nameFa.toLowerCase().includes(q) ||
          dept.nameEn.toLowerCase().includes(q) ||
          dept.code.toLowerCase().includes(q);

        const filterRoleBranch = (node: OrgTreeNode): OrgTreeNode | null => {
          const filteredKids = node.children
            .map(filterRoleBranch)
            .filter((n): n is OrgTreeNode => n !== null);
          const selfMatches =
            Boolean(node.role?.titleFa.toLowerCase().includes(q)) ||
            Boolean(node.role?.titleEn.toLowerCase().includes(q));
          if (selfMatches || filteredKids.length > 0 || deptMatches) {
            return {
              ...node,
              children: selfMatches && filteredKids.length === 0 ? node.children : filteredKids,
            };
          }
          return null;
        };

        const filteredRoots = deptMatches
          ? rootRoleNodes
          : rootRoleNodes
              .map(filterRoleBranch)
              .filter((n): n is OrgTreeNode => n !== null);

        if (!deptMatches && filteredRoots.length === 0) {
          return null;
        }

        return {
          id: makeDeptTreeId(dept.id),
          rawId: dept.id,
          type: "department",
          departmentId: dept.id,
          department: dept,
          children: filteredRoots,
        };
      }

      return {
        id: makeDeptTreeId(dept.id),
        rawId: dept.id,
        type: "department",
        departmentId: dept.id,
        department: dept,
        children: rootRoleNodes,
      };
    })
    .filter((n): n is OrgTreeNode => n !== null);
}

/**
 * Flattens a nested OrgTreeNode list into a sortable 1D array.
 */
export function flattenOrgTree(
  nodes: OrgTreeNode[],
  collapsedIds: ReadonlySet<string> = new Set(),
  parentId: string | null = null,
  depth = 0
): FlattenedOrgTreeItem[] {
  const flat: FlattenedOrgTreeItem[] = [];

  nodes.forEach((node, index) => {
    flat.push({
      ...node,
      parentId,
      depth,
      index,
    });

    if (node.children.length > 0 && !collapsedIds.has(node.id)) {
      flat.push(...flattenOrgTree(node.children, collapsedIds, node.id, depth + 1));
    }
  });

  return flat;
}

/**
 * Hides descendants of excluded parent ids (used during active drag so moving
 * a parent subtree behaves as a single atomic row).
 */
export function removeChildrenOf(
  items: FlattenedOrgTreeItem[],
  excludeParentIds: string[]
): FlattenedOrgTreeItem[] {
  const excludedSet = new Set<string>(excludeParentIds);
  const result: FlattenedOrgTreeItem[] = [];

  for (const item of items) {
    if (item.parentId && excludedSet.has(item.parentId)) {
      excludedSet.add(item.id);
      continue;
    }
    result.push(item);
  }

  return result;
}

function getDragDepth(offsetX: number, indentationWidth: number, isRtl: boolean): number {
  // In RTL layouts, children indent from the right toward the left (negative delta.x)
  const directionalOffset = isRtl ? -offsetX : offsetX;
  return Math.round(directionalOffset / indentationWidth);
}

/**
 * Computes valid drop projection (depth, parentId, sibling index) in the
 * flattened sortable tree while enforcing:
 * - departments can ONLY sit at root level (depth === 0) and never inside items
 * - managers & positions can ONLY sit inside a department (depth >= 1)
 */
export function getOrgTreeProjection(
  items: FlattenedOrgTreeItem[],
  activeId: string,
  overId: string,
  dragOffsetX: number,
  indentationWidth: number,
  isRtl: boolean
): ProjectedDropResult | null {
  const activeIndex = items.findIndex((i) => i.id === activeId);
  const rawOverIndex = items.findIndex((i) => i.id === overId);
  if (activeIndex === -1 || rawOverIndex === -1) return null;

  const activeItem = items[activeIndex];

  // Rule 1: Departments MUST stay at root (depth === 0) and reorder as whole blocks
  if (activeItem.type === "department") {
    let targetOverIndex = rawOverIndex;
    const overItem = items[rawOverIndex];

    if (overItem.type !== "department") {
      // Find the owning department start/end around rawOverIndex
      let deptStart = rawOverIndex;
      while (deptStart > 0 && items[deptStart].type !== "department") {
        deptStart--;
      }
      let deptEnd = deptStart;
      while (deptEnd + 1 < items.length && items[deptEnd + 1].type !== "department") {
        deptEnd++;
      }
      targetOverIndex = activeIndex < rawOverIndex ? deptEnd : deptStart;
    } else if (activeIndex < rawOverIndex) {
      // Moving department downwards onto another department header: place after its subtree
      let deptEnd = rawOverIndex;
      while (deptEnd + 1 < items.length && items[deptEnd + 1].type !== "department") {
        deptEnd++;
      }
      targetOverIndex = deptEnd;
    }

    return {
      depth: 0,
      minDepth: 0,
      maxDepth: 0,
      parentId: null,
      targetDepartmentId: activeItem.departmentId,
      targetParentTitle: isRtl ? "سطح اول سازمان (دپارتمان)" : "Root Level (Department)",
      targetOverIndex,
      previousSiblingId: null,
    };
  }

  // Rule 2: Manager / Position MUST stay inside a department (depth >= 1)
  // Prevent dragging a role before the very first department header
  const targetOverIndex = Math.max(1, rawOverIndex);
  const sortedItems = arrayMove(items, activeIndex, targetOverIndex);

  const previousItem = sortedItems[targetOverIndex - 1];
  const nextItem = sortedItems[targetOverIndex + 1];

  const dragDepth = getDragDepth(dragOffsetX, indentationWidth, isRtl);
  const projectedDepth = activeItem.depth + dragDepth;

  // Max depth: one level deeper than previousItem (minimum 1)
  const maxDepth = previousItem ? Math.max(1, previousItem.depth + 1) : 1;
  // Min depth: never allow 0; keep valid nesting above nextItem if nextItem stays inside a subtree
  const minDepth = nextItem && nextItem.depth > 1 ? nextItem.depth : 1;

  const clampedDepth = Math.max(minDepth, Math.min(maxDepth, projectedDepth));

  // Locate immediate parent (closest preceding item with depth === clampedDepth - 1)
  let parentItem: FlattenedOrgTreeItem | undefined;
  let previousSiblingId: string | null = null;

  for (let i = targetOverIndex - 1; i >= 0; i--) {
    const candidate = sortedItems[i];
    if (!previousSiblingId && candidate.depth === clampedDepth) {
      previousSiblingId = candidate.id;
    }
    if (candidate.depth === clampedDepth - 1) {
      parentItem = candidate;
      break;
    }
  }

  // Fallback to nearest preceding department header if needed
  if (!parentItem) {
    for (let i = targetOverIndex - 1; i >= 0; i--) {
      if (sortedItems[i].type === "department") {
        parentItem = sortedItems[i];
        break;
      }
    }
  }

  const parentId = parentItem ? parentItem.id : null;
  const targetDepartmentId = parentItem
    ? parentItem.departmentId
    : previousItem?.departmentId || activeItem.departmentId;

  const targetParentTitle = parentItem
    ? parentItem.type === "department"
      ? isRtl
        ? parentItem.department?.nameFa || ""
        : parentItem.department?.nameEn || ""
      : isRtl
      ? parentItem.role?.titleFa || ""
      : parentItem.role?.titleEn || ""
    : "";

  return {
    depth: Math.max(1, clampedDepth),
    minDepth,
    maxDepth,
    parentId,
    targetDepartmentId,
    targetParentTitle,
    targetOverIndex,
    previousSiblingId,
  };
}

/**
 * Relocates the dragged subtree inside the nested tree cleanly (preserving all
 * collapsed descendants) and converts back to OrganizationDepartmentDefinition[].
 */
export function applyProjectionAndReconstructDepartments(
  treeNodes: OrgTreeNode[],
  activeId: string,
  projection: ProjectedDropResult,
  visibleItems: FlattenedOrgTreeItem[]
): OrganizationDepartmentDefinition[] {
  const cloneNode = (n: OrgTreeNode): OrgTreeNode => ({
    ...n,
    children: n.children.map(cloneNode),
  });
  const roots = treeNodes.map(cloneNode);

  // 1. Extract activeNode cleanly from its current parent
  let extracted: OrgTreeNode | null = null;
  const extractFromList = (list: OrgTreeNode[]): OrgTreeNode[] => {
    const next: OrgTreeNode[] = [];
    for (const node of list) {
      if (node.id === activeId) {
        extracted = node;
        continue;
      }
      node.children = extractFromList(node.children);
      next.push(node);
    }
    return next;
  };
  const nextRoots = extractFromList(roots);

  if (!extracted) {
    return convertTreeToDepartments(nextRoots);
  }

  const activeNode: OrgTreeNode = extracted;

  // 2. Insert at projected destination
  if (activeNode.type === "department") {
    const activeIndex = visibleItems.findIndex((i) => i.id === activeId);
    const sorted = arrayMove(visibleItems, activeIndex, projection.targetOverIndex);
    const deptOrderIds = sorted
      .filter((i) => i.type === "department")
      .map((i) => i.rawId);

    const byId = new Map(nextRoots.map((d) => [d.rawId, d]));
    byId.set(activeNode.rawId, activeNode);

    const orderedRoots: OrgTreeNode[] = [];
    for (const dId of deptOrderIds) {
      const node = byId.get(dId);
      if (node) {
        orderedRoots.push(node);
        byId.delete(dId);
      }
    }
    for (const rem of byId.values()) {
      orderedRoots.push(rem);
    }
    return convertTreeToDepartments(orderedRoots);
  }

  // Relocating a manager or position into a target parent node
  const updateSubtreeDept = (node: OrgTreeNode, newDeptId: string) => {
    node.departmentId = newDeptId;
    node.id = makeRoleTreeId(newDeptId, node.rawId);
    if (node.role) {
      node.role = { ...node.role, departmentId: newDeptId };
    }
    node.children.forEach((c) => updateSubtreeDept(c, newDeptId));
  };
  updateSubtreeDept(activeNode, projection.targetDepartmentId);

  const findNodeById = (list: OrgTreeNode[], id: string): OrgTreeNode | null => {
    for (const n of list) {
      if (n.id === id) return n;
      const childHit = findNodeById(n.children, id);
      if (childHit) return childHit;
    }
    return null;
  };

  const targetParent = projection.parentId
    ? findNodeById(nextRoots, projection.parentId)
    : null;

  if (targetParent) {
    if (projection.previousSiblingId) {
      const prevSiblingIdx = targetParent.children.findIndex(
        (c) => c.id === projection.previousSiblingId
      );
      if (prevSiblingIdx >= 0) {
        targetParent.children.splice(prevSiblingIdx + 1, 0, activeNode);
      } else {
        targetParent.children.unshift(activeNode);
      }
    } else {
      targetParent.children.unshift(activeNode);
    }
  } else {
    const fallbackDept =
      nextRoots.find((d) => d.rawId === projection.targetDepartmentId) || nextRoots[0];
    if (fallbackDept) {
      fallbackDept.children.push(activeNode);
    }
  }

  return convertTreeToDepartments(nextRoots);
}

function convertTreeToDepartments(
  roots: OrgTreeNode[]
): OrganizationDepartmentDefinition[] {
  return roots
    .filter((root) => root.type === "department" && root.department)
    .map((deptNode) => {
      const dept = deptNode.department!;
      const flatRoles: OrganizationRoleDefinition[] = [];

      const visit = (node: OrgTreeNode, parentRoleId?: string) => {
        if (node.role) {
          flatRoles.push({
            ...node.role,
            departmentId: dept.id,
            ...(parentRoleId ? { parentRoleId } : { parentRoleId: undefined }),
          });
        }
        for (const child of node.children) {
          visit(child, node.rawId);
        }
      };

      for (const topRoleNode of deptNode.children) {
        visit(topRoleNode, undefined);
      }

      return {
        ...dept,
        roles: flatRoles,
      };
    });
}
