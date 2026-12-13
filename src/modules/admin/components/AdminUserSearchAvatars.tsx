// src/modules/admin/components/AdminUserSearchAvatars.tsx
"use client";

import React, { useMemo, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { getRoleRingClass } from "@/lib/role-avatar";
import { MagnifyingGlass as Search, X, Code, TrendUp as TrendingUp, Folder as FolderKanban, Briefcase, Flask as FlaskConical, CaretDoubleRight as ChevronsRight, CaretRight as ChevronRight, CaretLeft as ChevronLeft } from "@phosphor-icons/react";
import { useTranslations, useLocale } from "next-intl";
import { User } from "../types/admin.types";
import { getLocalizedDepartmentName } from "./AdminUsersTable";

interface AdminUserSearchAvatarsProps {
  users: User[];
  selectedUser: User | null;
  setSelectedUser: (u: User) => void;
  rightSlot?: React.ReactNode;
  className?: string;
}

export function AdminUserSearchAvatars({
  users,
  selectedUser,
  setSelectedUser,
  rightSlot,
  className,
}: AdminUserSearchAvatarsProps) {
  const t = useTranslations("Admin");
  const locale = useLocale();
  const isRtl = locale === "fa";

  const deptConfig: Record<string, { icon: any; iconBg: string }> = {
    engineering: { icon: Code, iconBg: "bg-blue-500 shadow-blue-500/30" },
    Engineering: { icon: Code, iconBg: "bg-blue-500 shadow-blue-500/30" },
    marketDevelopment: { icon: TrendingUp, iconBg: "bg-emerald-500 shadow-emerald-500/30" },
    projectControl: { icon: FolderKanban, iconBg: "bg-amber-500 shadow-amber-500/30" },
    administrative: { icon: Briefcase, iconBg: "bg-slate-500 shadow-slate-500/30" },
    rAndD: { icon: FlaskConical, iconBg: "bg-purple-500 shadow-purple-500/30" },
  };

  const departments = useMemo(() => {
    return Array.from(new Set(users.map((u) => u.department || "engineering")));
  }, [users]);

  const [depIndex, setDepIndex] = useState(0);
  const [userSearch, setUserSearch] = useState("");

  // Sync department when selectedUser changes
  useEffect(() => {
    if (selectedUser?.department) {
      const idx = departments.indexOf(selectedUser.department);
      if (idx !== -1) {
        setDepIndex((prev) => (prev !== idx ? idx : prev));
      }
    }
  }, [selectedUser?.id, selectedUser?.department, departments]);

  // If no user is selected at all, pick the first user of the current department
  useEffect(() => {
    if (!selectedUser && users.length > 0) {
      const depUsers = users.filter((u) => (u.department || "engineering") === departments[depIndex]);
      if (depUsers.length > 0) {
        setSelectedUser(depUsers[0]);
      }
    }
  }, [selectedUser, depIndex, departments, users, setSelectedUser]);

  const currentDepUsers = useMemo(() => {
    return users.filter((u) => (u.department || "engineering") === departments[depIndex]);
  }, [users, departments, depIndex]);

  const displayedPool = useMemo(() => {
    if (!userSearch.trim()) return currentDepUsers;
    const q = userSearch.trim().toLowerCase();
    const matches = users.filter(
      (u) =>
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.id?.includes(q)
    );
    return matches.length > 0 ? matches : currentDepUsers;
  }, [currentDepUsers, users, userSearch]);

  const displayUsers = useMemo(() => {
    if (displayedPool.length === 0) return [];
    const sIdx = displayedPool.findIndex((u) => u.id === selectedUser?.id);
    const len = displayedPool.length;
    if (len <= 4) return displayedPool;

    const res: User[] = [];
    const half = Math.floor(Math.min(5, len) / 2);
    for (let i = -half; i <= half; i++) {
      let idx = (sIdx + i) % len;
      if (idx < 0) idx += len;
      if (!res.some((u) => u.id === displayedPool[idx].id)) {
        res.push(displayedPool[idx]);
      }
    }
    return res;
  }, [displayedPool, selectedUser]);

  const handleNextUser = () => {
    if (displayedPool.length === 0) return;
    const sIdx = displayedPool.findIndex((u) => u.id === selectedUser?.id);
    const nextIdx = (sIdx + 1) % displayedPool.length;
    setSelectedUser(displayedPool[nextIdx]);
  };

  const handlePrevUser = () => {
    if (displayedPool.length === 0) return;
    const sIdx = displayedPool.findIndex((u) => u.id === selectedUser?.id);
    const prevIdx = (sIdx - 1 + displayedPool.length) % displayedPool.length;
    setSelectedUser(displayedPool[prevIdx]);
  };

  const handleNextDep = () => {
    setDepIndex((prev) => (prev + 1) % departments.length);
  };

  const handlePrevDep = () => {
    setDepIndex((prev) => (prev - 1 + departments.length) % departments.length);
  };

  const deptKey = departments[depIndex] || "engineering";
  const currentDept = deptConfig[deptKey] || deptConfig.engineering;

  const deptLabel = getLocalizedDepartmentName(deptKey, locale);

  return (
    <div
      className={cn(
        "bg-card/85 backdrop-blur-xl border border-border/60 rounded-2xl p-2 px-3 flex flex-wrap items-center justify-between gap-2 shrink-0 shadow-xs overflow-visible w-full",
        className
      )}
    >
      {/* Quick User Search Bar */}
      <div className="relative flex items-center h-8 bg-muted/40 rounded-xl border border-border/50 w-full sm:w-[210px] lg:w-[240px] px-2.5 focus-within:ring-1 focus-within:ring-primary/50 shrink-0">
        <Search size={13} className="text-muted-foreground shrink-0 me-1.5" />
        <input
          type="text"
          placeholder={t("searchUser")}
          value={userSearch}
          onChange={(e) => setUserSearch(e.target.value)}
          className="w-full bg-transparent border-none outline-none text-xs text-foreground placeholder:text-muted-foreground"
        />
        {userSearch && (
          <button
            type="button"
            onClick={() => setUserSearch("")}
            className="text-muted-foreground hover:text-foreground p-0.5 cursor-pointer"
            title="Clear"
          >
            <X size={12} />
          </button>
        )}
      </div>

      {/* Fixed-Width Department Selector & Avatars Carousel */}
      <div className="flex items-center gap-1 bg-muted/35 rounded-full h-8 px-1.5 border border-border/40 overflow-visible relative shrink-0">
        {/* Previous Department Button */}
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full size-6 hover:bg-muted text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
          onClick={handlePrevDep}
          title={t("previousDepartment") || "Previous department"}
        >
          <ChevronsRight size={14} className="rtl:rotate-0 rotate-180" />
        </Button>

        {/* Fixed-width Department Name Badge */}
        <div className="flex items-center gap-1.5 px-1.5 py-0.5 w-[135px] sm:w-[165px] shrink-0 select-none overflow-hidden">
          <span className={`size-2 rounded-full shrink-0 ${currentDept.iconBg}`}></span>
          <span className="text-[11px] font-bold text-foreground truncate" title={deptLabel}>
            {deptLabel}
          </span>
        </div>

        {/* Next Department Button */}
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full size-6 hover:bg-muted text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
          onClick={handleNextDep}
          title={t("nextDepartment") || "Next department"}
        >
          <ChevronsRight size={14} className="rtl:rotate-180 rotate-0" />
        </Button>

        <div className="h-4 w-px bg-border/40 mx-0.5 shrink-0" />

        {/* User Navigation: Previous */}
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full size-6 hover:bg-muted text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
          onClick={handlePrevUser}
          title={t("previousUser") || "Previous user"}
        >
          <ChevronRight size={13} className="rtl:rotate-0 rotate-180" />
        </Button>

        {/* Fixed-width Avatars Carousel */}
        <div className="flex items-center justify-center gap-1.5 overflow-visible px-1 w-[196px] shrink-0">
          {displayUsers.map((u) => {
            const isSelected = u.id === selectedUser?.id;
            const enName = (u.firstName || u.lastName)
              ? `${u.firstName || ''} ${u.lastName || ''}`.trim()
              : (u.fullName || u.name || u.email?.split('@')[0] || "User");
            const faName = (u.firstNameFa || u.lastNameFa)
              ? `${u.firstNameFa || ''} ${u.lastNameFa || ''}`.trim()
              : (u.fullNameFa || u.name || enName);
            const displayName = isRtl ? faName : enName;
            const initial = isRtl
              ? (u.firstNameFa?.trim()?.charAt(0) || u.name?.trim()?.charAt(0) || "ک")
              : (u.firstName?.trim()?.charAt(0)?.toUpperCase() || u.name?.trim()?.charAt(0)?.toUpperCase() || "U");
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => setSelectedUser(u)}
                className={cn(
                  "relative rounded-full transition-all shrink-0 cursor-pointer -my-1.5",
                  isSelected
                    ? "ring-2 ring-primary ring-offset-2 ring-offset-background scale-105 z-20"
                    : "opacity-75 hover:opacity-100 hover:scale-105 z-10"
                )}
                title={displayName}
              >
                <Avatar className="size-8 text-xs font-bold border-2 border-background dark:border-slate-800 shadow-sm">
                  <AvatarFallback
                    className="bg-primary/20 text-primary font-bold"
                    style={u.avatarColor ? { backgroundColor: u.avatarColor, color: "#fff" } : undefined}
                  >
                    {initial}
                  </AvatarFallback>
                </Avatar>
              </button>
            );
          })}
        </div>

        {/* User Navigation: Next */}
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full size-6 hover:bg-muted text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
          onClick={handleNextUser}
          title={t("nextUser") || "Next user"}
        >
          <ChevronLeft size={13} className="rtl:rotate-0 rotate-180" />
        </Button>
      </div>

      {/* Unified Right Slot (Dashboard Toolbar) */}
      {rightSlot && (
        <div className="flex items-center gap-1.5 shrink-0">
          {rightSlot}
        </div>
      )}
    </div>
  );
}

