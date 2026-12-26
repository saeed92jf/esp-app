"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { Link, useRouter } from "@/i18n/navigation";
import {
  ESP_BANK_TREE,
  type EspBankNode,
} from "@/config/esp-bank-navigation";
import { InkGrid, type InkGridItem } from "@/components/ui/ink-grid";
import { Icon, type IconName } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const PRIMARY_CONFIG: Record<
  string,
  { color: string; icon: IconName }
> = {
  product: { color: "#2563eb", icon: "Inventory" },
  equipment: { color: "#0891b2", icon: "Engineering" },
  warehouse: { color: "#d97706", icon: "Warehouse" },
  customer: { color: "#059669", icon: "Directory" },
  cooperative: { color: "#e11d48", icon: "Machinery" },
  form: { color: "#0d9488", icon: "Documents" },
  asset: { color: "#ea580c", icon: "Gauge" },
  phonebook: { color: "#4f46e5", icon: "Directory" },
  personnel: { color: "#7c3aed", icon: "Users" },
};

const EXTRA_DISTINCT_COLORS = [
  "#c026d3",
  "#16a34a",
  "#db2777",
  "#0284c7",
  "#ca8a04",
  "#9333ea",
  "#dc2626",
  "#0f766e",
];

function resolveUniqueCardColor(
  nodeId: string,
  index: number,
  usedColors: Set<string>
): string {
  const configured = PRIMARY_CONFIG[nodeId]?.color;
  if (configured && !usedColors.has(configured.toLowerCase())) {
    usedColors.add(configured.toLowerCase());
    return configured;
  }

  for (const candidate of EXTRA_DISTINCT_COLORS) {
    if (!usedColors.has(candidate.toLowerCase())) {
      usedColors.add(candidate.toLowerCase());
      return candidate;
    }
  }

  let hash = 0;
  for (let i = 0; i < nodeId.length; i++) {
    hash = (hash * 31 + nodeId.charCodeAt(i)) | 0;
  }
  const hue = Math.abs(Math.round((Math.abs(hash) + index * 137.508) % 360));
  const generated = `hsl(${hue}, 72%, 44%)`;
  usedColors.add(generated);
  return generated;
}

