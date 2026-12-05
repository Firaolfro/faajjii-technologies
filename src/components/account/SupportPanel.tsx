"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  LifeBuoy,
  Loader2,
  MessageSquare,
  Send,
  ShieldAlert,
} from "lucide-react";
import {
  SUPPORT_DIVISIONS,
  type CustomerSupportTicket,
  type SupportDivision,
} from "@/lib/payments";

interface SupportPanelProps {
  defaultName: string;
  defaultEmail: string;
}

export default function SupportPanel({
  defaultName,
  defaultEmail,
}: SupportPanelProps) {
  const [loading, setLoading] = useState(true);
  const [migrationPending, setMigrationPending] = useState(false);
  const [tickets, setTickets] = useState<CustomerSupportTicket[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [form, setForm] = useState({
    division: SUPPORT_DIVISIONS[0] as SupportDivision,
    subject: "",
    description: "",
    contactName: defaultName,
    contactEmail: defaultEmail,
    contactPhone: "",
    relatedReference: "",
    attachmentNote: "",
  });

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/support", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to load support requests.");
      }
      setMigrationPending(Boolean(json.migrationPending));
      setTickets(Array.isArray(json.tickets) ? json.tickets : []);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load support requests.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to submit support request.");
      }
      setTickets((prev) => [json.ticket, ...prev]);
      setForm((prev) => ({
        ...prev,
        subject: "",
        description: "",
        relatedReference: "",
        attachmentNote: "",
      }));
      setSuccessMsg("Support request submitted. Our team will respond soon.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Failed to submit support request.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {migrationPending && (
        <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-xs text-amber-200 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-amber-100">
              Support System Migration Pending
            </p>
            <p className="mt-1 text-amber-200/80">
              Apply <code>20261204221500_shared_operations_payments_support.sql</code>{" "}
              to activate support tickets.
            </p>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {errorMsg}
        </div>
      )}
      {successMsg && (
        <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* New Support Request Form */}
      <form
        onSubmit={handleSubmit}
        className="glass-panel rounded-3xl border border-sky-500/20 p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <LifeBuoy className="w-5 h-5 text-sky-400" />
          <h3 className="text-base font-bold text-white">
            Submit a Support Request
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
              Business Division *
            </label>
            <select
              value={form.division}
              onChange={(e) =>
                setForm({
                  ...form,
                  division: e.target.value as SupportDivision,
                })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
            >
              {SUPPORT_DIVISIONS.map((div) => (
                <option key={div} value={div}>
                  {div}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
              Related Order / Inquiry / Job Ref (optional)
            </label>
            <input
              type="text"
              value={form.relatedReference}
              onChange={(e) =>
                setForm({ ...form, relatedReference: e.target.value })
              }
              placeholder="e.g., Order ID or Inquiry ID"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
              Subject *
            </label>
            <input
              type="text"
              required
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              placeholder="Brief summary of your issue or question"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
            Issue Details *
          </label>
          <textarea
            required
            rows={3}
            value={form.description}
            onChange={(e) =>
              setForm({ ...form, description: e.target.value })
            }
            placeholder="Describe what happened or how we can help..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
            Supporting Information / Links (optional)
          </label>
          <input
            type="text"
            value={form.attachmentNote}
            onChange={(e) =>
              setForm({ ...form, attachmentNote: e.target.value })
            }
            placeholder="Transaction reference, screenshot link, or device serial"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting || migrationPending}
            className="btn-metallic px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span>Submit Support Request</span>
          </button>
        </div>
      </form>

      {/* Ticket History */}
      <div className="glass-panel rounded-3xl border border-sky-500/20 p-6 space-y-4">
        <h3 className="text-base font-bold text-white">
          Your Support Requests ({tickets.length})
        </h3>

        {loading ? (
          <div className="py-8 text-center">
            <Loader2 className="w-6 h-6 text-sky-400 animate-spin mx-auto" />
          </div>
        ) : tickets.length === 0 ? (
          <p className="text-xs text-slate-400 py-4">
            You have not submitted any support requests yet.
          </p>
        ) : (
          <div className="space-y-3">
            {tickets.map((t) => (
              <div
                key={t.id}
                className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-white">{t.subject}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {t.division} • {t.category} •{" "}
                      {new Date(t.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-sky-500/15 border border-sky-400/30 text-[11px] font-semibold text-sky-300 uppercase self-start sm:self-auto">
                    {t.status.replace("_", " ")}
                  </span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                  {t.description}
                </p>

                {t.customerResponse && (
                  <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/25 p-3 space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Support Response</span>
                    </p>
                    <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">
                      {t.customerResponse}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
