"use client";

import React from "react";
import Image from "next/image";
import { ArrowRight, MapPin } from "lucide-react";
import { NavTab } from "@/components/navigation/BottomNav";

/**
 * Footer – dark theme, glass style, fully responsive.
 * Uses semantic <button> elements for tab navigation (matches existing header/nav behavior).
 * All data displayed is present in the repo – no invented contact or social info.
 */
export function Footer({
  onTabChange,
}: {
  /** Callback to switch the main tab */
  onTabChange: (tab: NavTab) => void;
}) {
  return (
    <footer className="w-full bg-faajji-950/90 backdrop-blur-xl border-t border-sky-500/20 text-slate-300">
      <div className="max-w-7xl mx-auto px-4 py-10 sm:px-6 lg:px-8">
        {/* Top area – branding + quick navigation */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Branding */}
          <div>
            <Image
              src="/faajji-logo.png"
              alt="Faajji Technologies"
              width={160}
              height={60}
              className="h-12 w-auto object-contain mb-3"
            />
            <p className="text-xs text-sky-400 mb-2">BUILDING ETHIOPIA&apos;S DIGITAL FUTURE</p>
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <MapPin className="w-3 h-3 text-sky-500" />
              <span>Addis Ababa, Ethiopia</span>
            </div>
          </div>

          {/* Quick Links */}
          <nav aria-label="Quick navigation" className="flex flex-col space-y-2">
            <button
              onClick={() => onTabChange("home")}
              className="text-left hover:text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              Home
            </button>
            <button
              onClick={() => onTabChange("services")}
              className="text-left hover:text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              Services
            </button>
            <button
              onClick={() => onTabChange("hardware")}
              className="text-left hover:text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              Hardware
            </button>
            <button
              onClick={() => onTabChange("digital-ethiopia")}
              className="text-left hover:text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              Digital Ethiopia
            </button>
            <button
              onClick={() => onTabChange("about")}
              className="text-left hover:text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              About Us
            </button>
            <button
              onClick={() => onTabChange("contact")}
              className="text-left hover:text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              Contact Us
            </button>
          </nav>
        </div>

        {/* Bottom line – copyright */}
        <div className="mt-8 pt-4 border-t border-sky-500/20 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
          <span>© {new Date().getFullYear()} Faajji Technologies</span>
          <ArrowRight className="w-3 h-3 text-sky-400" />
        </div>
      </div>
    </footer>
  );
}
