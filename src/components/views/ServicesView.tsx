"use client";

import React, { useState } from "react";
import {
  Globe,
  Smartphone,
  Building2,
  Bot,
  Palette,
  ShieldCheck,
  CheckCircle,
  Send,
  Sparkles,
  ArrowRight,
  AlertCircle,
} from "lucide-react";
import { ErpDemoModal } from "./ErpDemoModal";
import { MotionReveal } from "@/components/ui/MotionReveal";
import {
  SERVICE_CATALOG,
  VALID_SERVICE_TYPES,
  BUDGET_OPTIONS,
  type ServiceTypeOption,
} from "@/lib/inquiries";

const SERVICE_ICONS: Record<string, React.ReactNode> = {
  web: <Globe className="w-6 h-6 text-sky-300" />,
  mobile: <Smartphone className="w-6 h-6 text-blue-300" />,
  erp: <Building2 className="w-6 h-6 text-cyan-300" />,
  ai: <Bot className="w-6 h-6 text-sky-300" />,
  media: <Palette className="w-6 h-6 text-indigo-300" />,
  support: <ShieldCheck className="w-6 h-6 text-emerald-300" />,
};

export function ServicesView() {
  const [quoteSubmitted, setQuoteSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [isErpOpen, setIsErpOpen] = useState(false);
  const [formData, setFormData] = useState<{
    name: string;
    email: string;
    phone: string;
    serviceType: ServiceTypeOption;
    budget: string;
    details: string;
  }>({
    name: "",
    email: "",
    phone: "",
    serviceType: "Business Management System (ERP)",
    budget: "50,000 - 150,000 ETB",
    details: "",
  });

  const businessSystems = [
    {
      title: "Inventory Management",
      desc: "Manage stock, warehouses, barcode tracking, and product movement in real-time.",
      badge: "Supply Chain",
    },
    {
      title: "Sales Management",
      desc: "Manage customer leads, invoices, quotations, orders, and sales commissions.",
      badge: "Commerce",
    },
    {
      title: "Accounting Support Systems",
      desc: "Organize financial records, Ethiopian tax-ready reporting, expense tracking, and cash flow.",
      badge: "Finance",
    },
    {
      title: "HR & Payroll Management",
      desc: "Employee profiles, attendance, leave management, and automated salary processing.",
      badge: "Human Resources",
    },
    {
      title: "School Management System",
      desc: "Academic administration, student registration, grading, tuition fees, and parent portal.",
      badge: "Education",
    },
    {
      title: "Hotel & Hospitality Systems",
      desc: "Room reservations, guest check-in/out, billing, dining, and housekeeping coordination.",
      badge: "Hospitality",
    },
    {
      title: "Custom Enterprise ERP",
      desc: "Complete end-to-end integration connecting all company departments into one dashboard.",
      badge: "Enterprise",
    },
  ];

  const handleSelectServiceForQuote = (serviceType: ServiceTypeOption) => {
    setFormData((prev) => ({ ...prev, serviceType }));
    setQuoteSubmitted(false);
    setSubmitError("");
    const el = document.getElementById("service-inquiry-form");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleQuoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError("");

    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          serviceType: formData.serviceType,
          budget:
            formData.budget === "Flexible / Not sure yet"
              ? null
              : formData.budget,
          details:
            formData.details?.trim() ||
            "Custom system requested via Software Development & Digital Solutions page.",
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to submit inquiry. Please try again.",
        );
      }

      setQuoteSubmitted(true);
      setFormData({
        name: "",
        email: "",
        phone: "",
        serviceType: "Business Management System (ERP)",
        budget: "50,000 - 150,000 ETB",
        details: "",
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-28 md:pb-16">
      {/* Header Banner */}
      <MotionReveal className="text-center max-w-3xl mx-auto mb-12">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-400/20 text-sky-400 text-xs font-semibold uppercase tracking-wider mb-3">
          Division 01 &bull; Software Development &amp; Digital Solutions
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
          Software Development &amp; Digital Solutions
        </h1>
        <p className="mt-3 text-base text-slate-300 leading-relaxed">
          Practical websites, mobile apps, business systems, AI workflows,
          digital media, and consultation-based IT support built for Ethiopian
          organizations.
        </p>
      </MotionReveal>

      {/* 6 Core Service Areas Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
        {SERVICE_CATALOG.map((service, idx) => (
          <MotionReveal key={service.id} delayMs={idx * 60}>
            <div className="h-full glass-panel p-6 rounded-3xl border border-sky-500/20 hover:border-sky-400/45 hover:-translate-y-0.5 transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2 mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-400/25 flex items-center justify-center">
                    {SERVICE_ICONS[service.id]}
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                      service.availability === "Available"
                        ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/30"
                        : "bg-amber-500/15 text-amber-300 border-amber-400/30"
                    }`}
                  >
                    {service.availability}
                  </span>
                </div>

                <span className="text-[10px] font-bold uppercase tracking-widest text-sky-400">
                  Service {service.code}
                </span>
                <h2 className="text-lg font-bold text-white mt-0.5">
                  {service.title}
                </h2>
                <p className="text-xs text-slate-400 mt-1">{service.subtitle}</p>
                <p className="text-[11px] text-sky-300/90 mt-2">
                  For: {service.audience}
                </p>

                <ul className="mt-4 space-y-2 text-xs text-slate-300">
                  {service.items.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-400 mt-1.5 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                {service.note && (
                  <p className="mt-3 text-[11px] text-amber-200/90 bg-amber-500/10 border border-amber-400/20 rounded-xl p-2.5">
                    {service.note}
                  </p>
                )}
              </div>

              <div className="mt-6 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() =>
                    handleSelectServiceForQuote(service.defaultServiceType)
                  }
                  className="w-full py-2.5 px-3 rounded-xl bg-white/5 hover:bg-sky-500/15 border border-white/10 hover:border-sky-400/40 text-xs font-semibold text-sky-300 flex items-center justify-between transition-colors"
                >
                  <span>
                    {service.availability === "By Consultation"
                      ? "Request Consultation"
                      : "Request Quote"}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </MotionReveal>
        ))}
      </div>

      {/* Business Management Systems & Interactive Demo */}
      <MotionReveal className="mb-16">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Business Management Systems
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Modular ERP capabilities customizable for Ethiopian companies.
              Interactive preview uses sample demonstration data.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-3.5 py-1.5 rounded-full bg-sky-500/10 border border-sky-400/30 text-sky-300 text-xs font-semibold">
              7 Modules (Demo Preview)
            </span>
            <button
              type="button"
              onClick={() => setIsErpOpen(true)}
              className="btn-metallic px-4 py-2 rounded-xl text-xs font-extrabold uppercase flex items-center gap-1.5 shadow-lg"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Launch ERP Demo</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {businessSystems.map((item, idx) => (
            <button
              type="button"
              key={idx}
              onClick={() => setIsErpOpen(true)}
              className="text-left glass-panel p-5 rounded-2xl hover:border-sky-400/40 transition-all flex flex-col justify-between cursor-pointer group"
            >
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-semibold text-sky-400 uppercase tracking-wider">
                  {item.badge}
                </span>
                <h3 className="text-base font-bold text-white mt-2.5">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  {item.desc}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-[11px] text-sky-400 font-medium w-full">
                <span>Preview Sample Demo</span>
                <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>
          ))}
        </div>
      </MotionReveal>

      {/* Interactive Project Quote / Inquiry Form */}
      <MotionReveal>
        <div
          id="service-inquiry-form"
          className="glass-panel p-8 sm:p-10 rounded-3xl border border-sky-400/30 max-w-4xl mx-auto shadow-[0_15px_50px_rgba(0,0,0,0.6)] scroll-mt-24"
        >
          <div className="text-center max-w-xl mx-auto mb-6">
            <Sparkles className="w-8 h-8 text-sky-400 mx-auto mb-2" />
            <h2 className="text-2xl font-bold text-white">
              Request a Quote or Consultation
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1.5">
              Share your requirements, timeline, and budget range. Our team
              reviews submissions and contacts you to scope the work. Signed-in
              customers can track inquiry status in My Account.
            </p>
          </div>

          {quoteSubmitted ? (
            <div className="py-10 text-center flex flex-col items-center space-y-3">
              <CheckCircle className="w-14 h-14 text-emerald-400" />
              <h3 className="text-xl font-bold text-white">
                Inquiry Received Successfully
              </h3>
              <p className="text-sm text-slate-300 max-w-md">
                Thank you for contacting Faajji Technologies. Our team will
                review your project details and follow up using your email or
                phone number.
              </p>
              <button
                type="button"
                onClick={() => setQuoteSubmitted(false)}
                className="text-xs font-semibold text-sky-400 hover:text-sky-300 underline"
              >
                Submit another inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleQuoteSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="service-quote-name"
                    className="block text-xs font-semibold text-slate-300 mb-1.5"
                  >
                    Full Name / Organization
                  </label>
                  <input
                    id="service-quote-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    placeholder="e.g., Abebe Bikila"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="w-full glass-input px-3.5 py-2.5 rounded-xl text-xs text-white placeholder-slate-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="service-quote-email"
                    className="block text-xs font-semibold text-slate-300 mb-1.5"
                  >
                    Email Address
                  </label>
                  <input
                    id="service-quote-email"
                    type="email"
                    required
                    maxLength={254}
                    placeholder="company@domain.et"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    className="w-full glass-input px-3.5 py-2.5 rounded-xl text-xs text-white placeholder-slate-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="service-quote-phone"
                    className="block text-xs font-semibold text-slate-300 mb-1.5"
                  >
                    Phone Number
                  </label>
                  <input
                    id="service-quote-phone"
                    type="tel"
                    required
                    minLength={7}
                    maxLength={20}
                    placeholder="+251 911 000 000"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    className="w-full glass-input px-3.5 py-2.5 rounded-xl text-xs text-white placeholder-slate-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="service-quote-type"
                    className="block text-xs font-semibold text-slate-300 mb-1.5"
                  >
                    Service Interested In
                  </label>
                  <select
                    id="service-quote-type"
                    value={formData.serviceType}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        serviceType: e.target.value as ServiceTypeOption,
                      })
                    }
                    className="w-full glass-input px-3.5 py-2.5 rounded-xl text-xs text-white bg-faajji-900"
                  >
                    {VALID_SERVICE_TYPES.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="service-quote-budget"
                    className="block text-xs font-semibold text-slate-300 mb-1.5"
                  >
                    Estimated Budget (ETB)
                  </label>
                  <select
                    id="service-quote-budget"
                    value={formData.budget}
                    onChange={(e) =>
                      setFormData({ ...formData, budget: e.target.value })
                    }
                    className="w-full glass-input px-3.5 py-2.5 rounded-xl text-xs text-white bg-faajji-900"
                  >
                    {BUDGET_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="service-quote-details"
                  className="block text-xs font-semibold text-slate-300 mb-1.5"
                >
                  Project Requirements &amp; Description
                </label>
                <textarea
                  id="service-quote-details"
                  rows={3}
                  maxLength={2000}
                  placeholder="Describe your organization, goals, and key features..."
                  value={formData.details}
                  onChange={(e) =>
                    setFormData({ ...formData, details: e.target.value })
                  }
                  className="w-full glass-input px-3.5 py-2.5 rounded-xl text-xs text-white placeholder-slate-500"
                />
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full btn-metallic py-3 rounded-xl text-xs uppercase tracking-wider font-extrabold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
                <span>
                  {isSubmitting
                    ? "Submitting..."
                    : "Submit Request For Proposal"}
                </span>
              </button>
            </form>
          )}
        </div>
      </MotionReveal>

      {/* Interactive ERP Demo System */}
      <ErpDemoModal isOpen={isErpOpen} onClose={() => setIsErpOpen(false)} />
    </div>
  );
}
