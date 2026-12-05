"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  User,
  Mail,
  LogOut,
  PackageCheck,
  MessageSquare,
  Briefcase,
  AlertTriangle,
  ArrowLeft,
  CreditCard,
  FileText,
  LifeBuoy,
} from "lucide-react";
import type { StoreOrder, ServiceInquiry, JobApplication } from "@/lib/types";
import type { CustomerProfile } from "@/lib/customer-auth";
import CandidateProfilePanel from "@/components/account/CandidateProfilePanel";
import SupportPanel from "@/components/account/SupportPanel";
import CustomerPaymentsPanel from "@/components/account/CustomerPaymentsPanel";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";

interface AccountClientProps {
  user: {
    id: string;
    email: string;
    fullName: string | null;
  };
  profile: CustomerProfile | null;
  profileMigrationPending: boolean;
  recordsMigrationPending: boolean;
  orders: StoreOrder[];
  inquiries: ServiceInquiry[];
  applications: JobApplication[];
}

export default function AccountClient({
  user,
  profile,
  profileMigrationPending,
  recordsMigrationPending,
  orders,
  inquiries,
  applications,
}: AccountClientProps) {
  const [activeTab, setActiveTab] = useState<
    "orders" | "inquiries" | "applications" | "candidate" | "payments" | "support"
  >("orders");
  const [expandedInquiryIds, setExpandedInquiryIds] = useState<Set<string>>(
    new Set(),
  );

  const toggleInquiryDetails = (id: string) => {
    setExpandedInquiryIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="min-h-screen bg-tech-gradient text-slate-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-20">
        <Breadcrumbs items={[{ label: "Customer Account" }]} />
        {/* Top bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-sky-400 hover:text-sky-300 mb-3"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Faajji Technologies</span>
            </Link>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              My Account
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Manage your Faajji Technologies profile and track your activity.
            </p>
          </div>

          <form action="/logout?next=/login" method="POST">
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-400/25 text-xs text-red-300 font-semibold flex items-center gap-2 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </form>
        </div>

        {/* Migration pending banner */}
        {(profileMigrationPending || recordsMigrationPending) && (
          <div
            role="status"
            className="mb-6 p-4 rounded-2xl bg-amber-500/10 border border-amber-400/30 flex items-start gap-3 text-xs text-amber-200"
          >
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-white">
                Customer profile and history sync awaiting database migration
              </p>
              <p className="mt-1 text-amber-200/90">
                Your authentication session is verified, but the database tables
                for customer profiles and account-linked orders/inquiries have
                not yet been deployed. Guest checkout and public inquiry forms
                remain unaffected.
              </p>
            </div>
          </div>
        )}

        {/* Profile Summary Card */}
        <div className="glass-panel rounded-3xl border border-sky-500/20 p-6 mb-8 grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-300 shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Full Name
              </span>
              <p className="text-sm font-semibold text-white mt-0.5">
                {profile?.fullName || user.fullName || "Customer"}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-300 shrink-0">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Verified Email
              </span>
              <p className="text-sm font-semibold text-white mt-0.5 break-all">
                {profile?.email || user.email}
              </p>
            </div>
          </div>

          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Account Status
            </span>
            <p className="text-sm font-semibold text-emerald-300 mt-0.5">
              Verified Customer
            </p>
          </div>
        </div>

        {/* Activity Tabs */}
        <div className="glass-panel p-2 rounded-2xl border border-sky-500/20 mb-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("orders")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              activeTab === "orders"
                ? "bg-sky-500 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <PackageCheck className="w-4 h-4" />
            <span>Hardware Orders ({orders.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("inquiries")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              activeTab === "inquiries"
                ? "bg-sky-500 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Software Inquiries ({inquiries.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("applications")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              activeTab === "applications"
                ? "bg-sky-500 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Briefcase className="w-4 h-4" />
            <span>Job Applications ({applications.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("candidate")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              activeTab === "candidate"
                ? "bg-sky-500 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Candidate Profile & CV</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("payments")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              activeTab === "payments"
                ? "bg-sky-500 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>Payments</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("support")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              activeTab === "support"
                ? "bg-sky-500 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <LifeBuoy className="w-4 h-4" />
            <span>Support</span>
          </button>
        </div>

        {/* Tab Contents */}
        {activeTab === "orders" && (
          <div className="glass-panel rounded-3xl border border-sky-500/20 p-6">
            {orders.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <p className="text-sm text-slate-300">
                  No hardware orders are linked to your account yet.
                </p>
                <Link
                  href="/?tab=hardware"
                  className="inline-flex btn-metallic px-5 py-2 rounded-xl text-xs uppercase font-bold"
                >
                  Browse Hardware Store
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="p-4 rounded-2xl bg-white/5 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-xs font-mono font-bold text-sky-400">
                        {order.orderNumber}
                      </p>
                      <p className="text-xs text-slate-300 mt-1">
                        {order.deliverySubcity} &bull; {order.createdAt}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-sm font-bold text-white">
                        {order.totalAmount.toLocaleString()} ETB
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-sky-500/15 border border-sky-400/30 text-[11px] font-semibold text-sky-300">
                        {order.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "inquiries" && (
          <div className="glass-panel rounded-3xl border border-sky-500/20 p-6">
            {inquiries.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <p className="text-sm text-slate-300">
                  No software or service inquiries are linked to your account yet.
                </p>
                <Link
                  href="/?tab=services"
                  className="inline-flex btn-metallic px-5 py-2 rounded-xl text-xs uppercase font-bold"
                >
                  Explore Software & Services
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {inquiries.map((inq) => {
                  const isLong = inq.details.length > 180;
                  const isExpanded = expandedInquiryIds.has(inq.id);
                  const shownDetails =
                    isLong && !isExpanded
                      ? `${inq.details.slice(0, 180)}...`
                      : inq.details;

                  return (
                    <div
                      key={inq.id}
                      className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2.5"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-white">
                            {inq.serviceType}
                          </p>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {inq.createdAt}
                            {inq.budget ? ` • Budget: ${inq.budget}` : ""}
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-sky-500/15 border border-sky-400/30 text-[11px] font-semibold text-sky-300 self-start sm:self-auto">
                          {inq.status}
                        </span>
                      </div>

                      {inq.details && (
                        <div className="text-xs text-slate-300 leading-relaxed bg-faajji-950/60 rounded-xl p-3 border border-white/5">
                          <p>{shownDetails}</p>
                          {isLong && (
                            <button
                              type="button"
                              onClick={() => toggleInquiryDetails(inq.id)}
                              className="mt-1.5 text-[11px] font-semibold text-sky-400 hover:text-sky-300"
                            >
                              {isExpanded ? "Show less" : "Read full details"}
                            </button>
                          )}
                        </div>
                      )}

                      {(inq.proposalSummary ||
                        (inq.quotedAmountEtb !== null &&
                          inq.quotedAmountEtb !== undefined)) && (
                        <div className="rounded-xl bg-sky-500/10 border border-sky-400/25 p-3.5 space-y-1.5 transition-all">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                              Proposal &amp; Quotation
                            </span>
                            {inq.quotedAmountEtb !== null &&
                              inq.quotedAmountEtb !== undefined && (
                                <span className="text-xs font-extrabold text-white bg-sky-500/20 border border-sky-400/30 px-2.5 py-0.5 rounded-full">
                                  {inq.quotedAmountEtb.toLocaleString()} ETB
                                </span>
                              )}
                          </div>
                          {inq.proposalSummary && (
                            <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">
                              {inq.proposalSummary}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === "applications" && (
          <div className="glass-panel rounded-3xl border border-sky-500/20 p-6">
            {applications.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <p className="text-sm text-slate-300">
                  No job applications are linked to your account yet.
                </p>
                <Link
                  href="/?tab=digital-ethiopia"
                  className="inline-flex btn-metallic px-5 py-2 rounded-xl text-xs uppercase font-bold"
                >
                  Browse EthioGatewayJobs
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {applications.map((app) => (
                  <div
                    key={app.id}
                    className="p-4 rounded-2xl bg-white/5 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-white">
                        {app.jobTitle}
                      </p>
                      <p className="text-xs text-slate-300 mt-0.5">
                        {app.company} &bull; {app.createdAt}
                        {app.cvFilename ? ` • CV: ${app.cvFilename}` : ""}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-sky-500/15 border border-sky-400/30 text-[11px] font-semibold text-sky-300 self-start sm:self-auto">
                      {app.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "candidate" && <CandidateProfilePanel />}

        {activeTab === "payments" && <CustomerPaymentsPanel />}

        {activeTab === "support" && (
          <SupportPanel
            defaultName={profile?.fullName || user.fullName || ""}
            defaultEmail={user.email}
          />
        )}
      </div>
    </div>
  );
}
