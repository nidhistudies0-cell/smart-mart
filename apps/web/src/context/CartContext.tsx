"use client";

import React, { createContext, useCallback, useContext, useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Product } from "@/types/store";
import { NoticeStack } from "@/components/store/Toast";
import { CART_BUMP_EVENT, toneForMessage, type Notice, type NoticeInput, type NoticeProduct } from "@/lib/notice";
import { fetchApi } from "@/lib/api";
import { authClient } from "@/lib/auth-client";

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface ShippingAddress {
  fullName: string;
  phoneNumber: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
  addressType?: "hostel" | "home" | "work" | "other";
}

interface AddToCartResult {
  success: boolean;
  message: string;
  /** what was added (for building a combined notice) */
  added?: NoticeProduct;
}

interface AddToCartOptions {
  /** don't raise a notice (the caller shows its own) */
  silent?: boolean;
}

/** most popups on screen at once; older ones make way */
const MAX_NOTICES = 3;

const toNoticeProduct = (product: Product, quantity: number): NoticeProduct => ({
  id: product.productId,
  name: product.productName,
  imageUrl: product.imageUrl,
  quantity,
  price: product.price,
});

interface CartContextType {
  items: CartItem[];
  addToCart: (product: Product, quantity?: number, options?: AddToCartOptions) => AddToCartResult;
  /** add several products (1 each) with one combined notice */
  addManyToCart: (products: Product[]) => { added: number; skipped: number };
  removeFromCart: (productId: number) => void;
  removeSelectedItems: (productIds: number[]) => void;
  updateQuantity: (productId: number, quantity: number) => void;
  clearCart: () => void;
  totalCount: number;
  lineItemCount: number;
  subtotal: number;
  deliveryFee: number;
  finalTotal: number;
  createOrder: (
    shippingAddress: ShippingAddress,
    paymentMethod: "upi" | "card" | "netbanking" | "cod"
  ) => Promise<{ orderId: number }>;
  isLoaded: boolean;
  /** raise a rich popup (products, actions, undo) */
  notify: (notice: NoticeInput) => void;
  /** raise a plain text popup; its tone is guessed from the wording */
  showToast: (msg: string) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

// Must match DELIVERY_FEE / FREE_DELIVERY_THRESHOLD in apps/api checkout.routes.ts
const DELIVERY_FEE = 40;
export const FREE_DELIVERY_THRESHOLD = 1000;

export function CartProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [notices, setNotices] = useState<Notice[]>([]);
  const noticeId = useRef(0);
  // the cart as of the latest change, so several adds in one go (Add All)
  // each see the ones before them, and results are known right away
  const itemsRef = useRef<CartItem[]>([]);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);
  const commitItems = (next: CartItem[]) => {
    itemsRef.current = next;
    setItems(next);
  };
  const { data: session, isPending: sessionLoading } = authClient.useSession();

  // Handle session changes and load cart
  useEffect(() => {
    let active = true;

    async function loadCart() {
      // Do nothing while the Better-Auth session is still initializing
      if (sessionLoading) {
        return;
      }

      // Logged out: no cart (authentication required)
      if (!session?.user) {
        if (active) {
          setItems([]);
          setIsLoaded(true);
        }
        return;
      }

      // Logged in: the cart lives in the database
      try {
        const res = await fetchApi<{ items: { cartId: number; quantity: number; product: Product }[] }>("/api/cart");
        if (active) {
          setItems(res.items.map((it) => ({ product: it.product, quantity: it.quantity })));
        }
      } catch (err) {
        console.error("[CartContext] Failed to load cart:", err);
        if (active) setItems([]);
      } finally {
        if (active) setIsLoaded(true);
      }
    }

    loadCart();

    return () => {
      active = false;
    };
  }, [session?.user?.id, sessionLoading]);

  const dismissNotice = useCallback((id: number) => {
    setNotices((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const notify = (input: NoticeInput) => {
    const notice: Notice = { ...input, id: ++noticeId.current, tone: input.tone ?? "info" };
    setNotices((prev) => [...prev, notice].slice(-MAX_NOTICES));
    if (input.bumpCart && typeof window !== "undefined") {
      window.dispatchEvent(new Event(CART_BUMP_EVENT));
    }
  };

  const showToast = (msg: string) => {
    notify({ tone: toneForMessage(msg), title: msg });
  };

  const cartActions = [{ label: "View cart", href: "/cart" }];

  const addToCart = (product: Product, quantityToAdd = 1, options: AddToCartOptions = {}): AddToCartResult => {
    const say = (input: NoticeInput) => {
      if (!options.silent) notify(input);
    };

    if (!session?.user) {
      const message = "Please log in to add items to your cart";
      say({ tone: "warn", title: message });
      router.push("/login");
      return { success: false, message };
    }

    const stock = product.currentStock ?? 0;
    if (stock <= 0) {
      const message = `Sorry, "${product.productName}" is currently out of stock.`;
      say({ tone: "warn", title: "Out of stock", message: `${product.productName} is sold out right now.` });
      return { success: false, message };
    }

    // Work the result out now (not inside a state updater, which React may
    // run later), so the popup always knows what happened.
    const qty = Math.max(1, quantityToAdd);
    const prevItems = itemsRef.current;
    const existingIndex = prevItems.findIndex((item) => item.product.productId === product.productId);

    if (existingIndex > -1) {
      const currentQty = prevItems[existingIndex].quantity;
      if (currentQty >= stock) {
        const message = `Maximum available stock (${stock}) of "${product.productName}" is already in your cart.`;
        say({
          tone: "warn",
          title: "That's all we have",
          message: `All ${stock} of ${product.productName} are already in your cart.`,
          actions: [{ label: "View cart", href: "/cart" }],
        });
        return { success: false, message };
      }
      const newQty = Math.min(currentQty + qty, stock);
      const updated = [...prevItems];
      updated[existingIndex] = { ...updated[existingIndex], quantity: newQty };
      commitItems(updated);
      const added = toNoticeProduct(product, newQty - currentQty);
      say({
        tone: "success",
        title: `Added ${newQty - currentQty} more to your cart`,
        message: `${newQty} in your cart now`,
        products: [added],
        actions: cartActions,
        bumpCart: true,
      });
      syncAdd(product.productId, qty);
      return { success: true, message: `Added ${qty} more of "${product.productName}" to your cart!`, added };
    }

    const initialQty = Math.min(qty, stock);
    commitItems([...prevItems, { product, quantity: initialQty }]);
    const added = toNoticeProduct(product, initialQty);
    say({ tone: "success", title: "Added to your cart", products: [added], actions: cartActions, bumpCart: true });
    syncAdd(product.productId, qty);
    return { success: true, message: `Added "${product.productName}" (${initialQty}) to your cart!`, added };
  };

  const syncAdd = (productId: number, quantity: number) => {
    if (!session?.user) return;
    fetchApi("/api/cart", {
      method: "POST",
      body: JSON.stringify({ productId, quantity }),
    }).catch(() => null);
  };

  const addManyToCart = (products: Product[]) => {
    if (!session?.user) {
      notify({ tone: "warn", title: "Please log in to add items to your cart" });
      router.push("/login");
      return { added: 0, skipped: products.length };
    }
    const added: NoticeProduct[] = [];
    let skipped = 0;
    for (const product of products) {
      const res = addToCart(product, 1, { silent: true });
      if (res.success && res.added) added.push(res.added);
      else skipped++;
    }
    if (added.length === 0) {
      notify({
        tone: "warn",
        title: "Nothing was added",
        message: "These items are out of stock or already maxed out in your cart.",
      });
    } else {
      const count = added.reduce((n, p) => n + p.quantity, 0);
      notify({
        tone: "success",
        title: `${count} item${count === 1 ? "" : "s"} added to your cart`,
        message: skipped ? `${skipped} skipped (out of stock or already maxed out)` : undefined,
        products: added,
        total: added.reduce((sum, p) => sum + p.price * p.quantity, 0),
        actions: cartActions,
        bumpCart: true,
        duration: 6000,
      });
    }
    return { added: added.length, skipped };
  };

  const removeFromCart = (productId: number) => {
    const target = itemsRef.current.find((i) => i.product.productId === productId);
    commitItems(itemsRef.current.filter((i) => i.product.productId !== productId));
    if (target) {
      notify({
        tone: "info",
        title: "Removed from your cart",
        products: [toNoticeProduct(target.product, target.quantity)],
        undo: () => addToCart(target.product, target.quantity, { silent: true }),
      });
    }

    if (session?.user) {
      fetchApi(`/api/cart/${productId}`, {
        method: "DELETE",
      }).catch(() => null);
    }
  };

  const removeSelectedItems = (productIds: number[]) => {
    if (productIds.length === 0) return;
    commitItems(itemsRef.current.filter((i) => !productIds.includes(i.product.productId)));
    showToast(`Removed ${productIds.length} item(s) from your cart`);

    if (session?.user) {
      productIds.forEach((id) => {
        fetchApi(`/api/cart/${id}`, { method: "DELETE" }).catch(() => null);
      });
    }
  };

  const updateQuantity = (productId: number, newQty: number) => {
    if (newQty <= 0) {
      removeFromCart(productId);
      return;
    }

    setItems((prev) =>
      prev.map((item) => {
        if (item.product.productId === productId) {
          const maxStock = item.product.currentStock ?? 0;
          return {
            ...item,
            quantity: Math.min(newQty, maxStock),
          };
        }
        return item;
      })
    );

    if (session?.user) {
      fetchApi(`/api/cart/${productId}`, {
        method: "PUT",
        body: JSON.stringify({ quantity: newQty }),
      }).catch(() => null);
    }
  };

  const clearCart = () => {
    commitItems([]);
    showToast("Your cart has been cleared");

    if (session?.user) {
      fetchApi("/api/cart", {
        method: "DELETE",
      }).catch(() => null);
    }
  };

  // Calculations
  const totalCount = items.reduce((acc, item) => acc + item.quantity, 0);
  const lineItemCount = items.length;
  const subtotal = items.reduce(
    (acc, item) => acc + item.product.price * item.quantity,
    0
  );

  // Delivery fee (the server recomputes this from DB prices at checkout)
  const deliveryFee =
    items.length > 0 && subtotal < FREE_DELIVERY_THRESHOLD ? DELIVERY_FEE : 0;
  const finalTotal = subtotal + deliveryFee;

  // Create order — persisted to the database. Throws if the API rejects it.
  const createOrder = async (
    shippingAddress: ShippingAddress,
    paymentMethod: "upi" | "card" | "netbanking" | "cod"
  ): Promise<{ orderId: number }> => {
    const shippingAddressStr = [
      shippingAddress.addressLine,
      shippingAddress.city,
      shippingAddress.state,
      shippingAddress.pincode,
    ]
      .filter(Boolean)
      .join(", ");

    const apiResponse = await fetchApi<{ orderId: number }>("/api/checkout", {
      method: "POST",
      body: JSON.stringify({
        items: items.map((item) => ({
          productId: item.product.productId,
          quantity: item.quantity,
        })),
        shippingAddress: shippingAddressStr,
        paymentMethod,
      }),
    });

    // Server cleared the DB cart inside the order transaction
    commitItems([]);
    return { orderId: apiResponse.orderId };
  };

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        addManyToCart,
        removeFromCart,
        removeSelectedItems,
        updateQuantity,
        clearCart,
        totalCount,
        lineItemCount,
        subtotal,
        deliveryFee,
        finalTotal,
        createOrder,
        isLoaded,
        notify,
        showToast,
      }}
    >
      {children}
      <NoticeStack notices={notices} onDismiss={dismissNotice} />
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
