"use client";

import React from "react";
import Image from "next/image";
import { NavTab } from "@/components/navigation/BottomNav";
import {
  Lightbulb,
  ShieldCheck,
  Eye,
  HeartHandshake,
  TrendingUp,
  Cpu,
  Monitor,
  Globe,
  Target,
  Compass,
  ArrowRight,
  Mail,
  MapPin,
  Clock,
  MessageSquare,
} from "lucide-react";

interface AboutViewProps {
  onTabChange?: (tab: NavTab) => void;
}

const CORE_VALUES = [
  {
    num: "01",
    icon: Lightbulb,
    title: "Innovation",
    description:
      "We continuously explore new technologies and approaches to deliver forward-thinking solutions that keep our clients ahead.",
  },
  {
    num: "02",
    icon: ShieldCheck,
    title: "Quality & Reliability",
    description:
      "Every product and service we deliver is held to a high standard. Our clients depend on us — and we take that responsibility seriously.",
  },
  {
    num: "03",
    icon: Eye,
    title: "Transparency",
    description:
      "We communicate openly with our clients throughout every engagement, so there are no surprises — only results.",
  },
  {
    num: "04",
    icon: HeartHandshake,
    title: "Customer Satisfaction",
    description:
      "Our measure of success is the success of our clients. We work closely with each one to understand their goals and exceed their expectations.",
  },
  {
    num: "05",
    icon: TrendingUp,
    title: "Opportunity & Growth",
    description:
      "We believe technology should create opportunity. Through EthioGatewayJobs, we connect skilled Ethiopian talent with technology-driven employers to foster shared growth.",
  },
];

const DIVISIONS = [
  {
    badge: "Division 01",
    tag: "Enterprise & AI",
    icon: Cpu,
    name: "Software & AI Systems",
    tab: "services" as NavTab,
    ctaText: "Explore Software Solutions",
    summary:
      "We build enterprise software, school management systems, business websites, mobile applications, and AI-assisted workflow automation — engineered to scale with Ethiopian businesses.",
  },
  {
    badge: "Division 02",
    tag: "Tech Hardware",
    icon: Monitor,
    name: "Hardware Sales & Delivery",
    tab: "hardware" as NavTab,
    ctaText: "Browse Hardware Catalog",
    summary:
      "We supply laptops, desktops, printers, networking equipment, and accessories — sourced carefully and delivered reliably across Addis Ababa and beyond.",
  },
  {
    badge: "Division 03",
    tag: "Careers & Talent",
    icon: Globe,
    name: "EthioGatewayJobs",
    tab: "digital-ethiopia" as NavTab,
    ctaText: "Visit EthioGatewayJobs",
    summary:
      "A dedicated platform connecting skilled Ethiopian professionals with technology-driven employers — helping close the gap between talent and opportunity.",
  },
];

