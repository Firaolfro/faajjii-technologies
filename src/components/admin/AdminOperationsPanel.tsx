"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  Briefcase,
  CreditCard,
  LifeBuoy,
  Loader2,
  MessageSquare,
  PackageCheck,
  RefreshCw,
} from "lucide-react";
import { MotionReveal } from "@/components/ui/MotionReveal";

interface ReportsPayload {
  chapaConfigured: boolean;
  hardware: {
    totalOrders: number;
    recognizedRevenueEtb: number;
    statusCounts: Record<string, number>;
  };
  software: {
    totalInquiries: number;
    quotedPipelineEtb: number;
    statusCounts: Record<string, number>;
  };
  jobsMarketplace: {
    totalEmployers: number;
    verifiedEmployers: number;
    totalJobs: number;
    publishedJobs: number;
    totalApplications: number;
  };
  support: {
    totalTickets: number;
    openTickets: number;
    resolvedTickets: number;
    statusCounts: Record<string, number>;
  };
  payments: {
    totalTransactions: number;
    confirmedEtb: number;
    pendingEtb: number;
    statusCounts: Record<string, number>;
    recent: Array<{
      id: string;
      division: string;
      provider: string;
      txRef: string;
      amountEtb: number;
      status: string;
      customerName: string;
      createdAt: string;
    }>;
  };
}

