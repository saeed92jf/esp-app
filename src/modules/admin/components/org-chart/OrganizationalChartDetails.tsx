"use client";

import React from "react";
import { Building2, LocateFixed, Mail, MapPin, Phone, UserPlus, Users } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { User } from "../../types/admin.types";
import type { OrgChartNodeData } from "./OrganizationalChartTypes";
import { formatNodePersonName, getNodeAvatarColor, getNodeUserInitial } from "./OrganizationalChartUtils";

export interface OrganizationalChartDetailsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  node: OrgChartNodeData | null;
  parentNode: OrgChartNodeData | null;
  subordinateNodes: OrgChartNodeData[];
  isRtl: boolean;
  locale: string;
  onAssignPosition: (opts: { user?: User; department: string; position: string }) => void;
  onFocusNode: (nodeId: string) => void;
  labels: {
    detailsTitle: string;
    departmentLabel: string;
    positionLabel: string;
    employeeIdLabel: string;
    workLocationLabel: string;
    emailLabel: string;
    phoneLabel: string;
    reportsToLabel: string;
    subordinatesLabel: string;
    assignedStaffLabel: string;
    assignOrEditBtn: string;
    focusInChartBtn: string;
    closeBtn: string;
    vacantLabel: string;
    noSubordinates: string;
  };
}

