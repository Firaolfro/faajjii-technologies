"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { Footer } from "@/components/layout/Footer";
import { FaajjiLogo } from "@/components/brand/FaajjiLogo";
import { NavTab } from "../navigation/BottomNav";
import {
  Code2,
  Cpu,
  GraduationCap,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

interface HomeViewProps {
  onTabChange: (tab: NavTab) => void;
  isAuthenticated?: boolean;
}

export function HomeView({
  onTabChange,
  isAuthenticated = false,
}: HomeViewProps) {
  return (
    <div className="min-h-[calc(100vh-4rem)] pb-24 md:pb-16 flex flex-col items-center">
      {/* Hero Section */}
      <section className="w-full bg-primary text-white py-10 sm:py-16 md:py-20 px-4 sm:px-6 lg:px-8 flex flex-col items-center text-center relative overflow-hidden">
        {/* Subtle background gradient accents */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary to-primaryLight opacity-20 pointer-events-none" />

        {/* Brand Hero Container */}
        <div className="relative z-10 w-full max-w-3xl mx-auto flex flex-col items-center">
          {/* Official Brand Logo */}
          <div className="mb-4 flex items-center justify-center">
            <Image
              src="/faajji-logo.png"
              alt="Faajji Technologies"
              width={200}
              height={80}
              className="h-14 sm:h-16 md:h-20 w-auto object-contain"
              priority
            />
          </div>

          {/* Eyebrow label */}
          <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider sm:tracking-widest text-cyan-300 mb-3 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 inline-block">
            BUILDING ETHIOPIA&apos;S DIGITAL FUTURE
          </p>

          {/* Headline */}
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-snug sm:leading-tight mb-4 break-words max-w-2xl px-2">
            Technology{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-sky-500">
              That Moves Ethiopia Forward.
            </span>
          </h1>

          {/* Supporting paragraph */}
          <p className="text-xs sm:text-base text-slate-200 max-w-2xl mb-6 leading-relaxed px-2">
            Faajji Technologies brings software innovation, reliable technology solutions, and digital career opportunities together to help businesses and people thrive.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 w-full max-w-xs sm:max-w-md justify-center px-2">
            <PrimaryButton
              onClick={() => onTabChange("services")}
              className="w-full sm:w-auto px-6 py-3"
            >
              Explore Our Services
            </PrimaryButton>
            <PrimaryButton
              href={isAuthenticated ? "/account" : "/login"}
              className="w-full sm:w-auto px-6 py-3"
            >
              {isAuthenticated ? "My Account" : "Get Started"}
            </PrimaryButton>
          </div>
        </div>
      </section>

      {/* 3 Core Business Divisions Grid */}
      <section className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Integrated Business Ecosystem</h2>
          <p className="text-sm text-slate-400 mt-2">Three complementary pillars powering digital transformation in Ethiopia.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Pillar 1: Software */}
          <div
            onClick={() => onTabChange("services")}
            className="group glass-panel p-6 rounded-3xl hover:border-sky-400/50 transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between"
          >
            <div className="absolute top-0 right-0 w-28 h-28 bg-blue-500/10 rounded-full blur-2xl group-hover:bg-blue-500/20 transition-all" />
            <div>
              <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-300 mb-5 group-hover:scale-110 transition-transform">
                <Code2 className="w-6 h-6" />
              </div>
              <span className="text-[11px] font-bold text-sky-400 uppercase tracking-widest">Division 01</span>
              <h3 className="text-xl font-bold text-white mt-1 group-hover:text-sky-300 transition-colors">Software & AI Systems</h3>
              <p className="text-sm text-slate-300 mt-2.5 leading-relaxed">
                Custom enterprise ERPs, school management, websites, mobile applications, and AI-assisted workflow automation.
              </p>
            </div>
            <div className="mt-6 flex items-center text-xs font-semibold text-sky-400 group-hover:translate-x-1 transition-transform">
              <span>View Solutions & Portfolio</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </div>
          </div>

          {/* Pillar 2: Hardware */}
          <div
            onClick={() => onTabChange("hardware")}
            className="group glass-panel p-6 rounded-3xl hover:border-sky-400/50 transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between"
          >
            <div className="absolute top-0 right-0 w-28 h-28 bg-cyan-500/10 rounded-full blur-2xl group-hover:bg-cyan-500/20 transition-all" />
            <div>
              <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-300 mb-5 group-hover:scale-110 transition-transform">
                <Cpu className="w-6 h-6" />
              </div>
              <span className="text-[11px] font-bold text-cyan-400 uppercase tracking-widest">Division 02</span>
              <h3 className="text-xl font-bold text-white mt-1 group-hover:text-cyan-300 transition-colors">Hardware Sales & Delivery</h3>
              <p className="text-sm text-slate-300 mt-2.5 leading-relaxed">
                Laptops, networking equipment, peripherals, and printers with verified warranty and doorstep Addis Ababa delivery.
              </p>
            </div>
            <div className="mt-6 flex items-center text-xs font-semibold text-cyan-400 group-hover:translate-x-1 transition-transform">
              <span>Browse Tech Catalog</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </div>
          </div>

          {/* Pillar 3: EthioGatewayJobs */}
          <div
            onClick={() => onTabChange("digital-ethiopia")}
            className="group glass-panel p-6 rounded-3xl hover:border-sky-400/50 transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between"
          >
            <div className="absolute top-0 right-0 w-28 h-28 bg-indigo-500/10 rounded-full blur-2xl group-hover:bg-indigo-500/20 transition-all" />
            <div>
              <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-300 mb-5 group-hover:scale-110 transition-transform">
                <GraduationCap className="w-6 h-6" />
              </div>
              <span className="text-[11px] font-bold text-sky-300 uppercase tracking-widest">Division 03 • Digital Ethiopia</span>
              <h3 className="text-xl font-bold text-white mt-1 group-hover:text-sky-300 transition-colors">EthioGatewayJobs</h3>
              <p className="text-sm text-slate-300 mt-2.5 leading-relaxed">
                Career platform connecting graduates and employers with AI interview preparation, ATS CV builder, and internships.
              </p>
            </div>
            <div className="mt-6 flex items-center text-xs font-semibold text-sky-300 group-hover:translate-x-1 transition-transform">
              <span>Find Jobs & AI Interview</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </div>
          </div>
        </div>
      </section>

      {/* Corporate Philosophy & Trust Section */}
      <section className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="glass-panel rounded-3xl p-8 sm:p-10 border border-sky-500/20 relative">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div>
              <span className="text-xs font-bold text-sky-400 uppercase tracking-widest">Faajji Philosophy</span>
              <h3 className="text-2xl font-bold text-white mt-1">Technology Built for Real Local Impact</h3>
              <p className="text-sm text-slate-300 mt-3 leading-relaxed">
                Faajji Technologies believes technology should solve real problems, improve productivity, and support national economic development in Ethiopia.
              </p>

              <div className="mt-6 space-y-3">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-semibold text-white">Innovation & Quality</h4>
                    <p className="text-xs text-slate-400">Reliable products with enterprise security and maintainability.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-semibold text-white">Transparent Local Commerce</h4>
                    <p className="text-xs text-slate-400">Clear pricing in ETB, warranty support, and reliable logistics.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-semibold text-white">Youth & Career Opportunity</h4>
                    <p className="text-xs text-slate-400">Equipping students with modern tools, AI interview prep, and tech jobs.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Customer Account Portal Card */}
            <div className="flex justify-center">
              <div className="w-full max-w-xs bg-gradient-to-b from-faajji-900 to-faajji-950 p-6 rounded-3xl border border-sky-400/30 shadow-[0_10px_40px_rgba(0,0,0,0.7)] flex flex-col items-center text-center">
                <FaajjiLogo size="md" variant="orbit" showText={false} />
                <h4 className="text-base font-bold text-white mt-3">Faajji Customer Portal</h4>
                <p className="text-[11px] text-sky-300/80">Innovation • Opportunity • Digital Ethiopia</p>
                <div className="w-full mt-5 space-y-2.5">
                  {isAuthenticated ? (
                    <>
                      <Link
                        href="/account"
                        className="block w-full btn-metallic py-2.5 rounded-xl text-xs uppercase text-center"
                      >
                        Open My Account
                      </Link>
                      <form action="/logout?next=/" method="POST">
                        <button
                          type="submit"
                          className="w-full py-2.5 rounded-xl text-xs font-semibold text-sky-300 bg-sky-500/10 border border-sky-400/30 hover:bg-sky-500/20 transition-all uppercase"
                        >
                          Sign Out
                        </button>
                      </form>
                    </>
                  ) : (
                    <>
                      <Link
                        href="/login"
                        className="block w-full btn-metallic py-2.5 rounded-xl text-xs uppercase text-center"
                      >
                        Login
                      </Link>
                      <Link
                        href="/register"
                        className="block w-full py-2.5 rounded-xl text-xs font-semibold text-sky-300 bg-sky-500/10 border border-sky-400/30 hover:bg-sky-500/20 transition-all uppercase text-center"
                      >
                        Register
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer – appears once at the bottom */}
      <Footer onTabChange={onTabChange} />
    </div>
  );
}
