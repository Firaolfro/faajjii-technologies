"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { TopHeader } from "@/components/navigation/TopHeader";
import { BottomNav, NavTab } from "@/components/navigation/BottomNav";
import { HomeView } from "@/components/views/HomeView";
import { ServicesView } from "@/components/views/ServicesView";
import {
  HardwareView,
  HardwareProduct,
  CartItem,
} from "@/components/views/HardwareView";
import { JobsView } from "@/components/views/JobsView";
import { AboutView } from "@/components/views/AboutView";
import { ContactView } from "@/components/views/ContactView";
import type { AuthChangeEvent, Session, User } from "@supabase/supabase-js";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";

const VALID_TABS: NavTab[] = [
  "home",
  "services",
  "hardware",
  "digital-ethiopia",
  "about",
  "contact",
];

function parseTabParam(rawTab: string | null): NavTab {
  if (rawTab && VALID_TABS.includes(rawTab as NavTab)) {
    return rawTab as NavTab;
  }
  return "home";
}

function HomeAppContent() {
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<NavTab>(() =>
    parseTabParam(searchParams.get("tab")),
  );
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const requestedTab = searchParams.get("tab");
    if (requestedTab) {
      setActiveTab(parseTabParam(requestedTab));
    }
  }, [searchParams]);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();

    void supabase.auth
      .getUser()
      .then((res: { data: { user: User | null } }) => {
        setIsAuthenticated(Boolean(res.data.user));
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event: AuthChangeEvent, session: Session | null) => {
        setIsAuthenticated(Boolean(session?.user));
      },
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const handleAddToCart = (product: HardwareProduct) => {
    if (!product.inStock || product.stockQuantity < 1) return;

    setCart((prev) => {
      const existing = prev.find(
        (item) => item.product.id === product.id,
      );

      if (existing) {
        if (existing.quantity >= product.stockQuantity) return prev;

        return prev.map((item) =>
          item.product.id === product.id
            ? {
                ...item,
                product,
                quantity: Math.min(
                  item.quantity + 1,
                  product.stockQuantity,
                  100,
                ),
              }
            : item,
        );
      }

      return [...prev, { product, quantity: 1 }];
    });

    setIsCartOpen(true);
  };

  const handleUpdateQuantity = (
    productId: string,
    delta: number,
  ) => {
    if (delta !== 1 && delta !== -1) return;

    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id !== productId) return item;

          const newQty = item.quantity + delta;

          if (newQty <= 0) return null;

          return {
            ...item,
            quantity: Math.min(
              newQty,
              item.product.stockQuantity,
              100,
            ),
          };
        })
        .filter((item): item is CartItem => item !== null),
    );
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const totalCartCount = cart.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );

  return (
    <div className="min-h-screen bg-tech-gradient text-slate-100 flex flex-col font-sans selection:bg-sky-500 selection:text-white">
      <TopHeader
        activeTab={activeTab}
        onTabChange={setActiveTab}
        cartCount={totalCartCount}
        onOpenCart={() => setIsCartOpen(true)}
        isAuthenticated={isAuthenticated}
      />

      <main id="skip-navigation" className="flex-1 w-full pb-20 md:pb-0">
        {activeTab === "home" && (
          <HomeView
            onTabChange={setActiveTab}
            isAuthenticated={isAuthenticated}
          />
        )}

        {activeTab === "services" && <ServicesView />}

        {activeTab === "hardware" && (
          <HardwareView
            onAddToCart={handleAddToCart}
            cart={cart}
            onUpdateQuantity={handleUpdateQuantity}
            onClearCart={handleClearCart}
            isCartOpen={isCartOpen}
            setIsCartOpen={setIsCartOpen}
          />
        )}

        {activeTab === "digital-ethiopia" && <JobsView />}

        {activeTab === "about" && (
          <AboutView onTabChange={setActiveTab} />
        )}

        {activeTab === "contact" && (
          <ContactView onTabChange={setActiveTab} />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        cartCount={totalCartCount}
      />
    </div>
  );
}

export default function App() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-tech-gradient text-slate-100 flex items-center justify-center text-sm">
          Loading Faajji Technologies...
        </div>
      }
    >
      <HomeAppContent />
    </Suspense>
  );
}
