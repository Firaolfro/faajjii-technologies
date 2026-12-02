"use client";

import React, { useState } from "react";
import { NavTab } from "@/components/navigation/BottomNav";
import {
  MapPin,
  Mail,
  Clock,
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Building2,
  Cpu,
  Monitor,
} from "lucide-react";

interface ContactViewProps {
  onTabChange?: (tab: NavTab) => void;
}

const SERVICE_OPTIONS = [
  "Business Management System (ERP)",
  "Custom Corporate Website",
  "Mobile App (Android/iOS)",
  "AI Workflow & Chatbot",
  "School / Hotel Management",
  "Hardware Bulk Procurement",
  "Web Development",
  "Mobile App Development",
  "Network Setup & IT Infrastructure",
  "ERP & Business Software",
  "CCTV & Security Systems",
  "IT Consulting",
  "Other",
];

const BUDGET_OPTIONS = [
  "Flexible / Not sure yet",
  "Under 50,000 ETB",
  "50,000 - 150,000 ETB",
  "150,000 - 500,000 ETB",
  "500,000+ ETB",
];

export function ContactView({ onTabChange }: ContactViewProps) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    serviceType: "Business Management System (ERP)",
    budget: "Flexible / Not sure yet",
    details: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [validationErrors, setValidationErrors] = useState<{ [key: string]: string }>({});

  const validate = () => {
    const errors: { [key: string]: string } = {};
    const cleanName = formData.name.trim();
    const cleanEmail = formData.email.trim();
    const cleanPhone = formData.phone.trim();
    const cleanDetails = formData.details.trim();

    if (!cleanName || cleanName.length < 2) {
      errors.name = "Full name must be at least 2 characters.";
    } else if (cleanName.length > 100) {
      errors.name = "Full name cannot exceed 100 characters.";
    }

    if (!cleanEmail) {
      errors.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      errors.email = "Please enter a valid email address.";
    } else if (cleanEmail.length > 254) {
      errors.email = "Email address is too long.";
    }

    if (!cleanPhone) {
      errors.phone = "Phone number is required.";
    } else if (!/^[0-9+\-()\s]{7,20}$/.test(cleanPhone)) {
      errors.phone = "Please enter a valid phone number (7-20 digits).";
    }

    if (!cleanDetails) {
      errors.details = "Please provide details about your inquiry.";
    } else if (cleanDetails.length > 2000) {
      errors.details = "Message details cannot exceed 2000 characters.";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          email: formData.email.trim().toLowerCase(),
          phone: formData.phone.trim(),
          serviceType: formData.serviceType,
          budget: formData.budget === "Flexible / Not sure yet" ? null : formData.budget,
          details: formData.details.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to submit inquiry. Please try again.");
      }

      setSubmitSuccess(true);
      setFormData({
        name: "",
        email: "",
        phone: "",
        serviceType: "Business Management System (ERP)",
        budget: "Flexible / Not sure yet",
        details: "",
      });
      setValidationErrors({});
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "An unexpected error occurred. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-28 md:pb-16">
      {/* Page Heading */}
      <div className="text-center max-w-3xl mx-auto mb-12">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mb-3">
          Contact Faajji Technologies
        </h1>
        <p className="text-sm sm:text-base text-slate-300">
          Have a question about our enterprise software, AI systems, hardware procurement, or career opportunities? Reach out to our team directly.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Contact Information & Divisions */}
        <div className="lg:col-span-5 space-y-6">
          {/* Main Info Card */}
          <div className="rounded-2xl border border-sky-500/20 bg-white/5 backdrop-blur-md p-6 sm:p-8 space-y-6">
            <h2 className="text-xl font-bold text-white tracking-tight border-b border-sky-500/15 pb-4">
              Get in Touch
            </h2>

            <div className="space-y-4">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center shrink-0 text-sky-400">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Headquarters</h3>
                  <p className="text-sm text-slate-300">Addis Ababa, Ethiopia</p>
                  <p className="text-xs text-slate-400">Serving clients nationwide</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center shrink-0 text-sky-400">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Business Hours</h3>
                  <p className="text-sm text-slate-300">Monday – Saturday: 8:30 AM – 5:30 PM (EAT)</p>
                  <p className="text-xs text-slate-400">Online inquiries accepted 24/7</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center shrink-0 text-sky-400">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Direct Response</h3>
                  <p className="text-sm text-slate-300">Submitted via official inquiry portal</p>
                  <p className="text-xs text-slate-400">Response within 24 business hours</p>
                </div>
              </div>
            </div>
          </div>

          {/* Business Divisions Card */}
          <div className="rounded-2xl border border-sky-500/20 bg-white/5 backdrop-blur-md p-6 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-sky-400">
              Inquiry Categories
            </h3>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => onTabChange?.("services")}
                className="w-full flex items-center justify-between text-left text-sm text-slate-300 hover:text-white transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <Cpu className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>Custom Software & AI Automations</span>
                </div>
                <span className="text-xs text-sky-400 opacity-0 group-hover:opacity-100 transition-opacity">Explore →</span>
              </button>

              <button
                type="button"
                onClick={() => onTabChange?.("hardware")}
                className="w-full flex items-center justify-between text-left text-sm text-slate-300 hover:text-white transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <Monitor className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>Hardware Sourcing & Bulk Tech Orders</span>
                </div>
                <span className="text-xs text-sky-400 opacity-0 group-hover:opacity-100 transition-opacity">Catalog →</span>
              </button>

              <button
                type="button"
                onClick={() => onTabChange?.("services")}
                className="w-full flex items-center justify-between text-left text-sm text-slate-300 hover:text-white transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <Building2 className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>School & Enterprise System Implementations</span>
                </div>
                <span className="text-xs text-sky-400 opacity-0 group-hover:opacity-100 transition-opacity">Solutions →</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Functional Inquiry Form */}
        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-sky-500/20 bg-white/5 backdrop-blur-md p-6 sm:p-8">
            <h2 className="text-xl font-bold text-white mb-2">Send an Inquiry</h2>
            <p className="text-sm text-slate-300 mb-6">
              Complete the form below and our team will review your requirements.
            </p>

            {/* Success Banner */}
            {submitSuccess && (
              <div className="mb-6 p-4 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 flex items-start gap-3 animate-in fade-in">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-semibold text-white">Inquiry Submitted Successfully!</p>
                  <p className="text-emerald-300/90 mt-0.5">
                    Thank you for reaching out. Our team has received your message and will contact you via phone or email shortly.
                  </p>
                  <button
                    onClick={() => setSubmitSuccess(false)}
                    className="mt-3 text-xs font-semibold text-emerald-400 hover:text-emerald-300 underline"
                  >
                    Submit another inquiry
                  </button>
                </div>
              </div>
            )}

            {/* Error Banner */}
            {errorMessage && (
              <div className="mb-6 p-4 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-200 flex items-start gap-3 animate-in fade-in">
                <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-semibold text-white">Submission Error</p>
                  <p className="text-rose-300/90 mt-0.5">{errorMessage}</p>
                </div>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Full Name */}
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                    Full Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => {
                      setFormData({ ...formData, name: e.target.value });
                      if (validationErrors.name) {
                        setValidationErrors({ ...validationErrors, name: "" });
                      }
                    }}
                    placeholder="e.g. Abebe Kebede"
                    className={`w-full px-4 py-3 rounded-xl bg-faajji-950/80 border text-white placeholder-slate-500 text-sm focus:outline-none transition-colors ${
                      validationErrors.name
                        ? "border-rose-500 focus:border-rose-400"
                        : "border-sky-500/25 focus:border-sky-400"
                    }`}
                  />
                  {validationErrors.name && (
                    <p className="mt-1 text-xs text-rose-400">{validationErrors.name}</p>
                  )}
                </div>

                {/* Email Address */}
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                    Email Address <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => {
                      setFormData({ ...formData, email: e.target.value });
                      if (validationErrors.email) {
                        setValidationErrors({ ...validationErrors, email: "" });
                      }
                    }}
                    placeholder="e.g. abebe@company.et"
                    className={`w-full px-4 py-3 rounded-xl bg-faajji-950/80 border text-white placeholder-slate-500 text-sm focus:outline-none transition-colors ${
                      validationErrors.email
                        ? "border-rose-500 focus:border-rose-400"
                        : "border-sky-500/25 focus:border-sky-400"
                    }`}
                  />
                  {validationErrors.email && (
                    <p className="mt-1 text-xs text-rose-400">{validationErrors.email}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Phone Number */}
                <div>
                  <label htmlFor="contact-phone" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                    Phone Number <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="contact-phone"
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => {
                      setFormData({ ...formData, phone: e.target.value });
                      if (validationErrors.phone) {
                        setValidationErrors({ ...validationErrors, phone: "" });
                      }
                    }}
                    placeholder="e.g. +251 91 123 4567"
                    className={`w-full px-4 py-3 rounded-xl bg-faajji-950/80 border text-white placeholder-slate-500 text-sm focus:outline-none transition-colors ${
                      validationErrors.phone
                        ? "border-rose-500 focus:border-rose-400"
                        : "border-sky-500/25 focus:border-sky-400"
                    }`}
                  />
                  {validationErrors.phone && (
                    <p className="mt-1 text-xs text-rose-400">{validationErrors.phone}</p>
                  )}
                </div>

                {/* Service Category */}
                <div>
                  <label htmlFor="contact-service" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                    Inquiry Type <span className="text-rose-400">*</span>
                  </label>
                  <select
                    id="contact-service"
                    value={formData.serviceType}
                    onChange={(e) => setFormData({ ...formData, serviceType: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-faajji-950/80 border border-sky-500/25 text-white text-sm focus:outline-none focus:border-sky-400 transition-colors"
                  >
                    {SERVICE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt} className="bg-faajji-950 text-white">
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Budget Range */}
              <div>
                <label htmlFor="contact-budget" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Estimated Budget (Optional)
                </label>
                <select
                  id="contact-budget"
                  value={formData.budget}
                  onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl bg-faajji-950/80 border border-sky-500/25 text-white text-sm focus:outline-none focus:border-sky-400 transition-colors"
                >
                  {BUDGET_OPTIONS.map((opt) => (
                    <option key={opt} value={opt} className="bg-faajji-950 text-white">
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {/* Details */}
              <div>
                <label htmlFor="contact-details" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Message / Project Details <span className="text-rose-400">*</span>
                </label>
                <textarea
                  id="contact-details"
                  required
                  rows={4}
                  value={formData.details}
                  onChange={(e) => {
                    setFormData({ ...formData, details: e.target.value });
                    if (validationErrors.details) {
                      setValidationErrors({ ...validationErrors, details: "" });
                    }
                  }}
                  placeholder="Describe your requirements, project goals, timeline, or hardware specifications..."
                  className={`w-full px-4 py-3 rounded-xl bg-faajji-950/80 border text-white placeholder-slate-500 text-sm focus:outline-none transition-colors ${
                    validationErrors.details
                      ? "border-rose-500 focus:border-rose-400"
                      : "border-sky-500/25 focus:border-sky-400"
                  }`}
                />
                {validationErrors.details && (
                  <p className="mt-1 text-xs text-rose-400">{validationErrors.details}</p>
                )}
                <p className="mt-1 text-right text-[11px] text-slate-500">
                  {formData.details.length} / 2000
                </p>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 hover:from-sky-300 hover:to-blue-400 text-slate-950 font-bold text-sm tracking-wide transition-all shadow-lg shadow-sky-500/20 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.99]"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Submitting Inquiry...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Submit Inquiry</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
