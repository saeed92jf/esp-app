import type { IconComponent } from "../icon-types";

/**
 * Controlled custom SVG icon registry for specialized industrial/engineering
 * symbols that have no direct Phosphor equivalent.
 * All custom icons must use `currentColor`, consistent stroke width, and `viewBox="0 0 256 256"`.
 */
export const CUSTOM_ICON_REGISTRY: Record<string, IconComponent> = {};

export {
  HeaderSunIcon,
  HeaderMoonIcon,
  HeaderHelpIcon,
  HeaderBellIcon,
  HeaderAppsIcon,
  HeaderChevronRightIcon,
} from "./header-icons";
