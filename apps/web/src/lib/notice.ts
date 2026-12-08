/**
 * Store notifications ("notices"): the popups that confirm cart and wishlist
 * actions. Raised through `notify` / `showToast` on the cart context and
 * rendered by <NoticeStack />.
 */

export type NoticeTone = "success" | "info" | "warn";

/** a product shown inside a notice (thumbnail, name, quantity, price) */
export interface NoticeProduct {
  id: number;
  name: string;
  imageUrl: string;
  quantity: number;
  price: number;
}

export interface NoticeAction {
  label: string;
  /** navigate here (the notice closes) */
  href?: string;
  /** or run this (the notice closes) */
  onClick?: () => void;
  /** the main action: solid lime instead of an outlined pill */
  primary?: boolean;
}

export interface NoticeInput {
  tone?: NoticeTone;
  title: string;
  message?: string;
  products?: NoticeProduct[];
  /** shown next to several products, e.g. the total of an "add all" */
  total?: number;
  actions?: NoticeAction[];
  /** offer an Undo button that runs this */
  undo?: () => void;
  /** ms before it closes on its own (paused while hovered) */
  duration?: number;
  /** bounce the navbar cart icon when this appears */
  bumpCart?: boolean;
}

export interface Notice extends NoticeInput {
  id: number;
  tone: NoticeTone;
}

/** fired on window when something lands in the cart; the navbar bag bounces */
export const CART_BUMP_EVENT = "smartmart:cart-bump";

/** guess a tone for a plain text message (for the older showToast(msg) calls) */
export function toneForMessage(msg: string): NoticeTone {
  if (/sorry|out of stock|please log in|maximum|failed|error|couldn't|could not/i.test(msg)) return "warn";
  if (/^added|^saved|success/i.test(msg)) return "success";
  return "info";
}
