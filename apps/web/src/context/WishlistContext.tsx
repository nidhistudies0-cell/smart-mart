"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Product } from "@/types/store";
import { useCart } from "./CartContext";
import { authClient } from "@/lib/auth-client";

interface WishlistContextType {
  wishlistItems: Product[];
  wishlistCount: number;
  isInWishlist: (productId: number) => boolean;
  toggleWishlist: (product: Product) => void;
  removeFromWishlist: (productId: number) => void;
  clearWishlist: () => void;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [wishlistItems, setWishlistItems] = useState<Product[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const { notify } = useCart();
  const { data: session, isPending: sessionLoading } = authClient.useSession();
  const userId = session?.user?.id;
  const storageKey = userId ? `smartmart_wishlist_${userId}` : null;

  // Handle session and load user's wishlist
  useEffect(() => {
    if (sessionLoading) return;

    // If user is logged out, clear wishlist items and any legacy guest key
    if (!session?.user) {
      try {
        localStorage.removeItem("smartmart_wishlist");
      } catch {}
      setWishlistItems([]);
      setIsLoaded(true);
      return;
    }

    // User is logged in: load their personal wishlist
    try {
      const stored = localStorage.getItem(`smartmart_wishlist_${session.user.id}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setWishlistItems(parsed);
        } else {
          setWishlistItems([]);
        }
      } else {
        setWishlistItems([]);
      }
    } catch (e) {
      console.error("Failed to load wishlist from localStorage", e);
      setWishlistItems([]);
    } finally {
      setIsLoaded(true);
    }
  }, [session?.user?.id, sessionLoading]);

  // Save to user-scoped localStorage when wishlistItems change
  useEffect(() => {
    if (!isLoaded || !storageKey) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(wishlistItems));
    } catch (e) {
      console.error("Failed to save wishlist to localStorage", e);
    }
  }, [wishlistItems, isLoaded, storageKey]);

  const isInWishlist = (productId: number): boolean => {
    if (!session?.user) return false;
    return wishlistItems.some((item) => item.productId === productId);
  };

  const thumb = (product: Product) => ({
    id: product.productId,
    name: product.productName,
    imageUrl: product.imageUrl,
    quantity: 1,
    price: product.price,
  });

  /** take a product out, with an Undo that puts it back where it was */
  const removeWithUndo = (product: Product) => {
    const index = wishlistItems.findIndex((item) => item.productId === product.productId);
    if (index < 0) return;
    setWishlistItems((prev) => prev.filter((item) => item.productId !== product.productId));
    notify({
      tone: "info",
      title: "Removed from your wishlist",
      products: [thumb(product)],
      undo: () =>
        setWishlistItems((prev) =>
          prev.some((item) => item.productId === product.productId)
            ? prev
            : [...prev.slice(0, index), product, ...prev.slice(index)]
        ),
    });
  };

  const toggleWishlist = (product: Product) => {
    if (!session?.user) {
      notify({ tone: "warn", title: "Please log in to save items to your wishlist" });
      router.push("/login");
      return;
    }

    if (wishlistItems.some((item) => item.productId === product.productId)) {
      removeWithUndo(product);
      return;
    }
    setWishlistItems((prev) => [...prev, product]);
    notify({
      tone: "success",
      title: "Saved to your wishlist",
      products: [thumb(product)],
      actions: [{ label: "View wishlist", href: "/wishlist" }],
    });
  };

  const removeFromWishlist = (productId: number) => {
    if (!session?.user) {
      router.push("/login");
      return;
    }
    const target = wishlistItems.find((item) => item.productId === productId);
    if (target) removeWithUndo(target);
  };

  const clearWishlist = () => {
    if (!session?.user) {
      router.push("/login");
      return;
    }
    const previous = wishlistItems;
    setWishlistItems([]);
    notify({
      tone: "info",
      title: "Wishlist cleared",
      message: `${previous.length} item${previous.length === 1 ? "" : "s"} removed`,
      undo: () => setWishlistItems(previous),
      duration: 7000,
    });
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlistItems,
        wishlistCount: session?.user ? wishlistItems.length : 0,
        isInWishlist,
        toggleWishlist,
        removeFromWishlist,
        clearWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error("useWishlist must be used within a WishlistProvider");
  }
  return context;
}
