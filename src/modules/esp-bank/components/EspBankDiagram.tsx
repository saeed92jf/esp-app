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
  product: { color: "#2563eb", icon: "Cpu" },
  equipment: { color: "#0891b2", icon: "Gauge" },
  warehouse: { color: "#d97706", icon: "Warehouse" },
  customer: { color: "#059669", icon: "Directory" },
  personnel: { color: "#7c3aed", icon: "Users" },
  cooperative: { color: "#e11d48", icon: "Machinery" },
  form: { color: "#0d9488", icon: "Document" },
};

function PopupSubmenuList({
  nodes,
  onNavigate,
}: {
  nodes: EspBankNode[];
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
              className="esp-bank-item-in px-2 pt-1.5 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground select-none"
            >
              {t(child.titleKey)}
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
              className="flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium text-popover-foreground transition-colors duration-150 hover:bg-accent"
            >
              <span>{t(child.titleKey)}</span>
              <Icon name="ChevronRight" size={12} className="text-muted-foreground rtl:rotate-180" />
            </Link>

            {child.children.length > 0 && (
              <ul className="mt-1 ms-3 space-y-0.5 border-s border-dashed border-border ps-2">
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
                        className="flex items-center justify-between rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-popover-foreground"
                      >
                        <span>{t(grandChild.titleKey)}</span>
                        <Icon name="ChevronRight" size={11} className="rtl:rotate-180" />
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
            "h-8 w-8 rounded-lg bg-transparent text-current shadow-none transition-colors hover:bg-black/5 dark:hover:bg-white/10",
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
        className="esp-bank-popover w-72 overflow-hidden rounded-2xl border border-border/70 bg-popover/95 p-0 shadow-xl backdrop-blur-md"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Menu Header */}
        <div className="flex items-center justify-between gap-2.5 border-b border-border/60 bg-muted/40 px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
              style={{ backgroundColor: `${color}1a`, color }}
            >
              <Icon name={icon} size={15} weight="regular" />
            </span>
            <span className="truncate text-xs font-bold text-foreground">
              {t(`nodes.${node.titleKey}`)}
            </span>
          </div>
          <span className="shrink-0 rounded-full bg-background/80 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-muted-foreground ring-1 ring-border/60">
            {itemCount}
          </span>
        </div>

        {/* Scrollable Menu Body (isolated from corner fillets by header & footer) */}
        <div className="max-h-72 overflow-y-auto px-2 py-2">
          <PopupSubmenuList
            nodes={node.children}
            onNavigate={() => onOpenChange(false)}
          />
        </div>

        {/* Menu Footer */}
        <div className="border-t border-border/60 bg-muted/25 px-2.5 py-2">
          {node.route ? (
            <Link
              href={node.route}
              onClick={() => onOpenChange(false)}
              className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-accent"
            >
              <span className="truncate">{t(`nodes.${node.titleKey}`)}</span>
              <Icon name="ArrowRight" size={13} className="shrink-0 text-muted-foreground rtl:rotate-180" />
            </Link>
          ) : (
            <div className="px-2 py-0.5 text-[11px] text-muted-foreground">
              {t("nodes.root")}
            </div>
          )}
        </div>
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

  const inkItems: InkGridItem[] = useMemo(
    () =>
      primaryNodes.map((node, index) => {
        const cfg = PRIMARY_CONFIG[node.id] ?? { color: "#4080e2", icon: "Database" as IconName };
        const hasChildren = node.children.length > 0;
        const isOpen = openMenuIndex === index;
        return {
          title: t(`nodes.${node.titleKey}`),
          description: t(`descriptions.${node.titleKey}`),
          icon: <Icon name={cfg.icon} size={42} weight="duotone" />,
          color: cfg.color,
          seed: index * 1.37 + 0.61,
          action: hasChildren ? (
            <CardMenuPopover
              node={node}
              color={cfg.color}
              icon={cfg.icon}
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
      }),
    [primaryNodes, t, isRtl, openMenuIndex]
  );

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
          iconColor={isDark ? "#94a3b8" : "#64748b"}
          font="inherit"
          className="esp-bank-grid"
          activeIndex={openMenuIndex !== null ? openMenuIndex : hoveredIndex}
          onActiveChange={setHoveredIndex}
          onSelect={(index) => {
            const target = primaryNodes[index];
            if (target?.route) {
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
