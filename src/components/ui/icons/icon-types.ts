import type { SVGProps } from "react";

export type IconWeight =
  | "thin"
  | "light"
  | "regular"
  | "bold"
  | "fill"
  | "duotone";

export interface CustomIconProps extends SVGProps<SVGSVGElement> {
  size?: number | string;
  weight?: IconWeight;
  color?: string;
}

export type IconComponent = React.ComponentType<CustomIconProps>;