export default function AdminOperationsPanel() {
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [data, setData] = useState<ReportsPayload | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams();
      if (fromDate) params.set("from", fromDate);
      if (toDate) params.set("to", toDate);
      const res = await fetch(`/api/admin/reports?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to load operational reports.");
      }
      setData(json);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Failed to load operational reports.",
      );
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-sky-400" />
            <span>Consolidated Operations &amp; Reporting</span>
          </h2>
          <p className="text-xs text-slate-400">
            Live metrics across Hardware, Software Solutions, EthioGatewayJobs,
            Payments, and Support.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            aria-label="From date"
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-white/10 text-xs text-white"
          />
          <span className="text-xs text-slate-400">to</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            aria-label="To date"
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-white/10 text-xs text-white"
          />
          <button
            type="button"
            onClick={loadReports}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {errorMsg}
        </div>
      )}

      {loading || !data ? (
        <div className="glass-panel rounded-3xl p-12 text-center border border-white/10">
          <Loader2 className="w-8 h-8 text-sky-400 animate-spin mx-auto mb-3" />
          <p className="text-xs text-slate-400">
            Compiling operational reports...
          </p>
        </div>
      ) : (
        <>
          {/* KPI Summary Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <MotionReveal delayMs={0}>
              <div className="glass-panel rounded-2xl p-4 border border-white/10">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                  <span>Hardware Revenue</span>
                  <PackageCheck className="w-4 h-4 text-emerald-400" />
                </div>
                <p className="text-xl font-extrabold text-white">
                  {data.hardware.recognizedRevenueEtb.toLocaleString()} ETB
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {data.hardware.totalOrders} orders (excl. cancelled)
                </p>
              </div>
            </MotionReveal>

            <MotionReveal delayMs={60}>
              <div className="glass-panel rounded-2xl p-4 border border-white/10">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                  <span>Quoted Pipeline</span>
                  <MessageSquare className="w-4 h-4 text-sky-400" />
                </div>
                <p className="text-xl font-extrabold text-white">
                  {data.software.quotedPipelineEtb.toLocaleString()} ETB
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {data.software.totalInquiries} software inquiries
                </p>
              </div>
            </MotionReveal>

            <MotionReveal delayMs={120}>
              <div className="glass-panel rounded-2xl p-4 border border-white/10">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                  <span>EthioGatewayJobs</span>
                  <Briefcase className="w-4 h-4 text-amber-400" />
                </div>
                <p className="text-xl font-extrabold text-white">
                  {data.jobsMarketplace.publishedJobs} /{" "}
                  {data.jobsMarketplace.totalJobs}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {data.jobsMarketplace.totalEmployers} employers •{" "}
                  {data.jobsMarketplace.totalApplications} apps
                </p>
              </div>
            </MotionReveal>

            <MotionReveal delayMs={180}>
              <div className="glass-panel rounded-2xl p-4 border border-white/10">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                  <span>Confirmed Payments</span>
                  <CreditCard className="w-4 h-4 text-emerald-400" />
                </div>
                <p className="text-xl font-extrabold text-emerald-300">
                  {data.payments.confirmedEtb.toLocaleString()} ETB
                </p>
                <p className="text-[11px] text-amber-300 mt-1">
                  Pending: {data.payments.pendingEtb.toLocaleString()} ETB
                </p>
              </div>
            </MotionReveal>

            <MotionReveal delayMs={240}>
              <div className="glass-panel rounded-2xl p-4 border border-white/10">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                  <span>Support Tickets</span>
                  <LifeBuoy className="w-4 h-4 text-rose-400" />
                </div>
                <p className="text-xl font-extrabold text-white">
                  {data.support.openTickets} Open
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {data.support.resolvedTickets} resolved /{" "}
                  {data.support.totalTickets} total
                </p>
              </div>
            </MotionReveal>
          </div>

          {/* Status Breakdowns */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="glass-panel rounded-3xl p-5 border border-white/10 space-y-3">
              <h3 className="text-sm font-bold text-white">
                Hardware Order Statuses
              </h3>
              {Object.keys(data.hardware.statusCounts).length === 0 ? (
                <p className="text-xs text-slate-400">No orders in range.</p>
              ) : (
                <div className="space-y-2">
                  {Object.entries(data.hardware.statusCounts).map(
                    ([status, count]) => (
                      <div key={status} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-300">{status}</span>
                          <span className="font-bold text-white">{count}</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-sky-400 rounded-full transition-all"
                            style={{
                              width: `${Math.min(100, (count / Math.max(1, data.hardware.totalOrders)) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    ),
                  )}
                </div>
              )}
            </div>

            <div className="glass-panel rounded-3xl p-5 border border-white/10 space-y-3">
              <h3 className="text-sm font-bold text-white">
                Software Inquiry Pipeline
              </h3>
              {Object.keys(data.software.statusCounts).length === 0 ? (
                <p className="text-xs text-slate-400">No inquiries in range.</p>
              ) : (
                <div className="space-y-2">
                  {Object.entries(data.software.statusCounts).map(
                    ([status, count]) => (
                      <div key={status} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-300">{status}</span>
                          <span className="font-bold text-white">{count}</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-emerald-400 rounded-full transition-all"
                            style={{
                              width: `${Math.min(100, (count / Math.max(1, data.software.totalInquiries)) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    ),
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Recent Payments Table */}
          <div className="glass-panel rounded-3xl p-5 border border-white/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white">
                Recent Payment Activity
              </h3>
              <span className="text-[11px] text-slate-400">
                Chapa Gateway:{" "}
                {data.chapaConfigured ? "Configured" : "Pending CHAPA_SECRET_KEY"}
              </span>
            </div>

            {data.payments.recent.length === 0 ? (
              <p className="text-xs text-slate-400">
                No payment records found in this date range.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-slate-400 border-b border-white/10">
                      <th className="py-2 pr-4">Tx Ref</th>
                      <th className="py-2 pr-4">Customer</th>
                      <th className="py-2 pr-4">Provider</th>
                      <th className="py-2 pr-4">Amount</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {data.payments.recent.map((p) => (
                      <tr key={p.id} className="text-slate-200">
                        <td className="py-2.5 pr-4 font-mono">{p.txRef}</td>
                        <td className="py-2.5 pr-4">
                          {p.customerName || "Guest"}
                        </td>
                        <td className="py-2.5 pr-4 capitalize">
                          {p.provider.replace(/_/g, " ")}
                        </td>
                        <td className="py-2.5 pr-4 font-bold text-emerald-300">
                          {p.amountEtb.toLocaleString()} ETB
                        </td>
                        <td className="py-2.5 pr-4 uppercase">{p.status}</td>
                        <td className="py-2.5 text-slate-400">
                          {new Date(p.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
