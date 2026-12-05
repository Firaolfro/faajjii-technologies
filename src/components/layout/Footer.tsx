"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUp, MapPin, Phone } from "lucide-react";
import { NavTab } from "@/components/navigation/BottomNav";
import { SOCIAL_LINKS, type SocialLinkItem } from "@/lib/social-links";

function SocialBrandIcon({ id }: { id: SocialLinkItem["id"] }) {
  switch (id) {
    case "telegram":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4" aria-hidden="true">
          <path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z" />
        </svg>
      );
    case "facebook":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4" aria-hidden="true">
          <path d="M13.5 22v-8h2.7l.4-3H13.5V9.1c0-.9.3-1.5 1.6-1.5h1.7V4.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V11H7.3v3h2.8v8h3.4z" />
        </svg>
      );
    case "instagram":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "linkedin":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4" aria-hidden="true">
          <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5C4.14 3.5 3.25 4.39 3.25 5.5C3.25 6.6 4.14 7.5 5.25 7.5C6.35 7.5 7.25 6.6 7.25 5.5C7.25 4.39 6.35 3.5 5.25 3.5ZM20.44 13.02C20.44 9.88 18.76 8.22 16.16 8.22C14.37 8.22 13.48 9.2 13.02 9.93V8.5H9.65C9.7 9.48 9.65 19.5 9.65 19.5H13.02V13.36C13.02 13.02 13.05 12.69 13.15 12.45C13.42 11.78 14.03 11.09 15.07 11.09C16.41 11.09 17.06 12.11 17.06 13.6V19.5H20.44V13.02Z" />
        </svg>
      );
    case "youtube":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4" aria-hidden="true">
          <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.78 12 4.78 12 4.78s-5.93 0-7.64.46A2.75 2.75 0 0 0 2.42 7.19 28.7 28.7 0 0 0 2 12a28.7 28.7 0 0 0 .42 4.81 2.75 2.75 0 0 0 1.94 1.95c1.71.46 7.64.46 7.64.46s5.93 0 7.64-.46a2.75 2.75 0 0 0 1.94-1.95A28.7 28.7 0 0 0 22 12a28.7 28.7 0 0 0-.42-4.81ZM10 15.1V8.9l5.2 3.1-5.2 3.1Z" />
        </svg>
      );
    case "tiktok":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4" aria-hidden="true">
          <path d="M16.6 5.82s.51.5 0 0A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48Z" />
        </svg>
      );
    case "whatsapp":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4" aria-hidden="true">
          <path d="M12.04 2a9.93 9.93 0 0 0-8.48 15.13L2 22l5.02-1.52A9.94 9.94 0 1 0 12.04 2Zm5.8 14.08c-.24.68-1.4 1.3-1.93 1.38-.49.07-1.11.1-1.79-.11-.41-.13-.94-.31-1.62-.6-2.85-1.23-4.71-4.1-4.85-4.29-.14-.19-1.16-1.54-1.16-2.94 0-1.4.73-2.08.99-2.37.26-.28.57-.35.76-.35h.55c.18 0 .42-.07.65.5.24.58.82 2 .89 2.15.07.15.12.32.02.51-.1.19-.14.31-.28.48-.14.17-.3.38-.42.51-.14.14-.29.29-.12.58.17.28.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.41.28.14.45.12.62-.07.17-.19.71-.83.9-1.11.19-.28.38-.24.64-.14.26.09 1.67.79 1.96.93.28.14.47.21.54.33.07.12.07.69-.17 1.37Z" />
        </svg>
      );
    case "x":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
  }
}

export function Footer({
  onTabChange,
}: {
  onTabChange: (tab: NavTab) => void;
}) {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="w-full bg-faajji-950/95 backdrop-blur-xl border-t border-sky-500/20 text-slate-300">
      <div className="max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => onTabChange("home")}
              className="text-left"
              aria-label="Faajjii Technologies Home"
            >
              <Image
                src="/faajji-logo.png"
                alt="Faajjii Technologies logo"
                width={180}
                height={68}
                className="h-14 w-auto object-contain"
              />
            </button>
            <p className="text-xs font-bold tracking-wider text-sky-400 uppercase">
              Innovate • Connect • Grow.
            </p>
            <p className="text-xs text-slate-400 leading-relaxed">
              Technology that transforms ideas into practical digital solutions,
              creates opportunities, connects people and helps businesses grow.
            </p>
          </div>

          {/* Company & Services */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Company &amp; Divisions
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <button
                  type="button"
                  onClick={() => onTabChange("about")}
                  className="hover:text-sky-300 transition-colors"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onTabChange("services")}
                  className="hover:text-sky-300 transition-colors"
                >
                  Software Development &amp; Digital Solutions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onTabChange("hardware")}
                  className="hover:text-sky-300 transition-colors"
                >
                  Hardware Store
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onTabChange("digital-ethiopia")}
                  className="hover:text-sky-300 transition-colors"
                >
                  EthioGatewayJobs
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onTabChange("contact")}
                  className="hover:text-sky-300 transition-colors"
                >
                  Contact Us / Request a Quote
                </button>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Support &amp; Accounts
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <Link
                  href="/account"
                  className="hover:text-sky-300 transition-colors"
                >
                  Help &amp; Customer Support
                </Link>
              </li>
              <li>
                <Link
                  href="/account"
                  className="hover:text-sky-300 transition-colors"
                >
                  Order &amp; Inquiry Tracking
                </Link>
              </li>
              <li>
                <Link
                  href="/employer"
                  className="hover:text-sky-300 transition-colors"
                >
                  Employer Portal
                </Link>
              </li>
              <li>
                <Link
                  href="/login"
                  className="hover:text-sky-300 transition-colors"
                >
                  Customer Sign In
                </Link>
              </li>
            </ul>
          </div>

          {/* Call Center & Location */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Call Center &amp; Location
            </h3>
            <div className="space-y-1.5 text-xs">
              <a
                href="tel:0993949444"
                className="flex items-center gap-2 hover:text-sky-300 transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>0993949444</span>
              </a>
              <a
                href="tel:0902790243"
                className="flex items-center gap-2 hover:text-sky-300 transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>0902790243</span>
              </a>
            </div>
            <div className="flex items-start gap-2 text-xs text-slate-400 leading-relaxed">
              <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
              <span>
                Kasanchis, Hayat Building, 2nd Floor, near Intercontinental
                Hotel, Addis Ababa, Ethiopia.
              </span>
            </div>

            {/* Social Media */}
            <div className="pt-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                Connect With Us
              </p>
              <div className="flex flex-wrap gap-2">
                {SOCIAL_LINKS.map((item) =>
                  item.url ? (
                    <a
                      key={item.id}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${item.name} (opens in new tab)`}
                      title={item.name}
                      className="p-2 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-300 transition-colors"
                    >
                      <SocialBrandIcon id={item.id} />
                    </a>
                  ) : (
                    <span
                      key={item.id}
                      role="img"
                      aria-label={`${item.name} — Coming soon`}
                      title={`${item.name} (Coming soon)`}
                      className="p-2 rounded-lg bg-white/5 border border-white/10 text-slate-500 opacity-60 cursor-not-allowed"
                    >
                      <SocialBrandIcon id={item.id} />
                    </span>
                  ),
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-10 pt-6 border-t border-sky-500/20 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <span>
            © {new Date().getFullYear()} Faajjii Technologies. All rights
            reserved.
          </span>
          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 transition-colors"
          >
            <ArrowUp className="w-3.5 h-3.5 text-sky-400" />
            <span>Back to Top</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
