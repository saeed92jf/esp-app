// components/cards/QuickAccessCard.tsx

"use client";

import { type Icon as LucideIcon } from "@phosphor-icons/react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

interface QuickAccessCardProps {
  href: string;
  icon?: LucideIcon;
  title: string;
  hoverBgClassName?: string;
  iconClassName?: string;
  iconBgClassName?: string;
  cardBgClassName?: string;
  borderClassName?: string;
  className?: string;
}

export function QuickAccessCard({
  href,
  icon: Icon,
  title,
  hoverBgClassName,
  iconClassName,
  iconBgClassName,
  cardBgClassName,
  borderClassName,
  className,
}: QuickAccessCardProps) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex flex-col items-center gap-3.5 rounded-2xl p-4 text-center w-30 h-30",
        "transition-colors duration-300 ease-out",
        cardBgClassName,
        borderClassName,
        hoverBgClassName ?? "hover:bg-muted",
        className,
      )}
    >
      {Icon && (
        <span
          className={cn(
            "flex size-11 items-center justify-center rounded-full",
            "transition-transform duration-300 ease-out motion-reduce:transform-none",
            iconBgClassName ?? "bg-muted",
          )}
        >
          <Icon
            className={cn(
              "size-6",
              iconClassName ?? "text-foreground",
            )}
            strokeWidth={1.8}
            aria-hidden="true"
          />
        </span>
      )}

      <span className="text-sm text-foreground font-normal leading-tight  line-clamp-1">
        {title}
      </span>
    </Link>
  );
}
