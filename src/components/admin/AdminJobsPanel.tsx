"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import {
  EMPLOYER_VERIFICATION_STATUSES,
  JOB_MODERATION_STATUSES,
  JOB_STATUSES,
  type EmployerVerificationStatus,
  type JobModerationStatus,
  type JobStatus,
} from "@/lib/jobs";

interface AdminEmployerRow {
  id: string;
  companyName: string;
  industry: string;
  location: string;
  contactEmail: string;
  verificationStatus: EmployerVerificationStatus;
  createdAt: string;
}

interface AdminJobRow {
  id: string;
  employerId: string;
  title: string;
  company: string;
  employerVerificationStatus: string;
  industry: string;
  employmentType: string;
  experienceLevel: string;
  location: string;
  status: JobStatus;
  moderationStatus: JobModerationStatus;
  createdAt: string;
}

export default function AdminJobsPanel() {
  const [loading, setLoading] = useState(true);
  const [migrationPending, setMigrationPending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [employers, setEmployers] = useState<AdminEmployerRow[]>([]);
  const [jobs, setJobs] = useState<AdminJobRow[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAdminJobs = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/jobs", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to load EthioGatewayJobs data.");
      }
      setMigrationPending(Boolean(json.migrationPending));
      setEmployers(Array.isArray(json.employers) ? json.employers : []);
      setJobs(Array.isArray(json.jobs) ? json.jobs : []);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Failed to load EthioGatewayJobs data.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminJobs();
  }, [loadAdminJobs]);

  const updateEmployerStatus = async (
    id: string,
    verificationStatus: EmployerVerificationStatus,
  ) => {
    setBusyId(id);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch("/api/admin/jobs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target: "employer",
          id,
          verificationStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to update employer status.");
      }
      setEmployers((prev) =>
        prev.map((e) => (e.id === id ? { ...e, verificationStatus } : e)),
      );
      setSuccessMsg(`Employer status updated to ${verificationStatus}.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to update employer.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const updateJobModeration = async (
    id: string,
    updates: { moderationStatus?: JobModerationStatus; status?: JobStatus },
  ) => {
    setBusyId(id);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch("/api/admin/jobs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target: "job",
          id,
          ...updates,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to update job.");
      }
      setJobs((prev) =>
        prev.map((j) =>
          j.id === id
            ? {
                ...j,
                ...(updates.moderationStatus
                  ? { moderationStatus: updates.moderationStatus }
                  : {}),
                ...(updates.status ? { status: updates.status } : {}),
              }
            : j,
        ),
      );
      setSuccessMsg("Job moderation updated.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to update job.");
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="glass-panel rounded-3xl p-12 text-center border border-white/10">
        <Loader2 className="w-8 h-8 text-sky-400 animate-spin mx-auto mb-3" />
        <p className="text-xs text-slate-400">
          Loading EthioGatewayJobs oversight...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">
            EthioGatewayJobs Oversight
          </h2>
          <p className="text-xs text-slate-400">
            Verify or suspend registered employers and moderate job postings.
          </p>
        </div>
        <button
          type="button"
          onClick={loadAdminJobs}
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
              WP4 Database Migration Pending
            </p>
            <p className="mt-1 text-amber-200/80">
              Apply <code>20261204220500_ethiogateway_jobs_platform.sql</code>{" "}
              to manage employers and job postings here.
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

      {/* Employers Section */}
      <div className="glass-panel rounded-3xl border border-white/10 p-5 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Building2 className="w-4 h-4 text-sky-400" />
          <span>Registered Employers ({employers.length})</span>
        </h3>

        {employers.length === 0 ? (
          <p className="text-xs text-slate-400">No employers registered yet.</p>
        ) : (
          <div className="space-y-3">
            {employers.map((emp) => (
              <div
                key={emp.id}
                className="rounded-2xl bg-slate-950/60 border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold text-white">
                    {emp.companyName}
                  </p>
                  <p className="text-xs text-slate-300">
                    {emp.industry} • {emp.location} • {emp.contactEmail}
                  </p>
                </div>
                <select
                  value={emp.verificationStatus}
                  disabled={busyId === emp.id}
                  onChange={(e) =>
                    updateEmployerStatus(
                      emp.id,
                      e.target.value as EmployerVerificationStatus,
                    )
                  }
                  className="px-3 py-1.5 rounded-xl bg-slate-900 border border-white/15 text-xs font-semibold text-white"
                >
                  {EMPLOYER_VERIFICATION_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Jobs Moderation Section */}
      <div className="glass-panel rounded-3xl border border-white/10 p-5 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Briefcase className="w-4 h-4 text-sky-400" />
          <span>Job Postings ({jobs.length})</span>
        </h3>

        {jobs.length === 0 ? (
          <p className="text-xs text-slate-400">No job postings yet.</p>
        ) : (
          <div className="space-y-3">
            {jobs.map((job) => (
              <div
                key={job.id}
                className="rounded-2xl bg-slate-950/60 border border-white/10 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold text-white">{job.title}</p>
                  <p className="text-xs text-slate-300">
                    {job.company} • {job.industry} • {job.employmentType} •{" "}
                    {job.location}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={job.moderationStatus}
                    disabled={busyId === job.id}
                    onChange={(e) =>
                      updateJobModeration(job.id, {
                        moderationStatus: e.target.value as JobModerationStatus,
                      })
                    }
                    className="px-3 py-1.5 rounded-xl bg-slate-900 border border-white/15 text-xs font-semibold text-white"
                  >
                    {JOB_MODERATION_STATUSES.map((ms) => (
                      <option key={ms} value={ms}>
                        Moderation: {ms}
                      </option>
                    ))}
                  </select>
                  <select
                    value={job.status}
                    disabled={busyId === job.id}
                    onChange={(e) =>
                      updateJobModeration(job.id, {
                        status: e.target.value as JobStatus,
                      })
                    }
                    className="px-3 py-1.5 rounded-xl bg-slate-900 border border-white/15 text-xs font-semibold text-white"
                  >
                    {JOB_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        Status: {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
