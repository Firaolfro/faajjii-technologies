"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CreditCard, Loader2, ShieldAlert } from "lucide-react";
import type { PaymentRecord } from "@/lib/payments";

export default function CustomerPaymentsPanel() {
  const [loading, setLoading] = useState(true);
  const [migrationPending, setMigrationPending] = useState(false);
  const [chapaConfigured, setChapaConfigured] = useState(false);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/payments", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to load payment history.");
      }
      setMigrationPending(Boolean(json.migrationPending));
      setChapaConfigured(Boolean(json.chapaConfigured));
      setPayments(Array.isArray(json.payments) ? json.payments : []);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load payment history.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  return (
    <div className="glass-panel rounded-3xl border border-sky-500/20 p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-sky-400" />
          <h3 className="text-base font-bold text-white">
            Payment History (ETB)
          </h3>
        </div>
        <span
          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
            chapaConfigured
              ? "bg-emerald-500/10 text-emerald-300 border-emerald-400/30"
              : "bg-slate-800 text-slate-300 border-white/10"
          }`}
        >
          {chapaConfigured
            ? "Online Gateway Ready (Chapa)"
            : "Cash on Delivery & Bank Transfer Active"}
        </span>
      </div>

      {migrationPending && (
        <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-xs text-amber-200 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-amber-100">
              Payments Migration Pending
            </p>
            <p className="mt-1 text-amber-200/80">
              Apply <code>20261204221500_shared_operations_payments_support.sql</code>{" "}
              to enable unified payment tracking.
            </p>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="py-8 text-center">
          <Loader2 className="w-6 h-6 text-sky-400 animate-spin mx-auto" />
        </div>
      ) : payments.length === 0 ? (
        <p className="text-xs text-slate-400 py-6 text-center">
          No payment transactions are linked to your account yet.
        </p>
      ) : (
        <div className="space-y-3">
          {payments.map((p) => (
            <div
              key={p.id}
              className="p-4 rounded-2xl bg-white/5 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <p className="text-sm font-bold text-white font-mono">
                  {p.txRef}
                </p>
                <p className="text-xs text-slate-300 mt-0.5">
                  {p.provider.replace(/_/g, " ")} •{" "}
                  {p.division.replace(/_/g, " ")} •{" "}
                  {new Date(p.createdAt).toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-3 self-start sm:self-auto">
                <span className="text-sm font-bold text-emerald-300">
                  {p.amountEtb.toLocaleString()} ETB
                </span>
                <span className="px-2.5 py-1 rounded-full bg-sky-500/15 border border-sky-400/30 text-[11px] font-semibold text-sky-300 uppercase">
                  {p.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
