"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Product } from "@/types/store";
import { Toast } from "@/components/store/Toast";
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
}

interface CartContextType {
  items: CartItem[];
  addToCart: (product: Product, quantity?: number) => AddToCartResult;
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
  toastMessage: string | null;
  setToastMessage: (msg: string | null) => void;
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
  const [toastMessage, setToastMessage] = useState<string | null>(null);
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

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  const addToCart = (product: Product, quantityToAdd = 1): AddToCartResult => {
    if (!session?.user) {
      const message = "Please log in to add items to your cart";
      showToast(message);
      router.push("/login");
      return { success: false, message };
    }

    const stock = product.currentStock ?? 0;

    if (stock <= 0) {
      const message = `Sorry, "${product.productName}" is currently out of stock.`;
      showToast(message);
      return { success: false, message };
    }

    const qty = Math.max(1, quantityToAdd);
    let resultMessage = "";

    setItems((prevItems) => {
      const existingIndex = prevItems.findIndex(
        (item) => item.product.productId === product.productId
      );

      if (existingIndex > -1) {
        const currentQty = prevItems[existingIndex].quantity;
        const newQty = Math.min(currentQty + qty, stock);

        if (currentQty >= stock) {
          resultMessage = `Maximum available stock (${stock}) of "${product.productName}" is already in your cart.`;
          return prevItems;
        }

        const updated = [...prevItems];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: newQty,
        };
        resultMessage = `Added ${qty} more of "${product.productName}" to your cart!`;
        return updated;
      } else {
        const initialQty = Math.min(qty, stock);
        resultMessage = `Added "${product.productName}" (${initialQty}) to your cart!`;
        return [...prevItems, { product, quantity: initialQty }];
      }
    });

    if (resultMessage) {
      showToast(resultMessage);
    }

    // Sync with DB if user is logged in
    if (session?.user) {
      fetchApi("/api/cart", {
        method: "POST",
        body: JSON.stringify({ productId: product.productId, quantity: qty }),
      }).catch(() => null);
    }

    return { success: true, message: resultMessage };
  };

  const removeFromCart = (productId: number) => {
    setItems((prev) => {
      const target = prev.find((i) => i.product.productId === productId);
      if (target) {
        showToast(`Removed "${target.product.productName}" from cart`);
      }
      return prev.filter((i) => i.product.productId !== productId);
    });

    if (session?.user) {
      fetchApi(`/api/cart/${productId}`, {
        method: "DELETE",
      }).catch(() => null);
    }
  };

  const removeSelectedItems = (productIds: number[]) => {
    if (productIds.length === 0) return;
    setItems((prev) => prev.filter((i) => !productIds.includes(i.product.productId)));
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
    setItems([]);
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
    setItems([]);
    return { orderId: apiResponse.orderId };
  };

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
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
        toastMessage,
        setToastMessage,
        showToast,
      }}
    >
      {children}
      <Toast message={toastMessage} onClose={() => setToastMessage(null)} />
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
