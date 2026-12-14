// src/modules/interactions/components/InteractionsShowcase.tsx
"use client";

import * as React from "react";
import { useState } from "react";
import { useLocale } from "next-intl";
import {
  Sparkle,
  CursorClick,
  Magnet,
  Cube,
  Sun,
  FrameCorners,
  Eye,
  List,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Gauge,
} from "@phosphor-icons/react";
import { AppHeader } from "@/components/layout/app-header";
import { Combobox } from "@/components/ui/combobox";
import { Badge } from "@/components/ui/badge";
import {
  HoverCard,
  HoverButton,
  HoverIcon,
  SpotlightCard,
  MagneticElement,
  TiltCard,
  GlareEffect,
  AnimatedBorder,
  HoverReveal,
  InteractiveMenuItem,
} from "@/components/ui/interactions";
import {
  useInteractionCapabilities,
  type HoverIntensity,
} from "@/lib/animations/hover-system";

export function InteractionsShowcase() {
  const locale = useLocale();
  const isFa = locale === "fa";
  const [intensity, setIntensity] = useState<HoverIntensity>("medium");
  const [activeMenuIdx, setActiveMenuIdx] = useState(0);
  const capabilities = useInteractionCapabilities();

  const intensityOptions = [
    { value: "subtle", label: isFa ? "ظریف (Subtle)" : "Subtle" },
    { value: "medium", label: isFa ? "متعادل (Medium)" : "Medium" },
    { value: "strong", label: isFa ? "قوی (Strong)" : "Strong" },
  ];

  const menuSamples = [
    { id: "overview", labelEn: "System Overview", labelFa: "نمای کلی سامانه" },
    { id: "telemetry", labelEn: "Performance Metrics", labelFa: "شاخص‌های عملکرد" },
    { id: "security", labelEn: "Access Governance", labelFa: "مدیریت دسترسی" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <AppHeader tag={isFa ? "تعاملات رابط" : "ESP Interactions"} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 space-y-6 animate-in fade-in duration-150">
        {/* Top Control & Telemetry Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-border/70 bg-card p-5">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
              {isFa ? "سیستم متمرکز هاور و میکروتعاملات" : "Hover & Micro-Interaction System"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {isFa
                ? "مجموعه کامپوننت‌های استاندارد و بهینه مبتنی بر Motion و CSS GPU برای کل سامانه."
                : "Centralized, GPU-composited Motion and CSS interaction primitives for ESP CORE."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-xs">
              <Badge variant="outline" className="gap-1.5 py-1">
                <Gauge className="size-3.5 text-primary" weight="duotone" />
                <span>
                  {capabilities.allowPointerEffects
                    ? isFa
                      ? "اشاره‌گر دقیق فعال"
                      : "Fine Pointer Active"
                    : isFa
                      ? "حالت لمسی / ساده"
                      : "Touch / Simplified"}
                </span>
              </Badge>
              <Badge variant="outline" className="gap-1.5 py-1">
                <ShieldCheck className="size-3.5 text-primary" weight="duotone" />
                <span>
                  {capabilities.prefersReducedMotion
                    ? "Reduced Motion"
                    : isFa
                      ? "انیمیشن کامل"
                      : "Full Motion"}
                </span>
              </Badge>
            </div>

            <div className="w-44">
              <Combobox
                value={intensity}
                onChange={(val: string) => setIntensity((val as HoverIntensity) || "medium")}
                options={intensityOptions}
                placeholder={isFa ? "شدت افکت" : "Intensity"}
              />
            </div>
          </div>
        </div>

        {/* Showcase Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* 1. HoverCard */}
          <HoverCard intensity={intensity} className="rounded-2xl border border-border/70 bg-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-primary">01 · HoverCard</span>
              <Sparkle className="size-5 text-primary" weight="duotone" />
            </div>
            <h2 className="text-base font-semibold text-foreground">
              {isFa ? "کارت تعاملی استاندارد" : "Enterprise Surface Lift"}
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {isFa
                ? "حرکت عمودی ظریف و سایه کنترل‌شده با پشتیبانی کامل از فوکوس کیبورد."
                : "Subtle GPU lift and crisp border accent with full keyboard focus support."}
            </p>
          </HoverCard>

          {/* 2. HoverButton & MagneticElement */}
          <div className="rounded-2xl border border-border/70 bg-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-primary">02 · HoverButton & Magnet</span>
              <Magnet className="size-5 text-primary" weight="duotone" />
            </div>
            <h2 className="text-base font-semibold text-foreground">
              {isFa ? "دکمه لمسی و جاذبه اشاره‌گر" : "Tactile Button & Magnetic Pull"}
            </h2>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <HoverButton intensity={intensity} variant="default">
                <span>{isFa ? "دکمه اصلی" : "Primary Action"}</span>
              </HoverButton>
              <MagneticElement intensity={intensity}>
                <HoverButton intensity={intensity} variant="outline">
                  <CursorClick className="size-4" weight="duotone" />
                  <span>{isFa ? "دکمه مغناطیسی" : "Magnetic"}</span>
                </HoverButton>
              </MagneticElement>
            </div>
          </div>

          {/* 3. HoverIcon */}
          <div className="rounded-2xl border border-border/70 bg-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-primary">03 · HoverIcon</span>
              <HoverIcon intensity={intensity} variant="tilt" rtl={isFa}>
                <Sparkle className="size-5 text-primary" weight="fill" />
              </HoverIcon>
            </div>
            <h2 className="text-base font-semibold text-foreground">
              {isFa ? "میکروتعامل آیکون‌های فسفر" : "Phosphor Icon Micro-Motion"}
            </h2>
            <div className="flex items-center gap-4 pt-1">
              <HoverIcon intensity={intensity} variant="scale" tabIndex={0} className="p-2.5 rounded-xl bg-muted/60 cursor-pointer">
                <Sparkle className="size-5 text-primary" weight="duotone" />
              </HoverIcon>
              <HoverIcon intensity={intensity} variant="nudge-end" rtl={isFa} tabIndex={0} className="p-2.5 rounded-xl bg-muted/60 cursor-pointer">
                {isFa ? <ArrowLeft className="size-5 text-primary" /> : <ArrowRight className="size-5 text-primary" />}
              </HoverIcon>
              <HoverIcon intensity={intensity} variant="nudge-up" tabIndex={0} className="p-2.5 rounded-xl bg-muted/60 cursor-pointer">
                <Sun className="size-5 text-primary" weight="duotone" />
              </HoverIcon>
            </div>
          </div>

          {/* 4. SpotlightCard */}
          <SpotlightCard intensity={intensity} className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-primary">04 · SpotlightCard</span>
              <Sun className="size-5 text-primary" weight="duotone" />
            </div>
            <h2 className="text-base font-semibold text-foreground">
              {isFa ? "نورپردازی ردیابی اشاره‌گر" : "Pointer Radial Spotlight"}
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {isFa
                ? "بدون هیچ ریرندر React هنگام حرکت ماوس، با طیف آبی برند ESP."
                : "Zero-re-render MotionValue radial spotlight aligned with ESP blue."}
            </p>
          </SpotlightCard>

          {/* 5. TiltCard + GlareEffect */}
          <TiltCard intensity={intensity}>
            <GlareEffect
              intensity={intensity}
              className="h-full rounded-2xl border border-border/70 bg-card p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-primary">05 · TiltCard & GlareEffect</span>
                <Cube className="size-5 text-primary" weight="duotone" />
              </div>
              <h2 className="text-base font-semibold text-foreground">
                {isFa ? "زاویه سه‌بعدی و بازتاب نور" : "Controlled 3D Tilt & Glare"}
              </h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {isFa
                  ? "چرخش سه‌بعدی محدود و حرفه‌ای با درخشش سطحی؛ غیرفعال خودکار در موبایل."
                  : "Clamped perspective tilt with specular sheen; auto-disabled on touch."}
              </p>
            </GlareEffect>
          </TiltCard>

          {/* 6. AnimatedBorder */}
          <AnimatedBorder intensity={intensity}>
            <div className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-primary">06 · AnimatedBorder</span>
                <FrameCorners className="size-5 text-primary" weight="duotone" />
              </div>
              <h2 className="text-base font-semibold text-foreground">
                {isFa ? "درخشش حاشیه پیرامونی" : "Perimeter Border Glow"}
              </h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {isFa
                  ? "برجسته‌سازی حاشیه کارت همگام با موقعیت ماوس بدون حلقه انیمیشن دائمی."
                  : "Pointer-tracked border accent without continuous background loops."}
              </p>
            </div>
          </AnimatedBorder>

          {/* 7. HoverReveal */}
          <div className="group relative rounded-2xl border border-border/70 bg-card p-5 space-y-3" tabIndex={0}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-primary">07 · HoverReveal</span>
              <Eye className="size-5 text-primary" weight="duotone" />
            </div>
            <h2 className="text-base font-semibold text-foreground">
              {isFa ? "نمایش تدریجی ابزارک‌ها" : "Progressive Action Reveal"}
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {isFa
                ? "نمایش کنترل‌های ثانویه هنگام هاور یا فوکوس کیبورد بدون جابه‌جایی چیدمان."
                : "Reveals secondary actions on hover or keyboard focus with zero layout shift."}
            </p>
            <HoverReveal intensity={intensity} className="pt-1 flex items-center gap-2">
              <Badge variant="secondary">{isFa ? "مشاهده جزئیات" : "Inspect"}</Badge>
              <Badge variant="outline">{isFa ? "کپی لینک" : "Copy Link"}</Badge>
            </HoverReveal>
          </div>

          {/* 8. InteractiveMenuItem */}
          <div className="rounded-2xl border border-border/70 bg-card p-5 space-y-3 md:col-span-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-primary">08 · InteractiveMenuItem</span>
              <List className="size-5 text-primary" weight="duotone" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {menuSamples.map((item, idx) => (
                <InteractiveMenuItem
                  key={item.id}
                  active={activeMenuIdx === idx}
                  nudge
                  rtl={isFa}
                  tabIndex={0}
                  role="button"
                  onClick={() => setActiveMenuIdx(idx)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setActiveMenuIdx(idx);
                    }
                  }}
                  className="px-3.5 py-2.5 cursor-pointer justify-between border border-border/50"
                >
                  <span className="text-sm">{isFa ? item.labelFa : item.labelEn}</span>
                  <HoverIcon variant="nudge-end" rtl={isFa}>
                    {isFa ? <ArrowLeft className="size-4" /> : <ArrowRight className="size-4" />}
                  </HoverIcon>
                </InteractiveMenuItem>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
