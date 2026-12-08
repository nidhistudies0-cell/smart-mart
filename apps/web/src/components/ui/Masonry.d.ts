import type { CSSProperties, FC, MouseEvent, ReactNode } from "react";

export interface MasonryItem {
  id: string | number;
  img: string;
  width?: number;
  height?: number;
  title?: string;
  description?: string;
  alt?: string;
  url?: string;
  span?: number;
}

export interface MasonryProps<T extends MasonryItem = MasonryItem> {
  items?: T[];
  columns?: "auto" | number;
  columnWidth?: number;
  gap?: number;
  radius?: number;
  animateFrom?: "bottom" | "top" | "left" | "right" | "center" | "random" | "none";
  stagger?: number;
  duration?: number;
  bounce?: number;
  blurToFocus?: boolean;
  revealOnScroll?: boolean;
  hoverEffect?: "zoom" | "lift" | "tilt" | "none";
  focusOnHover?: boolean;
  captions?: "hover" | "always" | "none";
  parallax?: number;
  lightbox?: boolean;
  draggable?: boolean;
  onItemClick?: (item: T, index: number, event: MouseEvent) => void;
  onReorder?: (items: T[]) => void;
  /** SmartMart addition: render custom tile content instead of the image card. Index is -1 for a tile animating out. */
  renderTile?: (item: T, index: number) => ReactNode;
  className?: string;
  style?: CSSProperties;
}

declare function Masonry<T extends MasonryItem = MasonryItem>(props: MasonryProps<T>): ReturnType<FC>;
export default Masonry;