function PopupSubmenuList({
  nodes,
  accentColor,
  onNavigate,
}: {
  nodes: EspBankNode[];
  accentColor: string;
  onNavigate: () => void;
}) {
  const t = useTranslations("EspBank.nodes");

  return (
    <ul className="space-y-1">
      {nodes.map((child, idx) => {
        const delayMs = Math.min(idx, 12) * 32;

        if (child.type === "group_heading") {
          return (
            <li
              key={child.id}
              style={{ animationDelay: `${delayMs}ms` }}
              className="esp-bank-item-in flex items-center gap-2 px-2.5 pt-2.5 pb-1 text-[10px] font-bold tracking-wider text-muted-foreground/80 select-none"
            >
              <span>{t(child.titleKey)}</span>
              <span className="h-px flex-1 bg-border/60" />
            </li>
          );
        }

        if (!child.route) return null;

        return (
          <li
            key={child.id}
            style={{ animationDelay: `${delayMs}ms` }}
            className="esp-bank-item-in"
          >
            <Link
              href={child.route}
              onClick={onNavigate}
              className="group/item flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-popover-foreground transition-all duration-150 hover:bg-accent/80"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span
                  className="size-1.5 shrink-0 rounded-full opacity-55 transition-all duration-150 group-hover/item:scale-125 group-hover/item:opacity-100"
                  style={{ backgroundColor: accentColor }}
                />
                <span className="truncate">{t(child.titleKey)}</span>
              </span>
              <Icon
                name="ChevronRight"
                size={12}
                className="shrink-0 text-muted-foreground/70 transition-transform duration-150 group-hover/item:translate-x-0.5 group-hover/item:text-foreground rtl:rotate-180 rtl:group-hover/item:-translate-x-0.5"
              />
            </Link>

            {child.children.length > 0 && (
              <ul className="mt-1 ms-3.5 space-y-0.5 border-s border-border/70 ps-2.5">
                {child.children.map((grandChild, gIdx) =>
                  grandChild.route ? (
                    <li
                      key={grandChild.id}
                      style={{ animationDelay: `${Math.min(idx + gIdx + 1, 14) * 32}ms` }}
                      className="esp-bank-item-in"
                    >
                      <Link
                        href={grandChild.route}
                        onClick={onNavigate}
                        className="group/sub flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors duration-150 hover:bg-accent/70 hover:text-popover-foreground"
                      >
                        <span className="truncate">{t(grandChild.titleKey)}</span>
                        <Icon
                          name="ChevronRight"
                          size={11}
                          className="shrink-0 opacity-60 transition-transform duration-150 group-hover/sub:translate-x-0.5 group-hover/sub:opacity-100 rtl:rotate-180 rtl:group-hover/sub:-translate-x-0.5"
                        />
                      </Link>
                    </li>
                  ) : null
                )}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function countRouteNodes(nodes: EspBankNode[]): number {
  let count = 0;
  for (const node of nodes) {
    if (node.route) count += 1;
    if (node.children.length > 0) count += countRouteNodes(node.children);
  }
  return count;
}

function CardMenuPopover({
  node,
  color,
  icon,
  isRtl,
  isOpen,
  onOpenChange,
}: {
  node: EspBankNode;
  color: string;
  icon: IconName;
  isRtl: boolean;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("EspBank");
  const itemCount = useMemo(() => countRouteNodes(node.children), [node.children]);

  return (
    <Popover open={isOpen} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn(
            "h-8 w-8 rounded-lg bg-transparent text-current shadow-none transition-colors hover:bg-black/10 hover:text-current focus-visible:text-current dark:hover:bg-white/15",
            isOpen && "bg-white/15 hover:bg-white/20 dark:hover:bg-white/20"
          )}
          aria-label={`${t(`nodes.${node.titleKey}`)} menu`}
          onClick={(e) => e.stopPropagation()}
        >
          <Icon name="Menu" size={22} weight="bold" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        alignOffset={-21}
        side={isRtl ? "left" : "right"}
        sideOffset={isRtl ? 27 : 24}
        collisionPadding={16}
        className="esp-bank-popover w-[300px] overflow-hidden rounded-2xl border border-border/70 bg-popover/95 p-0 shadow-2xl backdrop-blur-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Menu Header */}
        <div
          className="flex items-center justify-between gap-3 border-b border-border/60 px-3.5 py-3"
          style={{ background: `linear-gradient(135deg, ${color}14 0%, transparent 75%)` }}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: `${color}18`,
                borderColor: `${color}30`,
                color,
              }}
            >
              <Icon name={icon} size={17} weight="duotone" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-foreground">
                {t(`nodes.${node.titleKey}`)}
              </div>
              <div className="truncate text-[10px] text-muted-foreground">
                {t(`descriptions.${node.titleKey}`)}
              </div>
            </div>
          </div>
          <span
            className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ring-1"
            style={{
              backgroundColor: `${color}12`,
              color,
              borderColor: `${color}30`,
            }}
          >
            {itemCount}
          </span>
        </div>

        {/* Scrollable Menu Body (isolated from corner fillets by header & footer) */}
        <div className="max-h-72 overflow-y-auto px-2 py-2">
          <PopupSubmenuList
            nodes={node.children}
            accentColor={color}
            onNavigate={() => onOpenChange(false)}
          />
        </div>

        {/* Menu Footer */}
        {node.route && node.id !== "equipment" ? (
          <div className="border-t border-border/60 bg-muted/25 px-2.5 py-2">
            <Link
              href={node.route}
              onClick={() => onOpenChange(false)}
              className="group/footer flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-accent/80"
            >
              <span className="truncate">{t(`nodes.${node.titleKey}`)}</span>
              <Icon
                name="ArrowRight"
                size={14}
                className="shrink-0 transition-transform duration-150 group-hover/footer:translate-x-0.5 rtl:rotate-180 rtl:group-hover/footer:-translate-x-0.5"
                style={{ color }}
              />
            </Link>
          </div>
        ) : !node.route && node.id !== "equipment" ? (
          <div className="border-t border-border/60 bg-muted/25 px-2.5 py-2">
            <div className="px-2 py-0.5 text-[11px] text-muted-foreground">
              {t("nodes.root")}
            </div>
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

export function EspBankDiagram() {
  const t = useTranslations("EspBank");
  const locale = useLocale();
  const isRtl = locale === "fa";
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [openMenuIndex, setOpenMenuIndex] = useState<number | null>(null);

  const primaryNodes = ESP_BANK_TREE.children.filter((n) => n.visible);

  const inkItems: InkGridItem[] = useMemo(() => {
    const usedColors = new Set<string>();
    return primaryNodes.map((node, index) => {
      const icon = PRIMARY_CONFIG[node.id]?.icon ?? ("Database" as IconName);
      const color = resolveUniqueCardColor(node.id, index, usedColors);
      const hasChildren = node.children.length > 0;
      const isOpen = openMenuIndex === index;
      return {
        title: t(`nodes.${node.titleKey}`),
        description: t(`descriptions.${node.titleKey}`),
        icon: <Icon name={icon} size={34} weight="duotone" />,
        color,
        seed: index * 1.37 + 0.61,
        action: hasChildren ? (
          <CardMenuPopover
            node={node}
            color={color}
            icon={icon}
            isRtl={isRtl}
            isOpen={isOpen}
            onOpenChange={(open) => {
              if (open) {
                setOpenMenuIndex(index);
              } else {
                setOpenMenuIndex((prev) => (prev === index ? null : prev));
              }
            }}
          />
        ) : undefined,
      };
    });
  }, [primaryNodes, t, isRtl, openMenuIndex]);

  return (
    <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6 lg:px-8 animate-in fade-in duration-150">
      {/* Root Heading */}
      <div className="mb-6 flex flex-col items-center text-center">
        <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">
          {t(`nodes.${ESP_BANK_TREE.titleKey}`)}
        </h1>
        <div className="mt-2 h-0.5 w-10 rounded-full bg-primary/70" />
        <p className="mt-2 text-xs text-muted-foreground sm:text-sm">
          {t("subtitle")}
        </p>
      </div>

      {/* First-Level Primary Cards (InkGrid) */}
      <div className="mx-auto w-full max-w-[1100px]">
        <InkGrid
          items={inkItems}
          columns={4}
          cardWidth={248}
          cardHeight={184}
          gap={12}
          background="transparent"
          surface={isDark ? "#111114" : "#fafafa"}
          border={isDark ? "#27272a" : "#ececee"}
          titleColor={isDark ? "#fafafa" : "#0a0a0a"}
          textColor={isDark ? "#a1a1aa" : "#4b4b51"}
          inkTextColor="#ffffff"
          chipColor="transparent"
          font="inherit"
          className="esp-bank-grid"
          activeIndex={openMenuIndex !== null ? openMenuIndex : hoveredIndex}
          onActiveChange={setHoveredIndex}
          onSelect={(index) => {
            const target = primaryNodes[index];
            if (!target || target.id === "equipment") return;
            if (target.route) {
              router.push(target.id === "form" ? "/forms" : target.route);
            }
          }}
        />
      </div>
      <style>{`
        @keyframes espBankPopoverIn {
          from {
            opacity: 0;
            transform: scale(0.94) translateY(-4px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
        @keyframes espBankItemFadeUp {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes espBankCardIn {
          from {
            opacity: 0;
            transform: translateY(14px) scale(0.97);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        .esp-bank-grid .lsink-card {
          animation: espBankCardIn 380ms cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .esp-bank-grid .lsink-card:nth-child(1) { animation-delay: 20ms; }
        .esp-bank-grid .lsink-card:nth-child(2) { animation-delay: 65ms; }
        .esp-bank-grid .lsink-card:nth-child(3) { animation-delay: 110ms; }
        .esp-bank-grid .lsink-card:nth-child(4) { animation-delay: 155ms; }
        .esp-bank-grid .lsink-card:nth-child(5) { animation-delay: 200ms; }
        .esp-bank-grid .lsink-card:nth-child(6) { animation-delay: 245ms; }
        .esp-bank-grid .lsink-card:nth-child(7) { animation-delay: 290ms; }
        .esp-bank-grid .lsink-card:nth-child(8) { animation-delay: 335ms; }
        .esp-bank-grid .lsink-card:nth-child(9) { animation-delay: 380ms; }
        .esp-bank-grid .lsink-card:nth-child(10) { animation-delay: 425ms; }
        .esp-bank-popover[data-state="open"] {
          animation: espBankPopoverIn 220ms cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .esp-bank-item-in {
          animation: espBankItemFadeUp 280ms cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        @media (prefers-reduced-motion: reduce) {
          .esp-bank-grid .lsink-card,
          .esp-bank-popover[data-state="open"],
          .esp-bank-item-in {
            animation: none !important;
          }
        }
      `}</style>
    </main>
  );
}
