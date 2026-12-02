"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { MobileMenu } from "./MobileMenu";
import { Menu, X, ShoppingCart, User, LogIn } from "lucide-react";
import { NavTab } from "./BottomNav";

interface TopHeaderProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  cartCount?: number;
  onOpenCart?: () => void;
  isAuthenticated?: boolean;
}

export function TopHeader({
  activeTab,
  onTabChange,
  cartCount = 0,
  onOpenCart,
  isAuthenticated = false,
}: TopHeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <>
      <a
        href="#skip-navigation"
        className="sr-only focus:not-sr-only focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400"
      >
        Skip to content
      </a>

      <header
        className="sticky top-0 z-40 w-full bg-faajji-950/85 backdrop-blur-xl border-b border-sky-500/15"
        aria-label="Site header"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Official Brand Logo */}
          <div
            onClick={() => onTabChange("home")}
            className="flex items-center cursor-pointer select-none"
          >
            <Image
              src="/faajji-logo.png"
              alt="Faajji Technologies"
              width={160}
              height={60}
              className="h-9 sm:h-10 w-auto object-contain"
              priority
            />
          </div>

          {/* Desktop Navigation Links */}
          <nav
            aria-label="Main navigation"
            className="hidden md:flex items-center gap-1 lg:gap-2"
          >
            <button
              onClick={() => onTabChange("home")}
              className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                activeTab === "home"
                  ? "text-sky-300 bg-sky-500/10"
                  : "text-slate-300 hover:text-white hover:bg-white/5"
              }`}
            >
              Home
            </button>

            <button
              onClick={() => onTabChange("services")}
              className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                activeTab === "services"
                  ? "text-sky-300 bg-sky-500/10"
                  : "text-slate-300 hover:text-white hover:bg-white/5"
              }`}
            >
              Software & Services
            </button>

            <button
              onClick={() => onTabChange("hardware")}
              className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                activeTab === "hardware"
                  ? "text-sky-300 bg-sky-500/10"
                  : "text-slate-300 hover:text-white hover:bg-white/5"
              }`}
            >
              Hardware Store
            </button>

            <button
              onClick={() => onTabChange("digital-ethiopia")}
              className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                activeTab === "digital-ethiopia"
                  ? "text-sky-300 bg-sky-500/10"
                  : "text-slate-300 hover:text-white hover:bg-white/5"
              }`}
            >
              EthioGatewayJobs
            </button>

            <button
              onClick={() => onTabChange("about")}
              className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                activeTab === "about"
                  ? "text-sky-300 bg-sky-500/10"
                  : "text-slate-300 hover:text-white hover:bg-white/5"
              }`}
            >
              About Us
            </button>

            <button
              onClick={() => onTabChange("contact")}
              className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                activeTab === "contact"
                  ? "text-sky-300 bg-sky-500/10"
                  : "text-slate-300 hover:text-white hover:bg-white/5"
              }`}
            >
              Contact Us
            </button>
          </nav>

          {/* Right Header Actions: Account/Auth + Compact Cart + Hamburger */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden md:flex items-center gap-2">
              {isAuthenticated ? (
                <Link
                  href="/account"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-xs font-semibold text-sky-200 transition-colors"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>My Account</span>
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 transition-colors"
                  >
                    <LogIn className="w-3.5 h-3.5 text-sky-400" />
                    <span>Sign In</span>
                  </Link>
                  <Link
                    href="/register"
                    className="inline-flex items-center px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-xs font-bold text-slate-950 transition-colors"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>

            {/* Cart Icon Button (accessible on all screen sizes) */}
            {onOpenCart && (
              <button
                onClick={onOpenCart}
                aria-label={`Open shopping cart with ${cartCount} items`}
                className="relative p-2 text-slate-300 hover:text-white hover:bg-white/5 rounded-xl transition-colors"
              >
                <ShoppingCart className="w-5 h-5" />

                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-sky-500 text-white text-xs flex items-center justify-center font-bold shadow-md shadow-sky-500/30">
                    {cartCount}
                  </span>
                )}
              </button>
            )}

            {/* Mobile Hamburger Menu Toggle Button */}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              aria-label={isMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMenuOpen}
              className="md:hidden p-2 text-slate-300 hover:text-white hover:bg-white/5 rounded-xl transition-colors"
            >
              {isMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer (rendered outside header to avoid stacking context & blur issues) */}
      <MobileMenu
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        activeTab={activeTab}
        onTabChange={onTabChange}
        cartCount={cartCount}
        onOpenCart={onOpenCart}
        isAuthenticated={isAuthenticated}
      />
    </>
  );
}
