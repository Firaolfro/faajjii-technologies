"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  LifeBuoy,
  Loader2,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import {
  SUPPORT_PRIORITIES,
  SUPPORT_STATUSES,
  type AdminSupportTicket,
  type SupportPriority,
  type SupportStatus,
} from "@/lib/payments";

export default function AdminSupportPanel() {
  const [loading, setLoading] = useState(true);
  const [migrationPending, setMigrationPending] = useState(false);
  const [tickets, setTickets] = useState<AdminSupportTicket[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const [drafts, setDrafts] = useState<
    Record<
      string,
      {
        category: string;
        priority: SupportPriority;
        status: SupportStatus;
        internalNotes: string;
        customerResponse: string;
      }
    >
  >({});

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/support", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to load support tickets.");
      }
      setMigrationPending(Boolean(json.migrationPending));
      const list: AdminSupportTicket[] = Array.isArray(json.tickets)
        ? json.tickets
        : [];
      setTickets(list);
      const map: typeof drafts = {};
      for (const t of list) {
        map[t.id] = {
          category: t.category,
          priority: t.priority,
          status: t.status,
          internalNotes: t.internalNotes,
          customerResponse: t.customerResponse,
        };
      }
      setDrafts(map);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load support tickets.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const handleSaveTicket = async (id: string) => {
    const draft = drafts[id];
    if (!draft) return;
    setSavingId(id);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch("/api/admin/support", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...draft }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to update ticket.");
      }
      setTickets((prev) => prev.map((t) => (t.id === id ? json.ticket : t)));
      setSuccessMsg("Support ticket updated.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to update ticket.",
      );
    } finally {
      setSavingId(null);
    }
  };

  if (loading) {
    return (
      <div className="glass-panel rounded-3xl p-12 text-center border border-white/10">
        <Loader2 className="w-8 h-8 text-sky-400 animate-spin mx-auto mb-3" />
        <p className="text-xs text-slate-400">Loading support tickets...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <LifeBuoy className="w-5 h-5 text-sky-400" />
            <span>Customer Support Queue ({tickets.length})</span>
          </h2>
          <p className="text-xs text-slate-400">
            Manage priorities, private internal notes, and customer-visible
            responses.
          </p>
        </div>
        <button
          type="button"
          onClick={loadTickets}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {migrationPending && (
        <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-xs text-amber-200 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-amber-100">
              WP5 Database Migration Pending
            </p>
            <p className="mt-1 text-amber-200/80">
              Apply <code>20261204221500_shared_operations_payments_support.sql</code>{" "}
              to manage support tickets.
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

      {tickets.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center border border-white/10">
          <p className="text-sm text-slate-300">No support tickets yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {tickets.map((t) => {
            const d = drafts[t.id];
            if (!d) return null;
            return (
              <div
                key={t.id}
                className="glass-panel rounded-2xl border border-white/10 p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-white">
                      {t.subject}
                    </h3>
                    <p className="text-xs text-sky-300 mt-0.5">
                      {t.division} • {t.contactName} ({t.contactEmail})
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Created {new Date(t.createdAt).toLocaleString()}
                      {t.relatedReference ? ` • Ref: ${t.relatedReference}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <select
                      value={d.priority}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [t.id]: {
                            ...d,
                            priority: e.target.value as SupportPriority,
                          },
                        }))
                      }
                      className="px-3 py-1.5 rounded-xl bg-slate-900 border border-white/15 text-xs text-white"
                    >
                      {SUPPORT_PRIORITIES.map((p) => (
                        <option key={p} value={p}>
                          Priority: {p}
                        </option>
                      ))}
                    </select>
                    <select
                      value={d.status}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [t.id]: {
                            ...d,
                            status: e.target.value as SupportStatus,
                          },
                        }))
                      }
                      className="px-3 py-1.5 rounded-xl bg-slate-900 border border-white/15 text-xs text-white"
                    >
                      {SUPPORT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st.replace("_", " ")}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <p className="text-xs text-slate-300 bg-slate-950/60 rounded-xl p-3 border border-white/5 whitespace-pre-line">
                  {t.description}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-amber-300 mb-1">
                      Private Internal Notes (Admin Only)
                    </label>
                    <textarea
                      rows={2}
                      value={d.internalNotes}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [t.id]: { ...d, internalNotes: e.target.value },
                        }))
                      }
                      placeholder="Internal triage notes..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-emerald-300 mb-1">
                      Customer-Visible Response
                    </label>
                    <textarea
                      rows={2}
                      value={d.customerResponse}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [t.id]: { ...d, customerResponse: e.target.value },
                        }))
                      }
                      placeholder="Reply visible to the customer..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={savingId === t.id}
                    onClick={() => handleSaveTicket(t.id)}
                    className="btn-metallic px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider"
                  >
                    {savingId === t.id ? "Saving..." : "Save Ticket"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
