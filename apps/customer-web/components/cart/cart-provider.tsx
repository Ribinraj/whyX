"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getCartSubtotal } from "@/lib/money";
import type { CartItem } from "@/lib/types";

const STORAGE_KEY = "whyx-cart-v1";

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotalPaise: number;
  hydrated: boolean;
  addItem: (item: Omit<CartItem, "id">) => void;
  updateQuantity: (id: string, quantity: number) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function makeId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `cart-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Array<CartItem | (Omit<CartItem, "serviceId"> & { serviceId?: string })>;
        setItems(parsed.filter((item) => Boolean(item.serviceId)).map((item) => item as CartItem));
      }
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (hydrated) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [hydrated, items]);

  const addItem = useCallback((item: Omit<CartItem, "id">) => {
    setItems((current) => {
      const match = current.find((entry) => entry.serviceSlug === item.serviceSlug && entry.variantId === item.variantId && JSON.stringify(entry.addons) === JSON.stringify(item.addons));
      if (match) return current.map((entry) => entry.id === match.id ? { ...entry, quantity: Math.min(9, entry.quantity + item.quantity) } : entry);
      return [...current, { ...item, id: makeId() }];
    });
  }, []);

  const updateQuantity = useCallback((id: string, quantity: number) => {
    if (quantity < 1) {
      setItems((current) => current.filter((item) => item.id !== id));
      return;
    }
    setItems((current) => current.map((item) => item.id === id ? { ...item, quantity: Math.min(quantity, 9) } : item));
  }, []);

  const removeItem = useCallback((id: string) => setItems((current) => current.filter((item) => item.id !== id)), []);
  const clearCart = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(() => ({
    items,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotalPaise: getCartSubtotal(items),
    hydrated,
    addItem,
    updateQuantity,
    removeItem,
    clearCart
  }), [items, hydrated, addItem, updateQuantity, removeItem, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used within CartProvider");
  return value;
}
