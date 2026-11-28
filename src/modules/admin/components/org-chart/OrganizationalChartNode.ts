import type { OrgChartHierarchyNode } from "d3-org-chart";
import type { OrgChartNodeData, OrgChartNodeRenderLabels } from "./OrganizationalChartTypes";
import { escapeHtml } from "./OrganizationalChartUtils";

export const ORG_CHART_NODE_WIDTH = 268;
export const ORG_CHART_NODE_HEIGHT = 136;

export function getOrgChartNodeHeight(data?: OrgChartNodeData): number {
  const linesCount = data?.memberLines?.length || 0;
  if (linesCount <= 2) return ORG_CHART_NODE_HEIGHT;
  return Math.min(340, 98 + linesCount * 19);
}

const CHART_FONT_FAMILY = "var(--font-base, 'Shabnam', 'Inter', system-ui, sans-serif)";
const CHART_MONO_FAMILY = "var(--font-mono, ui-monospace, monospace)";

export function renderOrganizationalChartNodeHtml(
  node: OrgChartHierarchyNode<OrgChartNodeData>,
  isRtl: boolean,
  labels: OrgChartNodeRenderLabels
): string {
  const data = node.data;
  const nodeHeight = getOrgChartNodeHeight(data);
  const dir = isRtl ? "rtl" : "ltr";
  const title = escapeHtml(isRtl ? data.titleFa : data.titleEn);
  const subtitle = isRtl ? data.subtitleFa : data.subtitleEn;
  const deptName = escapeHtml(subtitle || (isRtl ? data.departmentNameFa : data.departmentNameEn));
  const deptCode = escapeHtml(data.departmentCode);
  const displayName = data.isStructuralGroup
    ? escapeHtml(
        data.matchedUsers.length > 0
          ? data.fullName
          : isRtl
          ? data.departmentNameFa
          : data.departmentNameEn
      )
    : data.isVacant
    ? escapeHtml(labels.vacantLabel)
    : escapeHtml(data.fullName);

  const isHighlighted = Boolean(node._highlighted || node._upToTheRootHighlighted);
  const isCentered = Boolean(data._centered);

  const borderColor = isHighlighted || isCentered ? "#2563eb" : "var(--border)";
  const boxShadow = isHighlighted
    ? "0 0 0 2px rgba(37, 99, 235, 0.25), 0 6px 18px -4px rgba(37, 99, 235, 0.2)"
    : isCentered
    ? "0 0 0 2px rgba(37, 99, 235, 0.16)"
    : "0 1px 3px rgba(0, 0, 0, 0.05)";

  const avatarHtml = data.avatarUrl
    ? `<img src="${escapeHtml(data.avatarUrl)}" alt="${displayName}" style="width:34px;height:34px;border-radius:10px;object-fit:cover;border:1px solid var(--border);flex-shrink:0;" />`
    : `<div style="width:34px;height:34px;border-radius:10px;background:${
        data.isVacant ? "var(--muted)" : escapeHtml(data.avatarColor)
      };color:${
        data.isVacant ? "var(--muted-foreground)" : "#ffffff"
      };display:flex;align-items:center;justify-content:center;font-weight:600;font-size:13px;flex-shrink:0;border:1px solid var(--border);">${
        data.isVacant ? "?" : escapeHtml(data.avatarInitial)
      }</div>`;

  const deptCodeHtml = labels.showDeptCode
    ? `<span style="font-family:${CHART_MONO_FAMILY};font-size:9px;font-weight:600;padding:1px 5px;border-radius:5px;background:var(--muted);color:var(--muted-foreground);flex-shrink:0;letter-spacing:0.04em;">${deptCode}</span>`
    : "";

  const extraBadgeHtml = "";

  const subCount = data._directSubordinates || 0;
  const subBadgeHtml =
    subCount > 0
      ? `<span style="font-family:${CHART_MONO_FAMILY};font-size:10px;font-weight:600;color:var(--muted-foreground);white-space:nowrap;">${subCount}</span>`
      : "";

  const footerText = labels.showLocation ? escapeHtml(data.workLocation || data.employeeId || "") : "";
  const showFooter = Boolean(footerText || extraBadgeHtml || subBadgeHtml);

  const sideAccentStyle = isRtl
    ? `border-right:3px solid ${escapeHtml(data.accentColor)};`
    : `border-left:3px solid ${escapeHtml(data.accentColor)};`;

  return `
    <div dir="${dir}" style="width:${ORG_CHART_NODE_WIDTH}px;height:${nodeHeight}px;padding-top:2px;box-sizing:border-box;font-family:${CHART_FONT_FAMILY};">
      <div style="width:100%;height:100%;border-radius:12px;background:var(--card);border:1px solid ${borderColor};${sideAccentStyle}box-shadow:${boxShadow};overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;padding:9px 11px;box-sizing:border-box;transition:border-color 0.2s ease, box-shadow 0.2s ease;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-shrink:0;">
          <span style="font-size:10px;font-weight:500;color:var(--muted-foreground);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${deptName}</span>
          ${deptCodeHtml}
        </div>

        <div style="display:flex;align-items:flex-start;gap:9px;margin:2px 0;min-height:0;flex:1;">
          ${avatarHtml}
          <div style="min-width:0;flex:1;display:flex;flex-direction:column;gap:2px;max-height:100%;overflow-y:auto;">
            <div style="font-size:12px;font-weight:600;color:var(--foreground);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.3;flex-shrink:0;" title="${title}">
              ${title}
            </div>
            ${
              data.memberEntries && data.memberEntries.length > 0
                ? `<div style="display:flex;flex-direction:column;gap:1px;margin-top:1px;">
                    ${data.memberEntries
                      .map(
                        (entry) =>
                          `<div style="font-size:10px;font-weight:500;color:${
                            entry.isInactive ? "#dc2626" : "#2563eb"
                          };overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.38;" title="${escapeHtml(
                            entry.text
                          )}">${escapeHtml(entry.text)}</div>`
                      )
                      .join("")}
                  </div>`
                : data.memberLines && data.memberLines.length > 0
                ? `<div style="display:flex;flex-direction:column;gap:1px;margin-top:1px;">
                    ${data.memberLines
                      .map(
                        (line) =>
                          `<div style="font-size:10px;font-weight:500;color:#2563eb;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.38;" title="${escapeHtml(
                            line
                          )}">${escapeHtml(line)}</div>`
                      )
                      .join("")}
                  </div>`
                : `<div style="font-size:${data.isStructuralGroup ? "10.5px" : "11px"};font-weight:${data.isVacant ? "400" : "500"};font-style:${
                    data.isVacant ? "italic" : "normal"
                  };color:${
                    data.isVacant ? "var(--muted-foreground)" : data.isInactive ? "#dc2626" : "#2563eb"
                  };${
                    data.isStructuralGroup
                      ? "white-space:normal;line-height:1.4;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;"
                      : "overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.3;"
                  }" title="${displayName}">
                    ${displayName}
                  </div>`
            }
          </div>
        </div>

        ${
          showFooter
            ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding-top:4px;border-top:1px solid var(--border);">
                <span style="font-size:9.5px;color:var(--muted-foreground);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${footerText}</span>
                <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">
                  ${extraBadgeHtml}
                  ${subBadgeHtml}
                </div>
              </div>`
            : ""
        }
      </div>
    </div>
  `;
}
