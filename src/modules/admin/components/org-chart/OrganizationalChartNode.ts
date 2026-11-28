import type { OrgChartHierarchyNode } from "d3-org-chart";
import type { OrgChartNodeData, OrgChartNodeRenderLabels } from "./OrganizationalChartTypes";
import { escapeHtml } from "./OrganizationalChartUtils";

export const ORG_CHART_NODE_WIDTH = 264;
export const ORG_CHART_NODE_HEIGHT = 128;

export function renderOrganizationalChartNodeHtml(
  node: OrgChartHierarchyNode<OrgChartNodeData>,
  isRtl: boolean,
  labels: OrgChartNodeRenderLabels
): string {
  const data = node.data;
  const dir = isRtl ? "rtl" : "ltr";
  const title = escapeHtml(isRtl ? data.titleFa : data.titleEn);
  const deptName = escapeHtml(isRtl ? data.departmentNameFa : data.departmentNameEn);
  const deptCode = escapeHtml(data.departmentCode);
  const displayName = data.isVacant
    ? escapeHtml(labels.vacantLabel)
    : escapeHtml(data.fullName);

  const isHighlighted = Boolean(node._highlighted || node._upToTheRootHighlighted);
  const isCentered = Boolean(data._centered);
  const extraCount = Math.max(0, (data.matchedUsers?.length || 0) - 1);

  const borderColor = isHighlighted || isCentered ? "#2563eb" : "hsl(var(--border))";
  const boxShadow = isHighlighted
    ? "0 0 0 3px rgba(37, 99, 235, 0.25), 0 10px 24px -6px rgba(37, 99, 235, 0.25)"
    : isCentered
    ? "0 0 0 2px rgba(37, 99, 235, 0.2), 0 8px 20px -6px rgba(0, 0, 0, 0.12)"
    : "0 2px 8px -2px rgba(0, 0, 0, 0.08)";

  const avatarHtml = data.avatarUrl
    ? `<img src="${escapeHtml(data.avatarUrl)}" alt="${displayName}" style="width:38px;height:38px;border-radius:9999px;object-fit:cover;border:2px solid hsl(var(--background));flex-shrink:0;" />`
    : `<div style="width:38px;height:38px;border-radius:9999px;background:${
        data.isVacant ? "hsl(var(--muted))" : escapeHtml(data.avatarColor)
      };color:${
        data.isVacant ? "hsl(var(--muted-foreground))" : "#ffffff"
      };display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;flex-shrink:0;border:2px solid hsl(var(--background));">${
        data.isVacant ? "?" : escapeHtml(data.avatarInitial)
      }</div>`;

  const extraBadgeHtml =
    extraCount > 0
      ? `<span style="font-size:10px;font-weight:600;padding:1px 6px;border-radius:9999px;background:rgba(37,99,235,0.1);color:#2563eb;border:1px solid rgba(37,99,235,0.25);white-space:nowrap;">${escapeHtml(
          labels.additionalLabel(extraCount)
        )}</span>`
      : "";

  const subCount = data._directSubordinates || 0;
  const subBadgeHtml =
    subCount > 0
      ? `<span style="font-size:10px;font-weight:600;color:hsl(var(--muted-foreground));white-space:nowrap;">${subCount}</span>`
      : "";

  return `
    <div dir="${dir}" style="width:${ORG_CHART_NODE_WIDTH}px;height:${ORG_CHART_NODE_HEIGHT}px;padding-top:4px;box-sizing:border-box;font-family:inherit;">
      <div style="width:100%;height:100%;border-radius:16px;background:hsl(var(--card));border:1.5px solid ${borderColor};box-shadow:${boxShadow};overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;box-sizing:border-box;transition:all 0.2s ease;">
        <div style="height:4px;width:100%;background:${escapeHtml(data.accentColor)};opacity:${data.isVacant ? "0.55" : "1"};flex-shrink:0;"></div>
        <div style="padding:10px 12px 10px 12px;display:flex;flex-direction:column;justify-content:space-between;flex:1;min-height:0;box-sizing:border-box;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
            <span style="font-size:10px;font-weight:600;color:hsl(var(--muted-foreground));overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${deptName}</span>
            <span style="font-size:9px;font-weight:700;padding:1px 6px;border-radius:9999px;background:hsl(var(--muted));color:hsl(var(--foreground));flex-shrink:0;letter-spacing:0.03em;">${deptCode}</span>
          </div>

          <div style="display:flex;align-items:center;gap:10px;margin:4px 0;">
            ${avatarHtml}
            <div style="min-width:0;flex:1;display:flex;flex-direction:column;gap:2px;">
              <div style="font-size:12.5px;font-weight:700;color:hsl(var(--foreground));overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${title}">
                ${title}
              </div>
              <div style="font-size:11px;font-weight:${data.isVacant ? "400" : "600"};font-style:${
    data.isVacant ? "italic" : "normal"
  };color:${
    data.isVacant ? "hsl(var(--muted-foreground))" : "#2563eb"
  };overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${displayName}">
                ${displayName}
              </div>
            </div>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding-top:5px;border-top:1px solid hsl(var(--border) / 0.5);">
            <span style="font-size:10px;color:hsl(var(--muted-foreground));overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
              ${escapeHtml(data.workLocation || data.employeeId || "")}
            </span>
            <div style="display:flex;align-items:center;gap:4px;flex-shrink:0;">
              ${extraBadgeHtml}
              ${subBadgeHtml}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}
