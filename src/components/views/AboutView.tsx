"use client";

import React from "react";
import {
  ArrowRight,
  Briefcase,
  Code2,
  Compass,
  Laptop,
  MapPin,
  Phone,
  ShieldCheck,
  Target,
} from "lucide-react";
import { NavTab } from "@/components/navigation/BottomNav";
import { MotionReveal } from "@/components/ui/MotionReveal";
import { Footer } from "@/components/layout/Footer";

interface AboutViewProps {
  onTabChange?: (tab: NavTab) => void;
}

const CORE_VALUES = [
  "Innovation",
  "Quality",
  "Integrity",
  "Customer Focus",
  "Accessibility",
  "Professionalism",
  "Opportunity",
  "Accountability",
];

export function AboutView({ onTabChange }: AboutViewProps) {
  return (
    <div className="min-h-screen flex flex-col">
      <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-14 space-y-14 flex-1">
        {/* Introduction */}
        <MotionReveal>
          <div className="text-center space-y-4 max-w-3xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-widest text-sky-400">
              About Faajjii Technologies • Innovate • Connect • Grow.
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
              Practical Technology &amp; Opportunity for Ethiopia
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Faajjii Technologies is an integrated Ethiopian technology company
              delivering Software Development &amp; Digital Solutions,
              Technology Hardware &amp; IT Infrastructure, and EthioGatewayJobs
              — connecting individuals, businesses, and institutions with
              practical tools and meaningful opportunities.
            </p>
          </div>
        </MotionReveal>

        {/* Vision & Mission */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <MotionReveal>
            <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-sky-400/20 space-y-3 h-full">
              <div className="flex items-center gap-2 text-sky-400 text-xs font-bold uppercase tracking-wider">
                <Target className="w-4 h-4" />
                <span>Our Mission</span>
              </div>
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                To deliver practical digital solutions, make technology more
                accessible, and connect people with opportunities through
                reliable services and innovative platforms.
              </p>
            </div>
          </MotionReveal>

          <MotionReveal delayMs={60}>
            <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-emerald-400/20 space-y-3 h-full">
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
                <Compass className="w-4 h-4" />
                <span>Our Vision</span>
              </div>
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                To become one of Ethiopia&apos;s trusted technology companies,
                empowering individuals, businesses and institutions through
                technology, opportunity and meaningful connections.
              </p>
            </div>
          </MotionReveal>
        </div>

        {/* Core Values */}
        <div className="space-y-6">
          <h2 className="text-2xl font-extrabold text-white text-center">
            Our Core Values
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {CORE_VALUES.map((val) => (
              <div
                key={val}
                className="glass-panel rounded-2xl p-4 border border-white/10 flex items-center gap-2.5"
              >
                <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0" />
                <span className="text-xs sm:text-sm font-bold text-white">
                  {val}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Three Business Divisions */}
        <div className="space-y-6">
          <h2 className="text-2xl font-extrabold text-white text-center">
            Our Three Business Divisions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="glass-panel rounded-2xl p-6 border border-white/10 space-y-2">
              <Code2 className="w-6 h-6 text-sky-400" />
              <h3 className="text-base font-bold text-white">
                Software Development &amp; Digital Solutions
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Websites, web and mobile applications, business management
                systems, workflow automation, AI solutions, branding, and IT
                consulting.
              </p>
            </div>
            <div className="glass-panel rounded-2xl p-6 border border-white/10 space-y-2">
              <Laptop className="w-6 h-6 text-sky-400" />
              <h3 className="text-base font-bold text-white">
                Technology Hardware &amp; IT Infrastructure
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Computers, laptops, networking equipment, peripherals, and
                institutional technology procurement.
              </p>
            </div>
            <div className="glass-panel rounded-2xl p-6 border border-white/10 space-y-2">
              <Briefcase className="w-6 h-6 text-emerald-400" />
              <h3 className="text-base font-bold text-white">
                EthioGatewayJobs
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                An all-industry employment and career development platform
                connecting job seekers and employers across Ethiopia.
              </p>
            </div>
          </div>
        </div>

        {/* Brand Identity & Philosophy */}
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-white/10 space-y-4">
          <h2 className="text-xl font-extrabold text-white">
            Company Philosophy &amp; Brand Identity
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Guided by our slogan <strong>Innovate • Connect • Grow.</strong>,
            Faajjii Technologies focuses on building dependable technology
            grounded in real customer needs. Rather than treating software,
            hardware, and employment as isolated silos, we unite them into one
            practical ecosystem that helps organizations operate effectively and
            individuals advance their careers.
          </p>
        </div>

        {/* Location & Contact */}
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-sky-400/20 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2 text-xs text-slate-300">
            <p className="text-sm font-bold text-white">Visit or Call Us</p>
            <p className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-sky-400 shrink-0" />
              <span>
                Kasanchis, Hayat Building, 2nd Floor, near Intercontinental
                Hotel, Addis Ababa, Ethiopia
              </span>
            </p>
            <p className="flex items-center gap-3">
              <Phone className="w-4 h-4 text-sky-400 shrink-0" />
              <a href="tel:0993949444" className="hover:text-sky-300">
                0993949444
              </a>
              <span>/</span>
              <a href="tel:0902790243" className="hover:text-sky-300">
                0902790243
              </a>
            </p>
          </div>
          {onTabChange && (
            <button
              type="button"
              onClick={() => onTabChange("contact")}
              className="btn-metallic px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 shrink-0"
            >
              <span>Contact Our Team</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {onTabChange && <Footer onTabChange={onTabChange} />}
    </div>
  );
}
