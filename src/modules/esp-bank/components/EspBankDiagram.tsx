"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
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
      {nodes.map((child) => {
        if (child.type === "group_heading") {
          return (
            <li
              key={child.id}
              className="px-2 pt-1.5 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground select-none"
            >
              {t(child.titleKey)}
            </li>
          );
        }

        if (!child.route) return null;

        return (
          <li key={child.id}>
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
                {child.children.map((grandChild) =>
                  grandChild.route ? (
                    <li key={grandChild.id}>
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

function CardMenuPopover({ node }: { node: EspBankNode }) {
  const t = useTranslations("EspBank");
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="secondary"
          size="icon"
          className="h-7 w-7 rounded-lg bg-white/90 text-foreground shadow-xs hover:bg-white dark:bg-zinc-900/90 dark:hover:bg-zinc-900"
          aria-label={`${t(`nodes.${node.titleKey}`)} menu`}
          onClick={(e) => e.stopPropagation()}
        >
          <Icon name="Menu" size={14} />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        side="bottom"
        sideOffset={6}
        className="w-64 max-h-80 overflow-y-auto p-2"
        onClick={(e) => e.stopPropagation()}
      >
        {node.route && (
          <Link
            href={node.route}
            onClick={() => setOpen(false)}
            className="mb-1.5 flex items-center justify-between rounded-md bg-primary/10 px-2.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/15"
          >
            <span>{t(`nodes.${node.titleKey}`)}</span>
            <Icon name="ArrowRight" size={13} className="rtl:rotate-180" />
          </Link>
        )}
        <PopupSubmenuList
          nodes={node.children}
          onNavigate={() => setOpen(false)}
        />
      </PopoverContent>
    </Popover>
  );
}

export function EspBankDiagram() {
  const t = useTranslations("EspBank");
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const primaryNodes = ESP_BANK_TREE.children.filter((n) => n.visible);

  const inkItems: InkGridItem[] = useMemo(
    () =>
      primaryNodes.map((node, index) => {
        const cfg = PRIMARY_CONFIG[node.id] ?? { color: "#4080e2", icon: "Database" as IconName };
        const hasChildren = node.children.length > 0;
        return {
          title: t(`nodes.${node.titleKey}`),
          description: t(`descriptions.${node.titleKey}`),
          icon: <Icon name={cfg.icon} size={18} weight="regular" />,
          color: cfg.color,
          seed: index * 1.37 + 0.61,
          action: hasChildren ? <CardMenuPopover node={node} /> : undefined,
        };
      }),
    [primaryNodes, t]
  );

  return (
    <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6 lg:px-8 animate-in fade-in duration-150">
      {/* Root Heading */}
      <div className="mb-4 text-center">
        <h1 className="text-xl font-bold tracking-wide text-foreground">
          {t(`nodes.${ESP_BANK_TREE.titleKey}`)}
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">{t("subtitle")}</p>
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
          chipColor={isDark ? "#18181b" : "#ffffff"}
          font="inherit"
          onSelect={(index) => {
            const target = primaryNodes[index];
            if (target?.route) {
              router.push(target.id === "form" ? "/forms" : target.route);
            }
          }}
        />
      </div>
    </main>
  );
}
