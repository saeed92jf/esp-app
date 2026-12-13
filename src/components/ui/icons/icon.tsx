"use client";

import type { SVGProps } from "react";
import { ICON_REGISTRY, type IconName } from "./icon-registry";
import type { IconWeight } from "./icon-types";

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, "name" | "color"> {
  name: IconName;
  size?: number | string;
  weight?: IconWeight;
  color?: string;
  title?: string;
  decorative?: boolean;
}

/**
 * Resolves the optimal Phosphor icon weight for a given pixel size when no
 * explicit weight is provided:
 * - <= 24px: "bold" for crisp small/medium UI legibility
 * - 25px..40px: "regular" for balanced medium-large surfaces
 * - > 40px: "light" for refined large display/empty-state icons
 */
export function resolveIconWeight(
  size: number | string = 20,
  explicitWeight?: IconWeight
): IconWeight {
  if (explicitWeight) return explicitWeight;
  const numericSize =
    typeof size === "number" ? size : Number.parseFloat(String(size));
  if (!Number.isFinite(numericSize) || numericSize <= 24) return "bold";
  if (numericSize <= 40) return "regular";
  return "light";
}

export function Icon({
  name,
  size = 20,
  weight,
  color = "currentColor",
  className,
  title,
  decorative,
  "aria-label": ariaLabel,
  "aria-hidden": ariaHidden,
  ...rest
}: IconProps) {
  const Component = ICON_REGISTRY[name];
  if (!Component) return null;

  const isDecorative = decorative ?? (!ariaLabel && !title);
  const resolvedWeight = resolveIconWeight(size, weight);

  return (
    <Component
      size={size}
      weight={resolvedWeight}
      color={color}
      className={className}
      aria-label={ariaLabel}
      aria-hidden={ariaHidden ?? (isDecorative ? true : undefined)}
      role={isDecorative ? undefined : "img"}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
    </Component>
  );
}
