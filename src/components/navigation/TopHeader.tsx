"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { MobileMenu } from "./MobileMenu";
import {
  ChevronDown,
  LogIn,
  Menu,
  ShoppingCart,
  User,
  X,
} from "lucide-react";
import { NavTab } from "./BottomNav";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

interface TopHeaderProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  cartCount?: number;
  onOpenCart?: () => void;
  isAuthenticated?: boolean;
}

const SOLUTION_GROUPS = [
  {
    title: "Development",
    items: [
      "Website Development",
      "Web Applications",
      "Mobile Applications",
      "Custom Software",
    ],
  },
  {
    title: "Business Systems",
    items: [
      "ERP & Business Management",
      "Inventory Management",
      "Sales & Workflow Automation",
      "HR & School Management",
    ],
  },
  {
    title: "Digital & Technology",
    items: [
      "AI & Automation",
      "Graphic Design & Branding",
      "Video Editing & Digital Media",
      "IT Consulting & Support",
    ],
  },
];

export function TopHeader({
  activeTab,
  onTabChange,
  cartCount = 0,
  onOpenCart,
  isAuthenticated = false,
}: TopHeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [solutionsOpen, setSolutionsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSolutionsOpen(false);
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setSolutionsOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleSelectSolution = () => {
    setSolutionsOpen(false);
    onTabChange("services");
  };

  return (
    <>
      <a
        href="#skip-navigation"
        className="sr-only focus:not-sr-only focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400"
      >
        Skip to content
      </a>

      <header
        className="sticky top-0 z-40 w-full bg-faajji-950/90 backdrop-blur-xl border-b border-sky-500/15"
        aria-label="Site header"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          {/* Official Brand Logo */}
          <button
            type="button"
            onClick={() => onTabChange("home")}
            className="flex items-center gap-3 cursor-pointer select-none shrink-0 text-left"
            aria-label="Faajjii Technologies Home"
          >
            <Image
              src="/faajji-logo.png"
              alt="Faajjii Technologies logo"
              width={180}
              height={68}
              className="h-11 sm:h-12 w-auto object-contain"
              priority
            />
          </button>

          {/* Desktop Navigation Links */}
          <nav
            aria-label="Main navigation"
            className="hidden lg:flex items-center gap-1"
          >
            <button
              type="button"
              onClick={() => onTabChange("home")}
              className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                activeTab === "home"
                  ? "text-sky-300 bg-sky-500/10"
                  : "text-slate-300 hover:text-white hover:bg-white/5"
              }`}
            >
              Home
            </button>

            {/* Solutions Mega Menu */}
            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                aria-expanded={solutionsOpen}
                aria-haspopup="true"
                onClick={() => setSolutionsOpen((v) => !v)}
                className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-1 ${
                  activeTab === "services" || solutionsOpen
                    ? "text-sky-300 bg-sky-500/10"
                    : "text-slate-300 hover:text-white hover:bg-white/5"
                }`}
              >
                <span>Solutions</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    solutionsOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {solutionsOpen && (
                <div className="absolute left-0 mt-2 w-[640px] rounded-2xl glass-panel border border-sky-400/25 shadow-2xl p-6 z-50">
                  <div className="grid grid-cols-3 gap-6">
                    {SOLUTION_GROUPS.map((group) => (
                      <div key={group.title} className="space-y-2.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                          {group.title}
                        </p>
                        <ul className="space-y-1.5">
                          {group.items.map((item) => (
                            <li key={item}>
                              <button
                                type="button"
                                onClick={handleSelectSolution}
                                className="text-left text-xs text-slate-200 hover:text-sky-300 transition-colors py-0.5 w-full"
                              >
                                {item}
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">
                      Software Development &amp; Digital Solutions
                    </span>
                    <button
                      type="button"
                      onClick={handleSelectSolution}
                      className="text-xs font-bold text-sky-400 hover:text-sky-300"
                    >
                      Explore All Solutions →
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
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
              type="button"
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
              type="button"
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
              type="button"
              onClick={() => onTabChange("contact")}
              className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                activeTab === "contact"
                  ? "text-sky-300 bg-sky-500/10"
                  : "text-slate-300 hover:text-white hover:bg-white/5"
              }`}
            >
              Contact
            </button>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />

            {onOpenCart && (
              <button
                type="button"
                onClick={onOpenCart}
                aria-label="Open shopping cart"
                className="relative p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 transition-colors"
              >
                <ShoppingCart className="w-4 h-4" />
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-sky-500 text-slate-950 text-[10px] font-extrabold flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </button>
            )}

            <Link
              href={isAuthenticated ? "/account" : "/login"}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 transition-colors"
            >
              {isAuthenticated ? (
                <>
                  <User className="w-3.5 h-3.5 text-sky-400" />
                  <span>Account</span>
                </>
              ) : (
                <>
                  <LogIn className="w-3.5 h-3.5 text-sky-400" />
                  <span>Sign In</span>
                </>
              )}
            </Link>

            <button
              type="button"
              onClick={() => onTabChange("contact")}
              className="hidden md:inline-flex btn-metallic px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider"
            >
              Request a Quote
            </button>

            <button
              type="button"
              onClick={() => setIsMenuOpen((v) => !v)}
              aria-label={isMenuOpen ? "Close menu" : "Open menu"}
              className="lg:hidden p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200"
            >
              {isMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </header>

      <MobileMenu
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        activeTab={activeTab}
        onTabChange={(tab) => {
          onTabChange(tab);
          setIsMenuOpen(false);
        }}
        isAuthenticated={isAuthenticated}
      />
    </>
  );
}
