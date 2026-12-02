"use client";

import React, { useState } from "react";
import {
  Phone,
  Mail,
  MapPin,
  Copy,
  Check,
  ExternalLink,
  Briefcase,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import type { User } from "@/modules/admin/types/admin.types";
import type { PersonnelItem } from "../types";
import {
  getDirectoryDepartmentLabel,
  getDirectoryLocationLabel,
  getDirectoryManagerLabel,
  getDirectoryValidEmail,
  getLocalizedJobTitle,
  getLocalizedText,
  getSingleLocalizedName,
} from "../utils";

interface PersonnelCardProps {
  person: PersonnelItem;
  allUsersLookup: User[];
  onOpenDetails: (person: PersonnelItem) => void;
}

export function PersonnelCard({
  person,
  allUsersLookup,
  onOpenDetails,
}: PersonnelCardProps) {
  const locale = useLocale();
  const isFa = locale === "fa";
  const t = useTranslations("Directory");
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const copyToClipboard = (text: string, label: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(label);
    toast.success(`${label} ${t("card.copied")}`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const getInitials = (name: string) => {
    if (!name) return "EP";
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const displayName = getSingleLocalizedName(person, locale);
  const localizedDept = getDirectoryDepartmentLabel(person.department, locale);
  const localizedTitle = getLocalizedJobTitle(person, locale);
  const localizedManager = getDirectoryManagerLabel(person, allUsersLookup, locale);
  const validEmail = getDirectoryValidEmail(person.email);
  const localizedLocation = getDirectoryLocationLabel(person.contact.workLocation, locale);
  const localizedFloor = getLocalizedText(person.contact.floor, locale);
  const isActive = Boolean(person.isActive);

  return (
    <div
      className={cn(
        "group relative flex flex-col justify-between overflow-hidden rounded-2xl border transition-all duration-300 font-sans",
        "bg-white dark:bg-card shadow-xs hover:shadow-xl hover:-translate-y-1",
        isActive
          ? "border-border/60 hover:border-primary/45"
          : "border-rose-500/25 hover:border-rose-500/45 bg-rose-500/[0.015]"
      )}
    >
      {/* Top Banner Accent */}
      <div
        className={cn(
          "h-1.5 w-full transition-all duration-300",
          isActive
            ? "bg-gradient-to-r from-emerald-500 to-primary"
            : "bg-gradient-to-r from-rose-500 to-amber-500"
        )}
      />

      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Card Header: Active / Terminated Status Badge & Extension Preview */}
          <div className="min-h-7 flex items-center justify-between gap-2 mb-3.5">
            {isActive ? (
              <Badge
                variant="outline"
                className="h-6.5 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-xs px-2.5 py-0 font-semibold flex items-center gap-1.5"
              >
                <span className="size-1.5 rounded-full bg-emerald-500 shrink-0" />
                <span>{t("card.activeBadge")}</span>
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="h-6.5 bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30 text-xs px-2.5 py-0 font-semibold flex items-center gap-1.5"
              >
                <span className="size-1.5 rounded-full bg-rose-500 shrink-0" />
                <span>{t("card.inactiveBadge")}</span>
              </Badge>
            )}

            {person.contact.extension ? (
              <span
                className={cn(
                  "text-sm sm:text-base text-foreground font-extrabold flex items-center gap-1.5 tabular-nums tracking-tight",
                  isFa && "fa-num"
                )}
              >
                <Phone className="w-4 h-4 text-primary fill-primary shrink-0" />
                <span>{person.contact.extension}</span>
              </span>
            ) : (
              <span className="text-sm text-transparent select-none">-</span>
            )}
          </div>

          {/* User Identity: Circular Avatar, Strictly Single-Language Name & Department */}
          <div className="flex items-center gap-3.5 mb-4 h-14">
            <Avatar className="h-14 w-14 rounded-full ring-2 ring-primary/20 shadow-md shrink-0">
              {person.avatar ? (
                <AvatarImage
                  src={person.avatar}
                  alt={displayName}
                  className="object-cover size-full rounded-full"
                />
              ) : null}
              <AvatarFallback
                className="rounded-full font-bold text-white text-base"
                style={{ backgroundColor: person.avatarColor || "#0284c7" }}
              >
                {getInitials(displayName)}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0 flex-1 flex flex-col justify-center h-full">
              <h3 className="text-base font-bold text-foreground leading-snug truncate group-hover:text-primary transition-colors">
                {displayName}
              </h3>

              {/* Department Tag */}
              <div className="mt-1 h-5 flex items-center">
                {localizedDept ? (
                  <span
                    className="inline-flex items-center text-[11px] px-2 py-0.5 rounded-md font-medium text-muted-foreground bg-muted/60 transition-colors duration-300 truncate max-w-full"
                    title={localizedDept}
                  >
                    <span className="truncate">{localizedDept}</span>
                  </span>
                ) : (
                  <span className="text-[11px] text-muted-foreground/35 select-none">-</span>
                )}
              </div>
            </div>
          </div>

          {/* Job Title & Direct Manager Block */}
          <div className="h-[76px] rounded-xl bg-slate-50 dark:bg-muted/40 border border-slate-100 dark:border-border/40 p-2.5 mb-3.5 flex flex-col justify-between text-xs transition-all duration-300">
            <div className="flex items-center gap-2 min-w-0">
              <Briefcase className="w-3.5 h-3.5 shrink-0 text-primary/80" />
              <span
                className="text-foreground font-semibold truncate text-[12px] leading-tight"
                title={localizedTitle || ""}
              >
                {localizedTitle || t("card.none")}
              </span>
            </div>

            <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1.5 border-t border-border/30 gap-2">
              {localizedManager ? (
                <span
                  className="truncate max-w-[195px]"
                  title={`${t("modal.manager")} ${localizedManager}`}
                >
                  <span className="text-muted-foreground/75 text-[10.5px]">
                    {t("modal.manager")}{" "}
                  </span>
                  <span className="font-semibold text-foreground/90 text-[11px]">
                    {localizedManager}
                  </span>
                </span>
              ) : (
                <span className="text-[10.5px] text-muted-foreground/60 truncate">
                  {t("modal.manager")} {t("card.none")}
                </span>
              )}

              {person.personnelCode ? (
                <span className={cn("text-[10px] font-semibold text-muted-foreground/80 shrink-0 tabular-nums", isFa && "fa-num")}>
                  #{person.personnelCode}
                </span>
              ) : null}
            </div>
          </div>

          {/* Contact Strip */}
          <div className="space-y-2 text-xs mb-3">
            {/* Internal Extension */}
            <div className="h-9.5 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-sky-50 dark:bg-primary/[0.06] border border-sky-100 dark:border-primary/15">
              <div className="flex items-center gap-2 text-foreground font-medium min-w-0">
                <div className="w-5.5 h-5.5 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                  <Phone className="w-3 h-3" />
                </div>
                <span className="truncate text-xs">{t("card.extensionLabel")}</span>
                <span className={cn("font-bold text-xs text-primary shrink-0 tabular-nums", isFa && "fa-num")}>
                  {person.contact.extension || t("card.none")}
                </span>
              </div>
              {person.contact.extension ? (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
                  onClick={() =>
                    copyToClipboard(person.contact.extension, t("card.extension"))
                  }
                  title={t("card.extension")}
                >
                  {copiedField === t("card.extension") ? (
                    <Check className="w-3 h-3 text-emerald-500" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </Button>
              ) : (
                <div className="w-6 h-6" />
              )}
            </div>

            {/* Email Row */}
            <div className="h-7 flex items-center justify-between gap-2 px-1 text-muted-foreground">
              {validEmail ? (
                <>
                  <a
                    href={`mailto:${validEmail}`}
                    className="flex items-center gap-2 truncate dir-ltr text-start hover:underline hover:text-foreground transition-colors min-w-0"
                    title={validEmail}
                  >
                    <Mail className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                    <span className="truncate text-[11px]">{validEmail}</span>
                  </a>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-5 w-5 text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
                    onClick={() =>
                      copyToClipboard(validEmail, t("card.corporateEmail"))
                    }
                    title={t("card.corporateEmail")}
                  >
                    {copiedField === t("card.corporateEmail") ? (
                      <Check className="w-2.5 h-2.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-2.5 h-2.5" />
                    )}
                  </Button>
                </>
              ) : (
                <div className="flex items-center gap-2 text-muted-foreground/50 select-none">
                  <Mail className="w-3.5 h-3.5 shrink-0 opacity-50" />
                  <span className="text-[11px] italic">{t("card.noEmail")}</span>
                </div>
              )}
            </div>

            {/* Location Row */}
            <div className="h-6 flex items-center gap-2 text-muted-foreground px-1">
              <MapPin className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              {localizedLocation ? (
                <span
                  className="truncate text-[11px]"
                  title={`${localizedLocation} ${localizedFloor ? `(${localizedFloor})` : ""}`}
                >
                  {localizedLocation}{" "}
                  {localizedFloor ? `(${localizedFloor})` : ""}
                </span>
              ) : (
                <span className="text-[11px] text-muted-foreground/40 italic select-none">
                  {t("card.none")}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Card Footer Button */}
      <div className="p-4 pt-0">
        <Button
          variant="outline"
          size="sm"
          className="w-full text-xs font-medium rounded-xl bg-slate-50/50 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all duration-300 cursor-pointer"
          onClick={() => onOpenDetails(person)}
        >
          <span>{t("card.viewProfile")}</span>
          <ExternalLink className="w-3 h-3 ms-1.5" />
        </Button>
      </div>
    </div>
  );
}