export function AboutView({ onTabChange }: AboutViewProps) {
  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-28 md:pb-16 space-y-12 sm:space-y-16">
      {/* Page Header */}
      <section className="text-center max-w-3xl mx-auto pt-4 sm:pt-6">
        <div className="flex justify-center mb-5">
          <Image
            src="/faajji-logo.png"
            alt="Faajji Technologies"
            width={180}
            height={70}
            className="h-12 sm:h-14 w-auto object-contain"
            priority
          />
        </div>

        <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider sm:tracking-widest text-sky-400 mb-3 px-3.5 py-1 rounded-full bg-sky-500/10 border border-sky-500/20 inline-block">
          BUILDING ETHIOPIA&apos;S DIGITAL FUTURE
        </p>

        <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight mb-4">
          About Faajji Technologies
        </h1>

        <p className="text-sm sm:text-base text-slate-300 leading-relaxed px-2">
          Delivering innovative technology solutions that empower Ethiopian businesses, institutions, and professionals.
        </p>
      </section>

      {/* Who We Are Section */}
      <section className="rounded-3xl border border-sky-500/20 bg-white/5 backdrop-blur-md p-6 sm:p-10 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-sky-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-4xl">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-400 mb-2">
            <span>Company Profile</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mb-6">
            Who We Are
          </h2>

          <div className="space-y-4 text-sm sm:text-base text-slate-300 leading-relaxed">
            <p>
              Faajji Technologies is an Ethiopian technology company dedicated to building practical,
              high-quality digital solutions that serve individuals, businesses, and institutions across
              Ethiopia. We work across three complementary areas: custom software and AI systems, hardware
              procurement and delivery, and professional job placement through our EthioGatewayJobs
              platform.
            </p>
            <p>
              Our name reflects our ambition — to advance Ethiopia&apos;s digital landscape by delivering
              technology that is accessible, dependable, and genuinely useful to those who rely on it.
            </p>
          </div>
        </div>
      </section>

      {/* Mission & Vision Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Mission */}
        <div className="rounded-3xl border border-sky-500/20 bg-white/5 backdrop-blur-md p-6 sm:p-8 flex flex-col justify-between hover:border-sky-400/40 transition-colors group">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-sky-500/10 border border-sky-400/25 flex items-center justify-center text-sky-400 mb-6 group-hover:scale-105 transition-transform">
              <Target className="w-6 h-6" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight mb-3">
              Our Mission
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              To empower Ethiopian businesses, schools, and professionals with accessible, high-quality
              technology — delivered with transparency, reliability, and a deep commitment to customer
              success.
            </p>
          </div>
        </div>

        {/* Vision */}
        <div className="rounded-3xl border border-sky-500/20 bg-white/5 backdrop-blur-md p-6 sm:p-8 flex flex-col justify-between hover:border-sky-400/40 transition-colors group">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-sky-500/10 border border-sky-400/25 flex items-center justify-center text-sky-400 mb-6 group-hover:scale-105 transition-transform">
              <Compass className="w-6 h-6" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight mb-3">
              Our Vision
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              A digitally empowered Ethiopia where every business — large or small — has the tools and
              talent to compete, grow, and lead in an increasingly connected world.
            </p>
          </div>
        </div>
      </section>

      {/* Core Values Section */}
      <section className="space-y-6">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Our Core Values
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            The principles that guide our work, our partnerships, and the technology we build.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {CORE_VALUES.map(({ num, icon: Icon, title, description }) => (
            <div
              key={title}
              className="rounded-2xl border border-sky-500/20 bg-white/5 backdrop-blur-md p-6 flex flex-col justify-between hover:border-sky-400/40 hover:bg-white/[0.07] transition-all group"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-11 h-11 rounded-xl bg-sky-500/10 border border-sky-400/25 flex items-center justify-center text-sky-400 group-hover:scale-110 transition-transform">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold text-sky-400/60 font-mono tracking-wider">
                    {num}
                  </span>
                </div>
                <h3 className="font-bold text-white text-base mb-2 group-hover:text-sky-300 transition-colors">
                  {title}
                </h3>
                <p className="text-slate-300 text-sm leading-relaxed">
                  {description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* What We Do / Business Divisions */}
      <section className="space-y-6">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            What We Do
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Three complementary pillars powering Ethiopia&apos;s digital transformation.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {DIVISIONS.map(({ badge, tag, icon: Icon, name, tab, ctaText, summary }) => (
            <div
              key={name}
              className="rounded-3xl border border-sky-500/20 bg-white/5 backdrop-blur-md p-6 sm:p-7 flex flex-col justify-between hover:border-sky-400/50 hover:bg-white/[0.07] transition-all group relative overflow-hidden"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-5">
                  <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-300 group-hover:scale-110 transition-transform">
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400 px-2.5 py-1 rounded-full bg-sky-500/10 border border-sky-500/20">
                    {tag}
                  </span>
                </div>

                <span className="text-[11px] font-bold text-sky-400/80 uppercase tracking-widest block mb-1">
                  {badge}
                </span>

                <h3 className="text-xl font-bold text-white mb-3 group-hover:text-sky-300 transition-colors">
                  {name}
                </h3>

                <p className="text-sm text-slate-300 leading-relaxed mb-6">
                  {summary}
                </p>
              </div>

              {onTabChange && (
                <button
                  type="button"
                  onClick={() => onTabChange(tab)}
                  className="w-full sm:w-auto inline-flex items-center justify-between text-xs font-semibold text-sky-400 group-hover:text-sky-300 pt-4 border-t border-sky-500/15 transition-all"
                >
                  <span>{ctaText}</span>
                  <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Contact Us CTA Section */}
      <section className="rounded-3xl border border-sky-500/30 bg-gradient-to-br from-faajji-900/90 via-faajji-950/90 to-blue-950/40 backdrop-blur-md p-8 sm:p-12 text-center relative overflow-hidden shadow-2xl">
        <div className="absolute inset-0 bg-radial-gradient from-sky-500/10 via-transparent to-transparent pointer-events-none" />

        <div className="relative z-10 max-w-2xl mx-auto space-y-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-400/30 text-sky-300 mb-1">
            <Mail className="w-6 h-6" />
          </div>

          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight">
            Connect With Our Team
          </h2>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            Whether you&apos;re looking for custom enterprise software, hardware procurement, or career opportunities, our team in Addis Ababa is ready to help move your goals forward.
          </p>

          {/* Contact Methods Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-left">
            <div className="rounded-xl border border-sky-500/15 bg-white/5 p-3.5 flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-white">Location</p>
                <p className="text-[11px] text-slate-400">Addis Ababa, Ethiopia</p>
              </div>
            </div>

            <div className="rounded-xl border border-sky-500/15 bg-white/5 p-3.5 flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-white">Business Hours</p>
                <p className="text-[11px] text-slate-400">Mon–Sat: 8:30AM–5:30PM</p>
              </div>
            </div>

            <div className="rounded-xl border border-sky-500/15 bg-white/5 p-3.5 flex items-start gap-2.5">
              <MessageSquare className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-white">Inquiries</p>
                <p className="text-[11px] text-slate-400">Online Form (24/7)</p>
              </div>
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
            {onTabChange && (
              <button
                type="button"
                onClick={() => onTabChange("contact")}
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 hover:from-sky-300 hover:to-blue-400 text-slate-950 font-bold text-sm tracking-wide shadow-lg shadow-sky-500/25 active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2"
              >
                <span>Contact Faajji Technologies</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
