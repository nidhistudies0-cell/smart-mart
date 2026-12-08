import type { CSSProperties, FC, HTMLAttributes, ReactNode } from "react";

export interface SpotlightCardProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
  spotlightColor?: string;
  intensity?: number;
  spotlightSize?: number;
  softness?: number;
  shape?: "circle" | "beam";
  borderGlow?: number;
  proximity?: number;
  smoothing?: number;
  ambient?: boolean;
  flare?: boolean;
  grain?: number;
  theme?: "dark" | "light";
  className?: string;
  style?: CSSProperties;
}

declare const SpotlightCard: FC<SpotlightCardProps>;
export default SpotlightCard;
