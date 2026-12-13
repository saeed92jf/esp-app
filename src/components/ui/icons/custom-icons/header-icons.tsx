import * as React from "react";
import type { CustomIconProps } from "../icon-types";

const BASE_STROKE_PROPS = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.9,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

/** Pixel-sharp 24x24 Sun icon for the global header. */
export function HeaderSunIcon({
  size = 20,
  color = "currentColor",
  weight: _weight,
  ...props
}: CustomIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      color={color}
      aria-hidden="true"
      {...BASE_STROKE_PROPS}
      {...props}
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
    </svg>
  );
}

/** Pixel-sharp 24x24 Moon icon for the global header. */
export function HeaderMoonIcon({
  size = 20,
  color = "currentColor",
  weight: _weight,
  ...props
}: CustomIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      color={color}
      aria-hidden="true"
      {...BASE_STROKE_PROPS}
      {...props}
    >
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  );
}

/** Pixel-sharp 24x24 Help/Question icon for the global header. */
export function HeaderHelpIcon({
  size = 20,
  color = "currentColor",
  weight: _weight,
  ...props
}: CustomIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      color={color}
      aria-hidden="true"
      {...BASE_STROKE_PROPS}
      {...props}
    >
      <circle cx="12" cy="12" r="9.5" />
      <path d="M9.5 9.25a2.6 2.6 0 0 1 5 .85c0 1.7-2.5 2.4-2.5 2.4" />
      <path d="M12 16.75h.01" />
    </svg>
  );
}

/** Pixel-sharp 24x24 Bell icon for the global header (supports `weight="fill"` when open). */
export function HeaderBellIcon({
  size = 20,
  color = "currentColor",
  weight,
  ...props
}: CustomIconProps) {
  const isFilled = weight === "fill";
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      color={color}
      aria-hidden="true"
      {...BASE_STROKE_PROPS}
      {...props}
    >
      <path
        d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"
        fill={isFilled ? "currentColor" : "none"}
      />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  );
}

/** Pixel-sharp 24x24 3x3 Apps grid icon for the global header. */
export function HeaderAppsIcon({
  size = 20,
  color = "currentColor",
  weight: _weight,
  ...props
}: CustomIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      color={color}
      fill="currentColor"
      aria-hidden="true"
      {...props}
    >
      <circle cx="5.5" cy="5.5" r="1.45" />
      <circle cx="12" cy="5.5" r="1.45" />
      <circle cx="18.5" cy="5.5" r="1.45" />
      <circle cx="5.5" cy="12" r="1.45" />
      <circle cx="12" cy="12" r="1.45" />
      <circle cx="18.5" cy="12" r="1.45" />
      <circle cx="5.5" cy="18.5" r="1.45" />
      <circle cx="12" cy="18.5" r="1.45" />
      <circle cx="18.5" cy="18.5" r="1.45" />
    </svg>
  );
}

/** Pixel-sharp 24x24 ChevronRight icon for the global header breadcrumb. */
export function HeaderChevronRightIcon({
  size = 16,
  color = "currentColor",
  weight: _weight,
  ...props
}: CustomIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      color={color}
      aria-hidden="true"
      {...BASE_STROKE_PROPS}
      strokeWidth={2}
      {...props}
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}
