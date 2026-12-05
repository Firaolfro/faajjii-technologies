"use client";

import React, { useEffect, useState, type FormEvent } from "react";
import { X, Lock, Eye, AlertCircle, CheckCircle2 } from "lucide-react";
import type { AdminServiceInquiry } from "@/lib/types";

interface AdminInquiryModalProps {
  inquiry: AdminServiceInquiry | null;
  onClose: () => void;
  onSaved: () => void;
}

export function AdminInquiryModal({
  inquiry,
  onClose,
  onSaved,
}: AdminInquiryModalProps) {
  const [status, setStatus] = useState<AdminServiceInquiry["status"]>("New");
  const [adminNotes, setAdminNotes] = useState("");
  const [proposalSummary, setProposalSummary] = useState("");
  const [quotedAmountEtb, setQuotedAmountEtb] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!inquiry) return;
    setStatus(inquiry.status);
    setAdminNotes(inquiry.adminNotes ?? "");
    setProposalSummary(inquiry.proposalSummary ?? "");
    setQuotedAmountEtb(
      inquiry.quotedAmountEtb !== null && inquiry.quotedAmountEtb !== undefined
        ? String(inquiry.quotedAmountEtb)
        : "",
    );
    setError(null);
    setSavedNotice(null);
  }, [inquiry]);

  useEffect(() => {
    if (!inquiry) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [inquiry, saving, onClose]);

  if (!inquiry) return null;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (saving) return;

    setError(null);
    setSavedNotice(null);

    let parsedAmount: number | null = null;
    if (quotedAmountEtb.trim()) {
      const num = Number(quotedAmountEtb.trim());
      if (!Number.isFinite(num) || num < 0) {
        setError("Quoted amount must be a valid non-negative number.");
        return;
      }
      parsedAmount = num;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/inquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: inquiry.id,
          status,
          adminNotes: adminNotes.trim() || null,
          proposalSummary: proposalSummary.trim() || null,
          quotedAmountEtb: parsedAmount,
        }),
      });

      const result = await res.json();
      if (!res.ok || !result.success) {
        throw new Error(result.error || "Failed to save inquiry updates.");
      }

      setSavedNotice("Inquiry and quotation details saved.");
      onSaved();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save inquiry updates.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="Review Inquiry and Quotation"
    >
      <div className="glass-panel w-full max-w-2xl rounded-3xl border border-sky-400/30 p-6 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
              Software &amp; Digital Solutions &bull; Inquiry Review
            </span>
            <h3 className="text-lg font-bold text-white mt-0.5">
              {inquiry.name}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {inquiry.email} &bull; {inquiry.phone} &bull; {inquiry.createdAt}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close inquiry modal"
            className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Customer-submitted brief */}
        <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-sky-300">{inquiry.serviceType}</span>
            {inquiry.budget && (
              <span className="text-slate-300">
                Client Budget:{" "}
                <strong className="text-white">{inquiry.budget}</strong>
              </span>
            )}
          </div>
          <p className="text-slate-200 leading-relaxed whitespace-pre-line">
            {inquiry.details || "No project details provided."}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-red-500/15 border border-red-400/30 text-xs text-red-200 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {savedNotice && (
          <div
            role="status"
            className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-xs text-emerald-200 flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{savedNotice}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="admin-inquiry-status"
                className="block font-semibold text-slate-300 mb-1.5"
              >
                Inquiry Status
              </label>
              <select
                id="admin-inquiry-status"
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as AdminServiceInquiry["status"])
                }
                disabled={saving}
                className="w-full glass-input px-3 py-2.5 rounded-xl text-white bg-faajji-950"
              >
                <option value="New">New</option>
                <option value="Contacted">Contacted</option>
                <option value="Proposal Sent">Proposal Sent</option>
                <option value="Closed">Closed</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="admin-inquiry-quote-amount"
                className="block font-semibold text-slate-300 mb-1.5"
              >
                Quoted Amount (ETB, Optional)
              </label>
              <input
                id="admin-inquiry-quote-amount"
                type="number"
                min="0"
                step="0.01"
                placeholder="e.g. 125000"
                value={quotedAmountEtb}
                onChange={(e) => setQuotedAmountEtb(e.target.value)}
                disabled={saving}
                className="w-full glass-input px-3 py-2.5 rounded-xl text-white"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="admin-inquiry-proposal"
                className="font-semibold text-slate-300 flex items-center gap-1.5"
              >
                <Eye className="w-3.5 h-3.5 text-sky-400" />
                <span>Customer-Visible Proposal / Quotation Summary</span>
              </label>
              <span className="text-[10px] text-sky-300">
                Visible in /account
              </span>
            </div>
            <textarea
              id="admin-inquiry-proposal"
              rows={3}
              maxLength={4000}
              placeholder="Scope, deliverables, timeline, or quotation notes for the customer..."
              value={proposalSummary}
              onChange={(e) => setProposalSummary(e.target.value)}
              disabled={saving}
              className="w-full glass-input px-3 py-2.5 rounded-xl text-white placeholder-slate-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="admin-inquiry-notes"
                className="font-semibold text-slate-300 flex items-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                <span>Private Internal Follow-Up Notes</span>
              </label>
              <span className="text-[10px] text-amber-300">
                Admin only — never shown to customer
              </span>
            </div>
            <textarea
              id="admin-inquiry-notes"
              rows={3}
              maxLength={4000}
              placeholder="Internal team call notes, cost estimates, next follow-up..."
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              disabled={saving}
              className="w-full glass-input px-3 py-2.5 rounded-xl text-white placeholder-slate-500 border-amber-400/25"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 font-semibold"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-metallic px-5 py-2 rounded-xl font-extrabold uppercase disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Inquiry"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