export function OrganizationalChartDetails({
  open,
  onOpenChange,
  node,
  parentNode,
  subordinateNodes,
  isRtl,
  locale,
  onAssignPosition,
  onFocusNode,
  labels,
}: OrganizationalChartDetailsProps) {
  if (!node) return null;

  const title = isRtl ? node.titleFa : node.titleEn;
  const deptName = isRtl ? node.departmentNameFa : node.departmentNameEn;
  const parentTitle = parentNode ? (isRtl ? parentNode.titleFa : parentNode.titleEn) : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        dir={isRtl ? "rtl" : "ltr"}
        className="w-[95vw] max-w-xl p-0 gap-0 rounded-3xl border border-border/60 bg-card shadow-2xl overflow-hidden"
      >
        <DialogHeader className="m-0 p-5 pb-4 border-b border-border/40 bg-muted/15">
          <div className="flex items-start gap-3.5">
            <Avatar className="size-12 rounded-2xl shrink-0 border border-border/60 shadow-xs">
              {node.avatarUrl && <AvatarImage src={node.avatarUrl} />}
              <AvatarFallback
                className="text-base font-bold text-white uppercase rounded-2xl"
                style={{ backgroundColor: node.isVacant ? "#64748b" : node.avatarColor }}
              >
                {node.isVacant ? "?" : node.avatarInitial}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <DialogTitle className="text-base font-bold text-foreground">
                  {title}
                </DialogTitle>
                <Badge variant="outline" className="text-[10px] font-semibold px-2 py-0">
                  {node.departmentCode}
                </Badge>
              </div>
              <DialogDescription className="text-xs text-muted-foreground mt-1">
                {node.isVacant ? labels.vacantLabel : node.fullName}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="p-5 space-y-4 max-h-[65vh] overflow-y-auto custom-scrollbar">
          {/* Core Meta */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-2xl bg-muted/25 border border-border/40 space-y-1">
              <span className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                <Building2 className="size-3.5 text-primary" />
                {labels.departmentLabel}
              </span>
              <p className="font-semibold text-foreground">{deptName}</p>
            </div>

            {parentTitle && (
              <div
                onClick={() => {
                  if (parentNode) {
                    onFocusNode(parentNode.id);
                    onOpenChange(false);
                  }
                }}
                className="p-3 rounded-2xl bg-muted/25 border border-border/40 hover:border-primary/50 space-y-1 cursor-pointer transition-colors"
              >
                <span className="text-[11px] text-muted-foreground">
                  {labels.reportsToLabel}
                </span>
                <p className="font-semibold text-primary truncate">{parentTitle}</p>
              </div>
            )}

            {node.employeeId && (
              <div className="p-3 rounded-2xl bg-muted/25 border border-border/40 space-y-1">
                <span className="text-[11px] text-muted-foreground">{labels.employeeIdLabel}</span>
                <p className="font-semibold text-foreground font-mono">{node.employeeId}</p>
              </div>
            )}

            {node.workLocation && (
              <div className="p-3 rounded-2xl bg-muted/25 border border-border/40 space-y-1">
                <span className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                  <MapPin className="size-3.5 text-primary" />
                  {labels.workLocationLabel}
                </span>
                <p className="font-semibold text-foreground">{node.workLocation}</p>
              </div>
            )}

            {node.email && (
              <div className="p-3 rounded-2xl bg-muted/25 border border-border/40 space-y-1">
                <span className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                  <Mail className="size-3.5 text-primary" />
                  {labels.emailLabel}
                </span>
                <p className="font-medium text-foreground truncate" dir="ltr">{node.email}</p>
              </div>
            )}

            {node.phone && (
              <div className="p-3 rounded-2xl bg-muted/25 border border-border/40 space-y-1">
                <span className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                  <Phone className="size-3.5 text-primary" />
                  {labels.phoneLabel}
                </span>
                <p className="font-medium text-foreground font-mono" dir="ltr">{node.phone}</p>
              </div>
            )}
          </div>

          {/* Assigned Staff List */}
          {node.matchedUsers.length > 0 && (
            <div className="space-y-2">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Users className="size-3.5 text-primary" />
                {labels.assignedStaffLabel} ({node.matchedUsers.length})
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(node.memberDetails && node.memberDetails.length > 0
                  ? node.memberDetails
                  : node.matchedUsers.map((u) => ({
                      user: u,
                      roleTitleFa: u.jobTitle || node.titleFa,
                      roleTitleEn: node.titleEn,
                    }))
                ).map((item, idx) => {
                  const u = item.user;
                  const roleLabel = isRtl ? item.roleTitleFa : item.roleTitleEn;
                  return (
                    <button
                      key={`${u.id}-${idx}`}
                      type="button"
                      onClick={() => {
                        onOpenChange(false);
                        onAssignPosition({
                          user: u,
                          department: node.departmentNameFa,
                          position: item.roleTitleFa || node.titleFa,
                        });
                      }}
                      className="flex items-center gap-2.5 p-2 rounded-xl bg-background border border-border/60 hover:border-primary/60 text-start cursor-pointer transition-all"
                    >
                      <Avatar className="size-8 rounded-lg shrink-0 border border-border/40">
                        {u.avatar && <AvatarImage src={u.avatar} />}
                        <AvatarFallback
                          className="text-[10px] font-bold text-white rounded-lg"
                          style={{ backgroundColor: getNodeAvatarColor(u) }}
                        >
                          {getNodeUserInitial(u, isRtl)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold text-primary truncate">
                          {roleLabel}
                        </p>
                        <p className="text-xs font-medium text-foreground truncate">
                          {formatNodePersonName(u, locale, isRtl)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Direct Subordinates */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-foreground block">
              {labels.subordinatesLabel} ({subordinateNodes.length})
            </span>
            {subordinateNodes.length === 0 ? (
              <p className="text-xs text-muted-foreground italic">{labels.noSubordinates}</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {subordinateNodes.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      onFocusNode(sub.id);
                      onOpenChange(false);
                    }}
                    className="p-2.5 rounded-xl bg-muted/20 hover:bg-muted/40 border border-border/40 hover:border-primary/50 text-start transition-all cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-foreground truncate">
                      {isRtl ? sub.titleFa : sub.titleEn}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                      {sub.isVacant ? labels.vacantLabel : sub.fullName}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="m-0 p-4 border-t border-border/40 bg-muted/15 flex flex-row items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              onFocusNode(node.id);
              onOpenChange(false);
            }}
            className="rounded-xl text-xs gap-1.5 cursor-pointer"
          >
            <LocateFixed className="size-3.5" />
            <span>{labels.focusInChartBtn}</span>
          </Button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="rounded-xl text-xs cursor-pointer"
            >
              {labels.closeBtn}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                onOpenChange(false);
                onAssignPosition({
                  user: node.user,
                  department: node.departmentNameFa,
                  position: node.titleFa,
                });
              }}
              className="rounded-xl text-xs gap-1.5 cursor-pointer"
            >
              <UserPlus className="size-3.5" />
              <span>{labels.assignOrEditBtn}</span>
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
