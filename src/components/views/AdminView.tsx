"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  TrendingUp,
  PackageCheck,
  MessageSquare,
  Users,
  Search,
  Phone,
  Mail,
  CreditCard,
  MapPin,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  LogOut,
} from "lucide-react";
import {
  StoreOrder,
  AdminServiceInquiry,
  JobApplication,
} from "@/lib/types";
import { AdminProductsPanel } from "@/components/admin/AdminProductsPanel";
import AdminJobsPanel from "@/components/admin/AdminJobsPanel";
import AdminOperationsPanel from "@/components/admin/AdminOperationsPanel";
import AdminSupportPanel from "@/components/admin/AdminSupportPanel";
import { AdminInquiryModal } from "@/components/admin/AdminInquiryModal";

type TabType =
  | "orders"
  | "inquiries"
  | "applications"
  | "products"
  | "jobs"
  | "operations"
  | "support";
type StatusTable = "orders" | "inquiries" | "job_applications";

interface DashboardMeta {
  totalCount: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
  grossRevenue: number;
  pendingOrderCount: number;
  totalOrders: number;
  newInquiryCount: number;
  totalInquiries: number;
  totalApplications: number;
}

interface AdminDataResponse {
  orders: StoreOrder[];
  inquiries: AdminServiceInquiry[];
  applications: JobApplication[];
  records: (StoreOrder | AdminServiceInquiry | JobApplication)[];
  meta: DashboardMeta;
  error?: string;
}

const INITIAL_META: DashboardMeta = {
  totalCount: 0,
  totalPages: 1,
  currentPage: 1,
  pageSize: 20,
  grossRevenue: 0,
  pendingOrderCount: 0,
  totalOrders: 0,
  newInquiryCount: 0,
  totalInquiries: 0,
  totalApplications: 0,
};

const PAGE_SIZE = 20;

