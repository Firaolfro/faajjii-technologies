"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { NavTab } from "./BottomNav";
import {
  X,
  Home,
  Code2,
  Monitor,
  Sparkles,
  Info,
  Mail,
  ShoppingCart,
  ChevronRight,
  MapPin,
  User,
  LogIn,
} from "lucide-react";

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  cartCount?: number;
  onOpenCart?: () => void;
  isAuthenticated?: boolean;
}

interface NavItem {
  tab: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { tab: "home", label: "Home", icon: Home },
  { tab: "services", label: "Software & Services", icon: Code2 },
  { tab: "hardware", label: "Hardware Store", icon: Monitor },
  { tab: "digital-ethiopia", label: "EthioGatewayJobs", icon: Sparkles },
  { tab: "about", label: "About Us", icon: Info },
  { tab: "contact", label: "Contact Us", icon: Mail },
];

export const MobileMenu: React.FC<MobileMenuProps> = ({
  isOpen,
  onClose,
  activeTab,
  onTabChange,
  cartCount = 0,
  onOpenCart,
  isAuthenticated = false,
}) => {
  // Prevent background scroll when menu is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  if (!isOpen) return null;

  const handleSelectTab = (tab: NavTab) => {
    onTabChange(tab);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile navigation menu"
    >
      {/* Opaque backdrop overlay */}
      <div
        className="fixed inset-0 bg-black/85 backdrop-blur-md transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Solid drawer panel (slide-in from right) */}
      <aside className="relative z-10 w-full max-w-xs sm:max-w-sm h-full bg-[#050b18] border-l border-sky-500/20 shadow-2xl flex flex-col justify-between overflow-y-auto animate-in slide-in-from-right duration-200">
        {/* Header inside drawer */}
        <div className="p-5 border-b border-sky-500/15 flex items-center justify-between">
          <div
            onClick={() => handleSelectTab("home")}
            className="flex items-center cursor-pointer"
          >
            <Image
              src="/faajji-logo.png"
              alt="Faajji Technologies"
              width={140}
              height={50}
              className="h-9 w-auto object-contain"
              priority
            />
          </div>

          <button
            onClick={onClose}
            aria-label="Close menu"
            className="p-2 rounded-xl text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation list */}
        <nav className="p-4 space-y-1.5 flex-1" aria-label="Mobile menu navigation">
          {NAV_ITEMS.map(({ tab, label, icon: Icon }) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                onClick={() => handleSelectTab(tab)}
                className={`w-full flex items-center justify-between px-4 py-3.5 rounded-xl text-sm font-semibold transition-all ${
                  isActive
                    ? "bg-sky-500/15 text-sky-300 border border-sky-400/30 shadow-[0_0_12px_rgba(56,189,248,0.2)]"
                    : "text-slate-300 hover:text-white hover:bg-white/5 border border-transparent"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`w-5 h-5 ${
                      isActive ? "text-sky-400" : "text-slate-400"
                    }`}
                  />
                  <span>{label}</span>
                </div>
                <ChevronRight
                  className={`w-4 h-4 ${
                    isActive ? "text-sky-400" : "text-slate-500"
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Footer actions inside drawer */}
        <div className="p-5 border-t border-sky-500/15 space-y-3 bg-[#030712]/50">
          {/* Customer auth actions */}
          {isAuthenticated ? (
            <Link
              href="/account"
              onClick={onClose}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sm font-semibold text-sky-200 transition-colors"
            >
              <User className="w-4 h-4" />
              <span>My Account</span>
            </Link>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/login"
                onClick={onClose}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 transition-colors"
              >
                <LogIn className="w-3.5 h-3.5 text-sky-400" />
                <span>Sign In</span>
              </Link>
              <Link
                href="/register"
                onClick={onClose}
                className="flex items-center justify-center px-3 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-xs font-bold text-slate-950 transition-colors"
              >
                Register
              </Link>
            </div>
          )}

          {/* Cart shortcut */}
          {onOpenCart && (
            <button
              onClick={() => {
                onOpenCart();
                onClose();
              }}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 transition-colors"
            >
              <div className="flex items-center gap-2.5 text-sm font-semibold">
                <ShoppingCart className="w-4 h-4 text-sky-400" />
                <span>Shopping Cart</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-sky-500 text-white text-xs font-bold">
                {cartCount} {cartCount === 1 ? "item" : "items"}
              </span>
            </button>
          )}

          {/* Location note */}
          <div className="pt-2 flex items-center justify-center gap-1.5 text-xs text-slate-400">
            <MapPin className="w-3.5 h-3.5 text-sky-400" />
            <span>Addis Ababa, Ethiopia</span>
          </div>
        </div>
      </aside>
    </div>
  );
};
