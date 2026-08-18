"use client";

import type { ReactNode } from "react";
import { AuthProvider } from "@/components/auth/auth-provider";
import { CartProvider } from "@/components/cart/cart-provider";
import { CatalogueProvider } from "@/components/services/catalogue-provider";
import { LocationProvider } from "@/components/location/location-provider";
import { ToastProvider } from "@/components/ui/toast-provider";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <AuthProvider>
        <LocationProvider>
          <CartProvider>
            <CatalogueProvider>{children}</CatalogueProvider>
          </CartProvider>
        </LocationProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
