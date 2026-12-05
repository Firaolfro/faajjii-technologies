"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Code2,
  Cpu,
  Globe,
  Handshake,
  Laptop,
  Layers,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { FaajjiLogo } from "@/components/brand/FaajjiLogo";
import { MotionReveal } from "@/components/ui/MotionReveal";
import { NavTab } from "@/components/navigation/BottomNav";

interface FeaturedProduct {
  id: string;
  name: string;
  category: string;
  description: string;
  priceEtb: number;
  imageUrl?: string | null;
}

interface HomeViewProps {
  onTabChange: (tab: NavTab) => void;
  isAuthenticated?: boolean;
}

const DIVISIONS = [
  {
    id: "services" as NavTab,
    title: "Software Development & Digital Solutions",
    badge: "Division 01",
    icon: Code2,
    cta: "Explore Software Services",
    items: [
      "Web and website development",
      "Mobile applications (Android & iOS)",
      "Business management systems & ERP",
      "Inventory & workflow automation",
      "AI and intelligent solutions",
      "Graphic design, branding & digital media",
      "IT consulting and support",
    ],
  },
  {
    id: "hardware" as NavTab,
    title: "Technology Hardware & IT Infrastructure",
    badge: "Division 02",
    icon: Laptop,
    cta: "Explore Hardware Store",
    items: [
      "Computers and laptops",
      "Networking equipment",
      "Peripherals and accessories",
      "Technology procurement",
      "Business and institutional supply",
      "Technical support where operationally available",
    ],
  },
  {
    id: "digital-ethiopia" as NavTab,
    title: "EthioGatewayJobs",
    badge: "Division 03",
    icon: Briefcase,
    cta: "Explore EthioGatewayJobs",
    items: [
      "All-industry job search across Ethiopia",
      "Employer registration & job posting",
      "Candidate profiles and private CVs",
      "Recruitment and application management",
      "Career development tools",
    ],
  },
];

const FEATURED_SERVICES = [
  {
    title: "Websites & Web Applications",
    desc: "Fast, responsive websites, portals, and custom web platforms engineered for Ethiopian businesses.",
    icon: Globe,
  },
  {
    title: "Business Systems & Automation",
    desc: "Inventory, sales, HR, school, and ERP workflows tailored to your actual operations.",
    icon: Workflow,
  },
  {
    title: "AI, Branding & IT Consulting",
    desc: "Practical AI workflows, visual branding, digital media, and technical advisory.",
    icon: Sparkles,
  },
];

const WHY_CHOOSE = [
  {
    title: "Practical Solutions",
    desc: "Technology designed around real operational requirements rather than unnecessary complexity.",
  },
  {
    title: "Complementary Divisions",
    desc: "Software, hardware supply, and talent connectivity under one accountable Ethiopian company.",
  },
  {
    title: "Clear Communication",
    desc: "Transparent scope discussions, structured quotations, and responsive support channels.",
  },
  {
    title: "Customer Support & Accountability",
    desc: "Dedicated customer account tracking, support ticketing, and post-delivery follow-through.",
  },
];

const PROCESS_STEPS = [
  { step: "01", title: "Understand Your Needs" },
  { step: "02", title: "Discuss Requirements & Scope" },
  { step: "03", title: "Propose a Solution" },
  { step: "04", title: "Develop or Deliver" },
  { step: "05", title: "Review & Hand Over" },
  { step: "06", title: "Provide Agreed Support" },
];

