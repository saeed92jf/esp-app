"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Envelope as Mail, Phone, MapPin, GraduationCap, Briefcase, Copy, Check } from "@phosphor-icons/react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import type { User } from "@/modules/admin/types/admin.types";
import type { PersonnelItem } from "../types";
import {
  getDirectoryDepartmentLabel,
  getDirectoryFloorLabel,
  getDirectoryLocationLabel,
  getDirectoryManagerLabel,
  getDirectoryValidEmail,
  getLocalizedJobTitle,
  getLocalizedText,
  getSingleLocalizedName,
} from "../utils";
import {
  resolveDegreeLabel,
  resolveStudyFieldLabel,
  resolveUniversityLabel,
} from "@/config/profile-options";

interface PersonnelDetailModalProps {
  person: PersonnelItem | null;
  allUsersLookup: User[];
  isOpen: boolean;
  onClose: () => void;
}

export function PersonnelDetailModal({
  person,
  allUsersLookup,
  isOpen,
  onClose,
}: PersonnelDetailModalProps) {
  const locale = useLocale();
  const isFa = locale === "fa";
  const t = useTranslations("Directory");
  const [copiedField, setCopiedField] = useState<string | null>(null);

  if (!person) return null;

  const isActive = Boolean(person.isActive);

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
  const validEmail = getDirectoryValidEmail(person.email);
  const localizedLocation = getDirectoryLocationLabel(person.contact.workLocation, locale);
  const localizedFloor = getDirectoryFloorLabel(person.contact.floor, locale);
  const localizedJobTitle = getLocalizedJobTitle(person, locale);
  const localizedDept = getDirectoryDepartmentLabel(person.department, locale);
  const localizedManager = getDirectoryManagerLabel(person, allUsersLookup, locale);

  const rawDegree =
    typeof person.education.degree === "string"
      ? person.education.degree
      : getLocalizedText(person.education.degree, locale);
  const localizedDegree = resolveDegreeLabel(rawDegree, locale);
  const rawField =
    typeof person.education.fieldOfStudy === "string"
      ? person.education.fieldOfStudy
      : getLocalizedText(person.education.fieldOfStudy as unknown as string, locale);
  const localizedField = resolveStudyFieldLabel(rawField, locale);
  const rawUni =
    typeof person.education.university === "string"
      ? person.education.university
      : getLocalizedText(person.education.university as unknown as string, locale);
  const localizedUni = resolveUniversityLabel(rawUni, locale);

  const ringGradient = isActive
    ? "from-emerald-500 via-sky-500 to-indigo-600"
    : "from-rose-500 via-amber-500 to-rose-700";

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[95vw] sm:max-w-3xl md:max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl p-0 border border-border/60 bg-background/95 backdrop-blur-2xl shadow-2xl flex flex-col font-sans">
        <DialogTitle className="sr-only">{displayName}</DialogTitle>

        {/* Top Hero Banner */}
        <div
          className={cn(
            "h-28 sm:h-36 w-full relative shrink-0 overflow-hidden transition-all duration-300",
            isActive
              ? "bg-gradient-to-r from-blue-800 via-sky-700 to-emerald-700"
              : "bg-gradient-to-r from-rose-800 via-rose-700 to-amber-700"
          )}
        >
          <div className="absolute top-0 end-0 w-80 h-80 bg-white/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 start-0 w-80 h-80 bg-black/20 rounded-full blur-2xl pointer-events-none" />
        </div>

        {/* Centered Profile Avatar & Identity Header */}
        <div className="relative mx-auto -mt-16 sm:-mt-20 z-10 flex flex-col items-center px-6 shrink-0">
          <div
            className={`relative p-1 rounded-full bg-gradient-to-tr ${ringGradient} shadow-2xl ring-4 ring-background transition-all duration-300`}
          >
            <Avatar className="size-28 sm:size-32 rounded-full border-2 border-background shadow-inner">
              {person.avatar ? (
                <AvatarImage
                  src={person.avatar}
                  alt={displayName}
                  className="object-cover size-full rounded-full"
                />
              ) : null}
              <AvatarFallback
                className="text-4xl sm:text-5xl font-bold text-white rounded-full"
                style={{ backgroundColor: person.avatarColor || "#0284c7" }}
              >
                {getInitials(displayName)}
              </AvatarFallback>
            </Avatar>
          </div>

          <div className="mt-3.5 text-center space-y-2 max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
              {displayName}
            </h2>

            {/* Active / Terminated Status Badge */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {isActive ? (
                <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs px-3.5 py-1 font-semibold shadow-sm rounded-full gap-1.5">
                  <span className="size-1.5 rounded-full bg-white" />
                  <span>{t("card.activeBadge")}</span>
                </Badge>
              ) : (
                <Badge className="bg-rose-600 hover:bg-rose-700 text-white text-xs px-3.5 py-1 font-semibold shadow-sm rounded-full gap-1.5">
                  <span className="size-1.5 rounded-full bg-white" />
                  <span>{t("card.inactiveBadge")}</span>
                </Badge>
              )}

              {person.personnelCode && (
                <Badge
                  variant="secondary"
                  className={cn("text-xs px-3 py-1 rounded-full font-semibold tabular-nums", isFa && "fa-num")}
                >
                  {t("modal.personnelCode")} {person.personnelCode}
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* Modal Scrollable Content Body */}
        <div className="p-6 sm:p-8 space-y-6 pt-5 flex-1">
          {/* Quick Contact & Extension Ribbon */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5 p-4 rounded-2xl bg-muted/40 border border-border/50 text-xs">
            {/* Extension */}
            <div className="flex items-center justify-between gap-2.5 p-1">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-muted-foreground text-[11px]">
                    {t("modal.extension")}
                  </p>
                  <p className={cn("font-bold text-sm text-primary tabular-nums", isFa && "fa-num")}>
                    {person.contact.extension || t("modal.none")}
                  </p>
                </div>
              </div>
              {person.contact.extension && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:text-foreground shrink-0 rounded-full"
                  onClick={() =>
                    copyToClipboard(
                      person.contact.extension,
                      t("modal.extension")
                    )
                  }
                  title={t("modal.extension")}
                >
                  {copiedField === t("modal.extension") ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </Button>
              )}
            </div>

            {/* Corporate Email */}
            <div className="flex items-center justify-between gap-2.5 p-1 sm:border-s sm:ps-3.5 border-border/50">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-muted-foreground text-[11px]">
                    {t("modal.email")}
                  </p>
                  {validEmail ? (
                    <a
                      href={`mailto:${validEmail}`}
                      className="text-xs text-foreground truncate block hover:underline dir-ltr text-start"
                      title={validEmail}
                    >
                      {validEmail}
                    </a>
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      {t("card.noEmail")}
                    </span>
                  )}
                </div>
              </div>
              {validEmail && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:text-foreground shrink-0 rounded-full"
                  onClick={() =>
                    copyToClipboard(validEmail, t("modal.email"))
                  }
                  title={t("modal.email")}
                >
                  {copiedField === t("modal.email") ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </Button>
              )}
            </div>

            {/* Work Location */}
            <div className="flex items-center gap-3 p-1 sm:border-s sm:ps-3.5 border-border/50 col-span-1 sm:col-span-2 md:col-span-1">
              <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-muted-foreground text-[11px]">
                  {t("modal.location")}
                </p>
                <p className={cn("text-xs text-foreground font-medium truncate tabular-nums", isFa && "fa-num")}>
                  {localizedLocation || t("modal.none")}
                  {localizedFloor ? ` (${localizedFloor})` : ""}
                </p>
              </div>
            </div>
          </div>

          {/* Organizational Role Details */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-primary" />
              <span>{t("modal.groupRoles")}</span>
            </h3>

            <div className="rounded-2xl border border-border/60 bg-muted/20 p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5 text-xs">
                <div>
                  <span className="text-muted-foreground">
                    {t("modal.jobTitle")}
                  </span>{" "}
                  <span className="font-bold text-foreground">
                    {localizedJobTitle || t("modal.none")}
                  </span>
                </div>

                <div>
                  <span className="text-muted-foreground">
                    {t("modal.department")}
                  </span>{" "}
                  <span className="font-bold text-foreground">
                    {localizedDept || t("modal.none")}
                  </span>
                </div>

                <div>
                  <span className="text-muted-foreground">
                    {t("modal.manager")}
                  </span>{" "}
                  <span className="font-medium text-foreground">
                    {localizedManager || t("modal.none")}
                  </span>
                </div>

                <div>
                  <span className="text-muted-foreground">
                    {t("modal.dedicatedEmail")}
                  </span>{" "}
                  {validEmail ? (
                    <a
                      href={`mailto:${validEmail}`}
                      className="text-primary hover:underline dir-ltr inline-block text-start"
                    >
                      {validEmail}
                    </a>
                  ) : (
                    <span className="text-muted-foreground">{t("modal.none")}</span>
                  )}
                </div>
              </div>

              {person.duties && (
                <div className="pt-3 border-t border-border/40 text-xs space-y-1.5">
                  <span className="text-muted-foreground font-semibold block">
                    {t("modal.duties")}
                  </span>
                  <p className="text-foreground/90 leading-relaxed bg-background/60 p-3 rounded-xl border border-border/40 whitespace-pre-line text-xs">
                    {person.duties}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Education Info */}
          {(person.education.degree || person.education.university) && (
            <div className="rounded-2xl border border-border/50 bg-muted/20 p-4.5 space-y-2.5 text-xs">
              <div className="flex items-center gap-2 font-bold text-foreground">
                <GraduationCap className="w-4 h-4 text-primary" />
                <span>{t("modal.educationTitle")}</span>
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-muted-foreground">
                {localizedDegree && (
                  <span>
                    <strong className="text-foreground">
                      {t("modal.degree")}
                    </strong>{" "}
                    {localizedDegree}
                  </span>
                )}
                {localizedField && localizedField !== "—" && (
                  <span>
                    <strong className="text-foreground">
                      {t("modal.field")}
                    </strong>{" "}
                    {localizedField}
                  </span>
                )}
                {localizedUni && localizedUni !== "—" && (
                  <span>
                    <strong className="text-foreground">
                      {t("modal.university")}
                    </strong>{" "}
                    {localizedUni}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Footer Action */}
          <div className="flex justify-end pt-2">
            <Button
              variant="outline"
              onClick={onClose}
              className="rounded-xl text-xs px-5 h-9"
            >
              {t("modal.close")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
