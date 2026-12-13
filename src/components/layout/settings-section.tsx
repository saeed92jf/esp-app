"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { Monitor, Moon, Sun, User } from "@phosphor-icons/react";
import { toast } from "sonner";
import { motion } from "motion/react";

import { cn } from "@/lib/utils";

const MODE_OPTIONS = [
  { value: "system", labelKey: "system", icon: Monitor },
  { value: "user", labelKey: "user", icon: User },
] as const;

const THEME_OPTIONS = [
  { value: "light", labelKey: "light", icon: Sun },
  { value: "dark", labelKey: "dark", icon: Moon },
] as const;

export function SettingsSection() {
  const t = useTranslations("Settings");
  const { theme, setTheme, resolvedTheme } = useTheme();

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const mode = theme === "system" ? "system" : "user";

  const handleModeChange = (newMode: "system" | "user") => {
    if (newMode === "system") {
      setTheme("system");
    } else {
      setTheme(resolvedTheme || "light");
    }
  };

  const handleThemeChange = (newTheme: "light" | "dark") => {
    if (mode === "system") {
      toast.info(t("themeLocked"));
      return;
    }
    setTheme(newTheme);
  };

  return (
    <div className="space-y-5">
      {/* ---- Mode switcher ---- */}
      <div className="space-y-2">
        <p className="text-[11px] font-medium text-muted-foreground">{t("mode")}</p>
        <div className="relative flex bg-muted/40 p-1 rounded-xl items-center">
          {MODE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = mounted && mode === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleModeChange(opt.value)}
                className={cn(
                  "relative flex-1 flex items-center justify-center gap-1.5 h-8 text-xs font-semibold rounded-lg z-10 transition-colors",
                  active ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {active && (
                  <motion.div
                    layoutId="settings-mode-active"
                    className="absolute inset-0 bg-primary rounded-lg -z-10 shadow-sm"
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                  />
                )}
                <Icon className="size-3.5" />
                <span>{t(opt.labelKey)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ---- Theme switcher ---- */}
      <div className={cn("space-y-2 transition-opacity", mode === "system" && "opacity-50 grayscale pointer-events-none")}>
        <p className="text-[11px] font-medium text-muted-foreground">{t("theme")}</p>
        <div className="relative flex bg-muted/40 p-1 rounded-xl items-center">
          {THEME_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = mounted && resolvedTheme === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleThemeChange(opt.value)}
                className={cn(
                  "relative flex-1 flex items-center justify-center gap-1.5 h-8 text-xs font-semibold rounded-lg z-10 transition-colors",
                  active ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {active && (
                  <motion.div
                    layoutId="settings-theme-active"
                    className="absolute inset-0 bg-primary rounded-lg -z-10 shadow-sm"
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                  />
                )}
                <Icon className="size-3.5" />
                <span>{t(opt.labelKey)}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