export function HomeView({ onTabChange }: HomeViewProps) {
  const [featuredProducts, setFeaturedProducts] = useState<FeaturedProduct[]>(
    [],
  );
  const [loadingProducts, setLoadingProducts] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/products", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && Array.isArray(json?.products)) {
          setFeaturedProducts(json.products.slice(0, 3));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingProducts(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-[calc(100vh-5rem)] flex flex-col">
      {/* A. HERO SECTION */}
      <section className="relative w-full overflow-hidden border-b border-sky-500/15 bg-gradient-to-br from-slate-950 via-faajji-950 to-slate-900 py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(56,189,248,0.18),transparent_45%),radial-gradient(circle_at_bottom_left,rgba(37,99,235,0.16),transparent_45%)]"
        />
        <div className="relative max-w-6xl mx-auto text-center space-y-6">
          <MotionReveal>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-sky-500/10 border border-sky-400/25 text-sky-300 text-xs font-bold uppercase tracking-wider">
              <span>Faajjii Technologies • Innovate • Connect • Grow.</span>
            </div>
          </MotionReveal>

          <MotionReveal delayMs={60}>
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-tight max-w-4xl mx-auto">
              Technology That Turns Ideas Into{" "}
              <span className="text-sky-400">Opportunities.</span>
            </h1>
          </MotionReveal>

          <MotionReveal delayMs={120}>
            <p className="text-sm sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
              From software and digital solutions to technology products and
              employment opportunities, we help people and organizations move
              forward.
            </p>
          </MotionReveal>

          <MotionReveal delayMs={180}>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onTabChange("services")}
                className="btn-metallic px-6 py-3 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider inline-flex items-center gap-2"
              >
                <span>Explore Our Solutions</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onTabChange("contact")}
                className="px-6 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs sm:text-sm font-bold uppercase tracking-wider text-white transition-colors"
              >
                Contact Our Team / Request a Quote
              </button>
            </div>
          </MotionReveal>
        </div>
      </section>

      {/* B. THREE BUSINESS DIVISIONS */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-16 space-y-8">
        <MotionReveal>
          <div className="text-center space-y-2">
            <p className="text-xs font-bold uppercase tracking-widest text-sky-400">
              One Integrated Company
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              Three Complementary Business Divisions
            </h2>
          </div>
        </MotionReveal>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {DIVISIONS.map((div, idx) => {
            const Icon = div.icon;
            return (
              <MotionReveal key={div.id} delayMs={idx * 70}>
                <div className="glass-panel rounded-3xl p-6 border border-white/10 hover:border-sky-400/35 transition-all flex flex-col justify-between h-full">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                        {div.badge}
                      </span>
                      <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-400/20 flex items-center justify-center">
                        <Icon className="w-5 h-5 text-sky-400" />
                      </div>
                    </div>
                    <h3 className="text-lg font-bold text-white mb-4">
                      {div.title}
                    </h3>
                    <ul className="space-y-2 text-xs text-slate-300 mb-6">
                      {div.items.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => onTabChange(div.id)}
                    className="w-full py-2.5 px-4 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-xs font-bold text-sky-200 inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>{div.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </MotionReveal>
            );
          })}
        </div>
      </section>

      {/* C. FEATURED SERVICES */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-sky-400">
              Software Development &amp; Digital Solutions
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
              Featured Digital Services
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onTabChange("services")}
            className="text-xs font-bold text-sky-400 hover:text-sky-300 inline-flex items-center gap-1"
          >
            <span>View All Services</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {FEATURED_SERVICES.map((svc, idx) => {
            const Icon = svc.icon;
            return (
              <MotionReveal key={svc.title} delayMs={idx * 60}>
                <div className="glass-panel rounded-2xl p-6 border border-white/10 space-y-3 h-full flex flex-col justify-between">
                  <div className="space-y-3">
                    <Icon className="w-6 h-6 text-sky-400" />
                    <h3 className="text-base font-bold text-white">
                      {svc.title}
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {svc.desc}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onTabChange("contact")}
                    className="text-xs font-bold text-sky-400 hover:text-sky-300 inline-flex items-center gap-1 pt-2"
                  >
                    <span>Request a Quote</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </MotionReveal>
            );
          })}
        </div>
      </section>

      {/* D. FEATURED HARDWARE PRODUCTS (REAL DATABASE CATALOG) */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-sky-400">
              Technology Hardware &amp; IT Infrastructure
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
              Hardware Store Highlights
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onTabChange("hardware")}
            className="text-xs font-bold text-sky-400 hover:text-sky-300 inline-flex items-center gap-1"
          >
            <span>Open Hardware Store</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {loadingProducts ? (
          <div className="glass-panel rounded-2xl p-8 text-center text-xs text-slate-400">
            Loading active hardware products...
          </div>
        ) : featuredProducts.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center border border-white/10 space-y-3">
            <Cpu className="w-8 h-8 text-sky-400 mx-auto" />
            <p className="text-sm font-semibold text-white">
              Browse Our Hardware &amp; IT Infrastructure Catalog
            </p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Visit the Hardware Store to view available laptops, networking
              equipment, and accessories.
            </p>
            <button
              type="button"
              onClick={() => onTabChange("hardware")}
              className="btn-metallic px-5 py-2 rounded-xl text-xs font-bold uppercase"
            >
              Visit Hardware Store
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredProducts.map((product) => (
              <div
                key={product.id}
                className="glass-panel rounded-2xl p-5 border border-white/10 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="h-36 w-full rounded-xl bg-slate-950/60 border border-white/10 overflow-hidden flex items-center justify-center">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Cpu className="w-8 h-8 text-sky-400/70" />
                    )}
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400 block">
                    {product.category}
                  </span>
                  <h3 className="text-base font-bold text-white">
                    {product.name}
                  </h3>
                  <p className="text-xs text-slate-300 line-clamp-2">
                    {product.description}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-white/10">
                  <span className="text-sm font-extrabold text-emerald-300">
                    {product.priceEtb.toLocaleString()} ETB
                  </span>
                  <button
                    type="button"
                    onClick={() => onTabChange("hardware")}
                    className="text-xs font-bold text-sky-400 hover:text-sky-300"
                  >
                    View in Store →
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* E. ETHIOGATEWAYJOBS FEATURE */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12">
        <MotionReveal>
          <div className="glass-panel rounded-3xl p-6 sm:p-10 border border-emerald-400/20 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
                <Briefcase className="w-4 h-4" />
                EthioGatewayJobs • All-Industry Employment Platform
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                Connecting Talent &amp; Employers Across Every Industry
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Serving all professions, sectors, and skill levels across
                Ethiopia—from engineering and finance to healthcare, education,
                logistics, and skilled trades.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onTabChange("digital-ethiopia")}
                className="btn-metallic px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider"
              >
                Browse Jobs
              </button>
              <Link
                href="/employer"
                className="px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold uppercase tracking-wider text-white inline-flex items-center gap-2"
              >
                <Building2 className="w-4 h-4 text-sky-400" />
                <span>Employer Portal</span>
              </Link>
            </div>
          </div>
        </MotionReveal>
      </section>

      {/* F. WHY CHOOSE & G. HOW WE WORK */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-white/10 space-y-5">
          <h2 className="text-xl font-extrabold text-white">
            Why Choose Faajjii Technologies?
          </h2>
          <div className="space-y-4">
            {WHY_CHOOSE.map((item) => (
              <div key={item.title} className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-white">{item.title}</h3>
                  <p className="text-xs text-slate-300 mt-0.5">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-white/10 space-y-5">
          <h2 className="text-xl font-extrabold text-white">How We Work</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {PROCESS_STEPS.map((p) => (
              <div
                key={p.step}
                className="p-3.5 rounded-2xl bg-slate-950/60 border border-white/10"
              >
                <span className="text-[10px] font-bold text-sky-400">
                  STEP {p.step}
                </span>
                <p className="text-xs font-bold text-white mt-0.5">{p.title}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* H. PROJECTS SHOWCASE (DEMONSTRATION) & I/J. COMMITMENT & ECOSYSTEM */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-panel rounded-2xl p-6 border border-white/10 space-y-2">
          <Layers className="w-5 h-5 text-sky-400" />
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 block">
            Platform Demonstration
          </span>
          <h3 className="text-base font-bold text-white">
            Integrated Multi-Division Architecture
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Our own live platform demonstrates unified customer accounts,
            database-backed hardware commerce, quotation workflows, and
            EthioGatewayJobs recruitment.
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-6 border border-white/10 space-y-2">
          <MessageSquare className="w-5 h-5 text-emerald-400" />
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 block">
            Our Commitment to Customers
          </span>
          <h3 className="text-base font-bold text-white">
            Accountability &amp; Clear Support
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Every order, software inquiry, and support request is tracked with
            transparent status updates and direct communication.
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-6 border border-white/10 space-y-2">
          <Handshake className="w-5 h-5 text-sky-400" />
          <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300 block">
            Partners &amp; Ecosystem
          </span>
          <h3 className="text-base font-bold text-white">
            Open to Institutional Collaboration
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            We welcome collaboration with technology suppliers, educational
            institutions, and employers across Ethiopia.
          </p>
        </div>
      </section>

      {/* K. FINAL CTA */}
      <section className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-14 text-center space-y-5">
        <FaajjiLogo size="md" showText={false} className="mx-auto" />
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
          Ready to Build, Equip, or Hire?
        </h2>
        <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">
          Discuss a software project, browse hardware products, or explore
          opportunities on EthioGatewayJobs.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => onTabChange("contact")}
            className="btn-metallic px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-wider"
          >
            Request a Quote
          </button>
          <button
            type="button"
            onClick={() => onTabChange("hardware")}
            className="px-6 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold uppercase tracking-wider text-white"
          >
            Browse Hardware
          </button>
        </div>
      </section>

      {/* L. STANDARDIZED FOOTER */}
      <Footer onTabChange={onTabChange} />
    </div>
  );
}