export default function AdminView() {
  const [activeTab, setActiveTab] = useState<TabType>("orders");

  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [inquiries, setInquiries] = useState<AdminServiceInquiry[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [selectedInquiry, setSelectedInquiry] =
    useState<AdminServiceInquiry | null>(null);

  const [meta, setMeta] = useState<DashboardMeta>(INITIAL_META);

  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [statusUpdateError, setStatusUpdateError] = useState<string | null>(
    null,
  );

  const [updatingIds, setUpdatingIds] = useState<Set<string>>(new Set());
  const [refreshKey, setRefreshKey] = useState(0);

  const abortControllerRef = useRef<AbortController | null>(null);

  // Debounce search input to avoid unnecessary API requests.
  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
    }, 350);

    return () => window.clearTimeout(timeout);
  }, [searchTerm]);

  // Load records and dashboard statistics from the server.
  const fetchData = useCallback(async () => {
    abortControllerRef.current?.abort();

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setSyncError(null);

    try {
      const params = new URLSearchParams({
        tab: activeTab,
        page: String(page),
        search: debouncedSearch,
      });

      const response = await fetch(`/api/admin/data?${params.toString()}`, {
        method: "GET",
        cache: "no-store",
        signal: controller.signal,
      });

      const result = (await response.json()) as AdminDataResponse;

      if (!response.ok) {
        throw new Error(result.error || "Failed to load dashboard data.");
      }

      setOrders(result.orders ?? []);
      setInquiries(result.inquiries ?? []);
      setApplications(result.applications ?? []);
      setMeta(result.meta ?? INITIAL_META);
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return;
      }

      console.error("Admin dashboard loading error:", error);

      setSyncError(
        error instanceof Error
          ? error.message
          : "Unable to load dashboard data. Please try again.",
      );
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setIsLoading(false);
      }
    }
  }, [activeTab, page, debouncedSearch]);

  useEffect(() => {
    void fetchData();

    return () => {
      abortControllerRef.current?.abort();
    };
  }, [fetchData, refreshKey]);

  // Manually refresh the active dashboard tab.
  const refreshData = () => {
    setRefreshKey((previous) => previous + 1);
  };

  // Change the active tab and reset pagination.
  const changeTab = (tab: TabType) => {
    setActiveTab(tab);
    setPage(1);
    setStatusUpdateError(null);
    setSearchTerm("");
    setDebouncedSearch("");
  };

  // Update a record through the protected server API.
  const updateStatus = async (
    table: StatusTable,
    id: string,
    status: string,
  ) => {
    const key = `${table}:${id}`;

    setUpdatingIds((previous) => {
      const next = new Set(previous);
      next.add(key);
      return next;
    });

    setStatusUpdateError(null);

    try {
      const response = await fetch("/api/admin/status", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ table, id, status }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.error || "Failed to update status.");
      }

      // Reload the current tab so the server remains the source of truth.
      setRefreshKey((previous) => previous + 1);
    } catch (error) {
      console.error("Admin status update error:", error);

      setStatusUpdateError(
        error instanceof Error
          ? error.message
          : "Failed to update status. Please try again or contact support.",
      );
    } finally {
      setUpdatingIds((previous) => {
        const next = new Set(previous);
        next.delete(key);
        return next;
      });
    }
  };

  const totalPages = Math.max(1, meta.totalPages || 1);

  const formatCurrency = (amount: number) =>
    Number(amount || 0).toLocaleString();

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-28 md:pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-400/25 text-blue-300 text-xs font-semibold uppercase tracking-wider mb-2">
            Faajji Technologies &bull; Executive Operations Portal
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            Central Management Dashboard
          </h1>

          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Real-time tracking of hardware sales, corporate software inquiries,
            and EthioGateway applicant pipeline.
          </p>
        </div>

        {/* Dashboard actions */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={refreshData}
            disabled={isLoading}
            className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-sky-300 font-semibold flex items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`}
            />
            <span>{isLoading ? "Syncing..." : "Sync Data"}</span>
          </button>

          <form action="/logout" method="POST">
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-400/25 text-xs text-red-300 font-semibold flex items-center gap-2 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </form>
        </div>
      </div>

      {/* Dashboard loading error */}
      {syncError && (
        <div
          role="alert"
          className="mb-6 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300"
        >
          {syncError}
          <button
            type="button"
            onClick={refreshData}
            className="ml-3 underline font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* Status update error */}
      {statusUpdateError && (
        <div
          role="alert"
          className="mb-6 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300"
        >
          {statusUpdateError}
        </div>
      )}

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        <div className="glass-panel p-5 rounded-3xl border border-sky-500/20 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Gross Orders (ETB)
            </span>

            <h3 className="text-2xl font-black text-white mt-1">
              {formatCurrency(meta.grossRevenue)}{" "}
              <span className="text-xs font-semibold text-sky-400">ETB</span>
            </h3>

            <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1 mt-1">
              <TrendingUp className="w-3 h-3" />
              Recorded sales activity
            </span>
          </div>

          <div className="w-12 h-12 rounded-2xl bg-sky-500/20 text-sky-300 flex items-center justify-center">
            <CreditCard className="w-6 h-6" />
          </div>
        </div>

        <div className="glass-panel p-5 rounded-3xl border border-sky-500/20 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Hardware Orders
            </span>

            <h3 className="text-2xl font-black text-white mt-1">
              {meta.totalOrders}
            </h3>

            <span className="text-[10px] text-sky-300 font-semibold mt-1 block">
              {meta.pendingOrderCount} pending delivery
            </span>
          </div>

          <div className="w-12 h-12 rounded-2xl bg-blue-500/20 text-blue-300 flex items-center justify-center">
            <PackageCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="glass-panel p-5 rounded-3xl border border-sky-500/20 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Corporate Inquiries
            </span>

            <h3 className="text-2xl font-black text-white mt-1">
              {meta.totalInquiries}
            </h3>

            <span className="text-[10px] text-cyan-300 font-semibold mt-1 block">
              {meta.newInquiryCount} new inquiries awaiting review
            </span>
          </div>

          <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 text-cyan-300 flex items-center justify-center">
            <MessageSquare className="w-6 h-6" />
          </div>
        </div>

        <div className="glass-panel p-5 rounded-3xl border border-sky-500/20 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Job Candidates
            </span>

            <h3 className="text-2xl font-black text-white mt-1">
              {meta.totalApplications}
            </h3>

            <span className="text-[10px] text-indigo-300 font-semibold mt-1 block">
              EthioGateway talent pool
            </span>
          </div>

          <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Navigation Tabs & Search */}
      <div className="glass-panel p-3 rounded-2xl border border-sky-500/20 mb-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => changeTab("orders")}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              activeTab === "orders"
                ? "bg-sky-500 text-slate-950 shadow-[0_0_12px_rgba(56,189,248,0.35)]"
                : "text-slate-300 hover:text-white"
            }`}
          >
            Hardware Orders ({meta.totalOrders})
          </button>

          <button
            type="button"
            onClick={() => changeTab("inquiries")}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              activeTab === "inquiries"
                ? "bg-sky-500 text-slate-950 shadow-[0_0_12px_rgba(56,189,248,0.35)]"
                : "text-slate-300 hover:text-white"
            }`}
          >
            Software Inquiries ({meta.totalInquiries})
          </button>

          <button
            type="button"
            onClick={() => changeTab("applications")}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              activeTab === "applications"
                ? "bg-sky-500 text-slate-950 shadow-[0_0_12px_rgba(56,189,248,0.35)]"
                : "text-slate-300 hover:text-white"
            }`}
          >
            Job Applications ({meta.totalApplications})
          </button>

          <button
            type="button"
            onClick={() => changeTab("products")}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              activeTab === "products"
                ? "bg-sky-500 text-slate-950 shadow-[0_0_12px_rgba(56,189,248,0.35)]"
                : "text-slate-300 hover:text-white"
            }`}
          >
            Products
          </button>
          <button
            type="button"
            onClick={() => changeTab("jobs")}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              activeTab === "jobs"
                ? "bg-sky-500 text-slate-950 shadow-[0_0_12px_rgba(56,189,248,0.35)]"
                : "text-slate-300 hover:text-white"
            }`}
          >
            EthioGatewayJobs
          </button>
          <button
            type="button"
            onClick={() => changeTab("operations")}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              activeTab === "operations"
                ? "bg-sky-500 text-slate-950 shadow-[0_0_12px_rgba(56,189,248,0.35)]"
                : "text-slate-300 hover:text-white"
            }`}
          >
            Operations &amp; Reports
          </button>
          <button
            type="button"
            onClick={() => changeTab("support")}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              activeTab === "support"
                ? "bg-sky-500 text-slate-950 shadow-[0_0_12px_rgba(56,189,248,0.35)]"
                : "text-slate-300 hover:text-white"
            }`}
          >
            Support Tickets
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />

          <input
            type="text"
            placeholder="Search records..."
            value={searchTerm}
            onChange={(event) => {
              setSearchTerm(event.target.value);
              setPage(1);
            }}
            className="w-full glass-input pl-9 pr-3 py-1.5 rounded-xl text-xs text-white placeholder-slate-400"
          />
        </div>
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="glass-panel rounded-2xl border border-sky-500/20 p-10 text-center">
          <RefreshCw className="w-6 h-6 text-sky-400 animate-spin mx-auto mb-3" />
          <p className="text-sm text-slate-300">Loading dashboard records...</p>
        </div>
      )}

      {/* Orders Table */}
      {!isLoading && activeTab === "orders" && (
        <div className="glass-panel rounded-3xl border border-sky-500/20 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/5 border-b border-white/10 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-4">Order Ref</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Location</th>
                  <th className="py-3.5 px-4">Items</th>
                  <th className="py-3.5 px-4">Total</th>
                  <th className="py-3.5 px-4">Payment</th>
                  <th className="py-3.5 px-4">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/5">
                {orders.map((order) => {
                  const key = `orders:${order.id}`;

                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-white/5 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono font-bold text-sky-400">
                        {order.orderNumber}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-bold text-white block">
                          {order.customerName}
                        </span>

                        <span className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <Phone className="w-3 h-3 text-slate-400" />
                          {order.customerPhone}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-slate-300">
                        <div className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-sky-400 shrink-0" />
                          <span>{order.deliverySubcity}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-slate-300 max-w-xs">
                        {order.items?.map((item, index) => (
                          <div key={item.id || index} className="truncate">
                            &bull; {item.quantity}x {item.name}
                          </div>
                        ))}
                      </td>

                      <td className="py-3.5 px-4 font-bold text-white">
                        {formatCurrency(order.totalAmount)} ETB
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] text-slate-300 font-medium">
                          {order.paymentMethod}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <select
                          value={order.status}
                          disabled={updatingIds.has(key)}
                          onChange={(event) =>
                            void updateStatus(
                              "orders",
                              order.id,
                              event.target.value,
                            )
                          }
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-all disabled:opacity-50 ${
                            order.status === "Delivered"
                              ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                              : order.status === "Out for Delivery"
                                ? "bg-sky-500/20 text-sky-300 border-sky-500/30"
                                : order.status === "Cancelled"
                                  ? "bg-red-500/20 text-red-300 border-red-500/30"
                                  : "bg-amber-500/20 text-amber-300 border-amber-500/30"
                          } bg-faajji-950`}
                        >
                          <option value="Pending">Pending</option>
                          <option value="Processing">Processing</option>
                          <option value="Out for Delivery">
                            Out for Delivery
                          </option>
                          <option value="Delivered">Delivered</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {!orders.length && (
            <p className="p-8 text-center text-sm text-slate-400">
              No orders found.
            </p>
          )}
        </div>
      )}

      {/* Inquiries Table */}
      {!isLoading && activeTab === "inquiries" && (
        <div className="glass-panel rounded-3xl border border-sky-500/20 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/5 border-b border-white/10 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-4">Client / Organization</th>
                  <th className="py-3.5 px-4">Service Required</th>
                  <th className="py-3.5 px-4">Budget</th>
                  <th className="py-3.5 px-4">Project Brief</th>
                  <th className="py-3.5 px-4">Received</th>
                  <th className="py-3.5 px-4">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/5">
                {inquiries.map((inquiry) => {
                  const key = `inquiries:${inquiry.id}`;

                  return (
                    <tr
                      key={inquiry.id}
                      className="hover:bg-white/5 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-white block">
                          {inquiry.name}
                        </span>

                        <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-2 mt-0.5">
                          <span className="flex items-center gap-1">
                            <Mail className="w-3 h-3 text-slate-400" />
                            {inquiry.email}
                          </span>

                          <span>&bull;</span>

                          <span className="flex items-center gap-1">
                            <Phone className="w-3 h-3 text-slate-400" />
                            {inquiry.phone}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-semibold text-sky-300">
                        {inquiry.serviceType}
                      </td>

                      <td className="py-3.5 px-4 font-bold text-white">
                        {inquiry.budget}
                      </td>

                      <td className="py-3.5 px-4 text-slate-300 max-w-sm">
                        <p className="line-clamp-2 leading-relaxed">
                          {inquiry.details}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 text-slate-400 text-[11px]">
                        {inquiry.createdAt}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={inquiry.status}
                            disabled={updatingIds.has(key)}
                            onChange={(event) =>
                              void updateStatus(
                                "inquiries",
                                inquiry.id,
                                event.target.value,
                              )
                            }
                            className="px-2.5 py-1 rounded-xl text-[11px] font-bold border border-sky-400/30 bg-faajji-950 text-white disabled:opacity-50"
                          >
                            <option value="New">New</option>
                            <option value="Contacted">Contacted</option>
                            <option value="Proposal Sent">Proposal Sent</option>
                            <option value="Closed">Closed</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => setSelectedInquiry(inquiry)}
                            className="px-2.5 py-1 rounded-xl bg-white/5 hover:bg-sky-500/15 border border-white/10 hover:border-sky-400/35 text-[11px] font-semibold text-sky-300 transition-colors"
                          >
                            Review / Quote
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {!inquiries.length && (
            <p className="p-8 text-center text-sm text-slate-400">
              No inquiries found.
            </p>
          )}
        </div>
      )}

      {/* Applications Table */}
      {!isLoading && activeTab === "applications" && (
        <div className="glass-panel rounded-3xl border border-sky-500/20 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/5 border-b border-white/10 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-4">Candidate</th>
                  <th className="py-3.5 px-4">Position</th>
                  <th className="py-3.5 px-4">Company</th>
                  <th className="py-3.5 px-4">Cover Statement</th>
                  <th className="py-3.5 px-4">Applied</th>
                  <th className="py-3.5 px-4">Pipeline Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/5">
                {applications.map((application) => {
                  const key = `job_applications:${application.id}`;

                  return (
                    <tr
                      key={application.id}
                      className="hover:bg-white/5 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-white block">
                          {application.applicantName}
                        </span>

                        <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-2 mt-0.5">
                          <span>{application.email}</span>
                          <span>&bull;</span>
                          <span>{application.phone}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-bold text-sky-300">
                        {application.jobTitle}
                      </td>

                      <td className="py-3.5 px-4 text-slate-300">
                        {application.company}
                      </td>

                      <td className="py-3.5 px-4 text-slate-300 max-w-sm">
                        <p className="line-clamp-2 leading-relaxed">
                          {application.coverNote}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 text-slate-400 text-[11px]">
                        {application.createdAt}
                      </td>

                      <td className="py-3.5 px-4">
                        <select
                          value={application.status}
                          disabled={updatingIds.has(key)}
                          onChange={(event) =>
                            void updateStatus(
                              "job_applications",
                              application.id,
                              event.target.value,
                            )
                          }
                          className="px-2.5 py-1 rounded-xl text-[11px] font-bold border border-sky-400/30 bg-faajji-950 text-white disabled:opacity-50"
                        >
                          <option value="Under Review">Under Review</option>
                          <option value="Shortlisted">Shortlisted</option>
                          <option value="Interviewing">Interviewing</option>
                          <option value="Rejected">Rejected</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {!applications.length && (
            <p className="p-8 text-center text-sm text-slate-400">
              No job applications found.
            </p>
          )}
        </div>
      )}

      {/* Products Tab */}
      {activeTab === "products" && <AdminProductsPanel />}

      {/* EthioGatewayJobs Tab */}
      {activeTab === "jobs" && <AdminJobsPanel />}

      {/* Operations & Reports Tab */}
      {activeTab === "operations" && <AdminOperationsPanel />}

      {/* Support Tickets Tab */}
      {activeTab === "support" && <AdminSupportPanel />}

      <AdminInquiryModal
        inquiry={selectedInquiry}
        onClose={() => setSelectedInquiry(null)}
        onSaved={() => {
          setSelectedInquiry(null);
          refreshData();
        }}
      />

      {/* Pagination */}
      {!isLoading &&
        !syncError &&
        activeTab !== "products" &&
        activeTab !== "jobs" &&
        activeTab !== "operations" &&
        activeTab !== "support" && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-6">
          <p className="text-xs text-slate-400">
            Showing{" "}
            {meta.totalCount === 0 ? 0 : (meta.currentPage - 1) * PAGE_SIZE + 1}
            {" - "}
            {Math.min(meta.currentPage * PAGE_SIZE, meta.totalCount)}
            {" of "}
            {meta.totalCount} records
          </p>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPage((previous) => Math.max(1, previous - 1))}
              disabled={page <= 1}
              className="px-3 py-2 rounded-xl border border-white/10 text-xs text-slate-300 hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Previous
            </button>

            <span className="text-xs text-slate-300 tabular-nums">
              Page {meta.currentPage || page} of {totalPages}
            </span>

            <button
              type="button"
              onClick={() =>
                setPage((previous) => Math.min(totalPages, previous + 1))
              }
              disabled={page >= totalPages}
              className="px-3 py-2 rounded-xl border border-white/10 text-xs text-slate-300 hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
