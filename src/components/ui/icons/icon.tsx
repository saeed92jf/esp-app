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

export function Icon({
  name,
  size = 20,
  weight = "regular",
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

  return (
    <Component
      size={size}
      weight={weight}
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
