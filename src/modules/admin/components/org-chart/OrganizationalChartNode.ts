import type { OrgChartHierarchyNode } from "d3-org-chart";
import type { OrgChartNodeData, OrgChartNodeRenderLabels } from "./OrganizationalChartTypes";
import { escapeHtml } from "./OrganizationalChartUtils";

export const ORG_CHART_NODE_WIDTH = 268;
export const ORG_CHART_NODE_HEIGHT = 136;

export function getOrgChartNodeHeight(data?: OrgChartNodeData): number {
  const entriesCount = data?.memberEntries?.length || data?.memberLines?.length || 0;
  if (entriesCount <= 2) return ORG_CHART_NODE_HEIGHT;
  return Math.min(420, 88 + entriesCount * 26);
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

  const normSearch = (v?: string) =>
    (v || "")
      .trim()
      .toLowerCase()
      .replace(/[ي]/g, "ی")
      .replace(/[ك]/g, "ک")
      .replace(/[\u200c\s]+/g, " ");
  const normalizedQuery = normSearch(labels.highlightQuery);
  const matchesSearchText = (text?: string) =>
    Boolean(normalizedQuery && text && normSearch(text).includes(normalizedQuery));

  const isTargetNode = Boolean(labels.highlightedTargetId && data.id === labels.highlightedTargetId);
  const isHighlighted = Boolean(
    data._highlighted ||
      data._upToTheRootHighlighted ||
      node._highlighted ||
      node._upToTheRootHighlighted ||
      isTargetNode
  );
  const isDimmed = Boolean(labels.hasActiveHighlight && !isHighlighted);
  const isCentered = Boolean(data._centered);

  const borderWidth = isTargetNode ? "2.5px" : isHighlighted ? "2px" : isCentered ? "1.5px" : "1px";
  const borderColor = isHighlighted ? "#d97706" : isCentered ? "#2563eb" : "var(--border)";
  const boxShadow = isTargetNode || isHighlighted
    ? "0 2px 8px rgba(217, 119, 6, 0.22)"
    : isCentered
    ? "0 2px 6px rgba(37, 99, 235, 0.12)"
    : "0 1px 3px rgba(0, 0, 0, 0.05)";
  const wrapperOpacityStyle = isDimmed ? "opacity:0.24;filter:grayscale(35%);" : "opacity:1;";

  const deptCodeHtml = labels.showDeptCode
    ? `<span style="font-family:${CHART_MONO_FAMILY};font-size:9px;font-weight:600;padding:1px 5px;border-radius:5px;background:color-mix(in oklab, var(--border) 55%, transparent);color:var(--muted-foreground);flex-shrink:0;letter-spacing:0.04em;">${deptCode}</span>`
    : "";

  const extraBadgeHtml = "";

  const subCount = data._directSubordinates || 0;
  const subBadgeHtml =
    subCount > 0
      ? `<span style="font-family:${CHART_MONO_FAMILY};font-size:10px;font-weight:600;color:var(--muted-foreground);white-space:nowrap;">${subCount}</span>`
      : "";

  const footerText = labels.showLocation ? escapeHtml(data.workLocation || data.employeeId || "") : "";
  const showFooter = Boolean(footerText || extraBadgeHtml || subBadgeHtml);

  const sideAccentStyle = isHighlighted
    ? isRtl
      ? "border-right:4px solid #d97706;"
      : "border-left:4px solid #d97706;"
    : isRtl
    ? "border-right:3px solid #64748b;"
    : "border-left:3px solid #64748b;";

  const cardSurfaceBg = "background:var(--muted);background:color-mix(in oklab, var(--muted) 88%, var(--border) 12%);";

  const renderEntryAvatarHtml = (entry: NonNullable<OrgChartNodeData["memberEntries"]>[number]) => {
    if (entry.isVacant) {
      return `<div style="width:22px;height:22px;border-radius:9999px;background:color-mix(in oklab, var(--border) 60%, transparent);color:var(--muted-foreground);display:flex;align-items:center;justify-content:center;font-weight:600;font-size:10px;flex-shrink:0;">?</div>`;
    }
    if (entry.avatarUrl) {
      return `<img src="${escapeHtml(entry.avatarUrl)}" alt="${escapeHtml(entry.text)}" style="width:22px;height:22px;border-radius:9999px;object-fit:cover;border:1px solid var(--border);flex-shrink:0;" />`;
    }
    const bg = escapeHtml(entry.avatarColor || "#2563eb");
    const init = escapeHtml(entry.avatarInitial || "?");
    return `<div style="width:22px;height:22px;border-radius:9999px;background:${bg};color:#ffffff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:9.5px;flex-shrink:0;box-shadow:inset 0 0 0 1px rgba(255,255,255,0.2);">${init}</div>`;
  };

  return `
    <div dir="${dir}" style="width:${ORG_CHART_NODE_WIDTH}px;height:${nodeHeight}px;padding-top:2px;box-sizing:border-box;font-family:${CHART_FONT_FAMILY};${wrapperOpacityStyle}transition:opacity 0.2s ease,filter 0.2s ease;">
      <div style="width:100%;height:100%;border-radius:12px;${cardSurfaceBg}border:${borderWidth} solid ${borderColor};${sideAccentStyle}box-shadow:${boxShadow};overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;padding:9px 11px;box-sizing:border-box;transition:border-color 0.2s ease,box-shadow 0.2s ease;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-shrink:0;">
          <span style="font-size:10px;font-weight:500;color:var(--muted-foreground);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${deptName}</span>
          ${deptCodeHtml}
        </div>

        <div style="display:flex;flex-direction:column;gap:4px;margin:3px 0;min-height:0;flex:1;">
          <div style="font-size:12px;font-weight:600;color:${isTargetNode ? "#d97706" : "var(--foreground)"};overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.3;flex-shrink:0;" title="${title}">
            ${title}
          </div>
          ${
            data.memberEntries && data.memberEntries.length > 0
              ? `<div style="display:flex;flex-direction:column;gap:4px;min-height:0;flex:1;overflow-y:auto;">
                  ${data.memberEntries
                    .map((entry) => {
                      const isPersonMatch = !entry.isVacant && isTargetNode && matchesSearchText(entry.text);
                      const entryColor = entry.isVacant
                        ? "var(--muted-foreground)"
                        : isPersonMatch
                        ? "#d97706"
                        : entry.isInactive
                        ? "#dc2626"
                        : "#2563eb";
                      const entryHighlightStyle = isPersonMatch
                        ? "display:inline-block;max-width:100%;box-sizing:border-box;background:rgba(245,158,11,0.18);border:1px solid rgba(217,119,6,0.55);border-radius:6px;padding:2px 7px;line-height:1.45;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:middle;"
                        : "min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.4;";
                      const fullTitle = entry.roleLabel
                        ? `${entry.roleLabel}: ${entry.text}`
                        : entry.text;
                      return `<div style="display:flex;align-items:center;gap:7px;min-height:${isPersonMatch ? "24px" : "22px"};flex-shrink:0;" title="${escapeHtml(
                        fullTitle
                      )}">
                        ${renderEntryAvatarHtml(entry)}
                        <div style="min-width:0;flex:1;display:flex;align-items:center;gap:4px;">
                          ${
                            entry.roleLabel
                              ? `<span style="font-size:9.5px;font-weight:500;color:var(--muted-foreground);white-space:nowrap;flex-shrink:0;">${escapeHtml(
                                  entry.roleLabel
                                )}: </span>`
                              : ""
                          }<span style="font-size:10.5px;font-weight:${isPersonMatch ? "700" : "600"};font-style:${
                            entry.isVacant ? "italic" : "normal"
                          };color:${entryColor};${entryHighlightStyle}">${escapeHtml(entry.text)}</span>
                        </div>
                      </div>`;
                    })
                    .join("")}
                </div>`
              : data.memberLines && data.memberLines.length > 0
              ? `<div style="display:flex;flex-direction:column;gap:3px;margin-top:1px;overflow-y:auto;">
                  ${data.memberLines
                    .map((line) => {
                      const isLineMatch = isTargetNode && matchesSearchText(line);
                      return `<div style="font-size:10px;font-weight:${isLineMatch ? "700" : "500"};color:${
                        isLineMatch ? "#d97706" : "#2563eb"
                      };${
                        isLineMatch
                          ? "display:inline-block;max-width:100%;align-self:flex-start;box-sizing:border-box;background:rgba(245,158,11,0.18);border:1px solid rgba(217,119,6,0.55);border-radius:6px;padding:2px 7px;line-height:1.45;"
                          : "line-height:1.4;"
                      }overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex-shrink:0;" title="${escapeHtml(
                        line
                      )}">${escapeHtml(line)}</div>`;
                    })
                    .join("")}
                </div>`
              : (() => {
                  const isSingleMatch = !data.isVacant && isTargetNode && matchesSearchText(displayName);
                  const singleStyle = isSingleMatch
                    ? "background:rgba(245,158,11,0.18);border:1px solid rgba(217,119,6,0.55);border-radius:6px;padding:2px 8px;display:inline-block;align-self:flex-start;max-width:100%;box-sizing:border-box;line-height:1.5;flex-shrink:0;"
                    : "";
                  return `<div style="font-size:${data.isStructuralGroup ? "10.5px" : "11px"};font-weight:${
                    isSingleMatch ? "700" : data.isVacant ? "400" : "500"
                  };font-style:${
                    data.isVacant ? "italic" : "normal"
                  };color:${
                    isSingleMatch
                      ? "#d97706"
                      : data.isVacant
                      ? "var(--muted-foreground)"
                      : data.isInactive
                      ? "#dc2626"
                      : "#2563eb"
                  };${singleStyle}${
                    data.isStructuralGroup
                      ? "white-space:normal;line-height:1.4;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;"
                      : `overflow:hidden;text-overflow:ellipsis;white-space:nowrap;${isSingleMatch ? "" : "line-height:1.4;"}`
                  }" title="${displayName}">
                    ${displayName}
                  </div>`;
                })()
          }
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
