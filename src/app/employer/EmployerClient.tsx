"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Briefcase,
  Building2,
  CheckCircle2,
  Download,
  Edit3,
  FileText,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  ShieldAlert,
  UserCheck,
  Users,
} from "lucide-react";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import {
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVELS,
  JOB_INDUSTRIES,
  type EmploymentType,
  type EmployerProfile,
  type ExperienceLevel,
  type JobListing,
  type JobStatus,
} from "@/lib/jobs";

interface EmployerApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  employerId: string | null;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  coverLetter: string;
  status: string;
  employerNotes: string;
  cvFilename: string | null;
  hasCv: boolean;
  createdAt: string;
}

interface EmployerClientProps {
  userEmail: string;
  userName: string;
}

type EmployerTab = "jobs" | "applicants" | "profile";

const APPLICATION_STATUS_OPTIONS = [
  "New",
  "Reviewed",
  "Shortlisted",
  "Interview",
  "Hired",
  "Rejected",
] as const;

const emptyJobForm = {
  id: "",
  title: "",
  industry: JOB_INDUSTRIES[0] as string,
  profession: "",
  employmentType: "Full-time" as EmploymentType,
  experienceLevel: "Mid-Level" as ExperienceLevel,
  location: "Addis Ababa, Ethiopia",
  salaryRange: "",
  description: "",
  requirements: "",
  applicationDeadline: "",
  status: "published" as "draft" | "published",
};

export default function EmployerClient({
  userEmail,
  userName,
}: EmployerClientProps) {
  const [activeTab, setActiveTab] = useState<EmployerTab>("jobs");
  const [loading, setLoading] = useState(true);
  const [migrationPending, setMigrationPending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [employer, setEmployer] = useState<EmployerProfile | null>(null);
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [applications, setApplications] = useState<EmployerApplication[]>([]);

  // Company profile form
  const [profileForm, setProfileForm] = useState({
    companyName: "",
    industry: JOB_INDUSTRIES[0] as string,
    location: "Addis Ababa, Ethiopia",
    website: "",
    description: "",
    contactEmail: userEmail,
    contactPhone: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // Job form
  const [showJobForm, setShowJobForm] = useState(false);
  const [jobForm, setJobForm] = useState(emptyJobForm);
  const [savingJob, setSavingJob] = useState(false);

  // Applicant editing
  const [appFilterJob, setAppFilterJob] = useState<string>("all");
  const [appNotesDraft, setAppNotesDraft] = useState<Record<string, string>>(
    {},
  );
  const [updatingAppId, setUpdatingAppId] = useState<string | null>(null);
  const [downloadingCvId, setDownloadingCvId] = useState<string | null>(null);

  const loadEmployerPortal = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [profileRes, jobsRes, appsRes] = await Promise.all([
        fetch("/api/employer/profile", { cache: "no-store" }),
        fetch("/api/employer/jobs", { cache: "no-store" }),
        fetch("/api/employer/applications", { cache: "no-store" }),
      ]);

      const profileJson = await profileRes.json();
      const jobsJson = await jobsRes.json();
      const appsJson = await appsRes.json();

      if (
        profileJson.migrationPending ||
        jobsJson.migrationPending ||
        appsJson.migrationPending
      ) {
        setMigrationPending(true);
      } else {
        setMigrationPending(false);
      }

      if (!profileRes.ok) {
        throw new Error(profileJson.error || "Failed to load employer portal.");
      }

      const loadedEmployer: EmployerProfile | null =
        profileJson.employer ?? null;
      setEmployer(loadedEmployer);

      if (loadedEmployer) {
        setProfileForm({
          companyName: loadedEmployer.companyName,
          industry: loadedEmployer.industry,
          location: loadedEmployer.location,
          website: loadedEmployer.website,
          description: loadedEmployer.description,
          contactEmail: loadedEmployer.contactEmail,
          contactPhone: loadedEmployer.contactPhone,
        });
      } else {
        setActiveTab("profile");
      }

      setJobs(Array.isArray(jobsJson.jobs) ? jobsJson.jobs : []);
      const loadedApps: EmployerApplication[] = Array.isArray(
        appsJson.applications,
      )
        ? appsJson.applications
        : [];
      setApplications(loadedApps);
      const notesMap: Record<string, string> = {};
      for (const app of loadedApps) {
        notesMap[app.id] = app.employerNotes || "";
      }
      setAppNotesDraft(notesMap);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load employer portal.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEmployerPortal();
  }, [loadEmployerPortal]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const method = employer ? "PATCH" : "POST";
      const res = await fetch("/api/employer/profile", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profileForm),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to save company profile.");
      }
      setEmployer(json.employer);
      setSuccessMsg(
        employer
          ? "Company profile updated."
          : "Company profile registered. You can now post jobs.",
      );
      setActiveTab("jobs");
      await loadEmployerPortal();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to save company profile.",
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleOpenCreateJob = () => {
    setJobForm({
      ...emptyJobForm,
      industry: employer?.industry || JOB_INDUSTRIES[0],
      location: employer?.location || "Addis Ababa, Ethiopia",
    });
    setShowJobForm(true);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleOpenEditJob = (job: JobListing) => {
    setJobForm({
      id: job.id,
      title: job.title,
      industry: job.industry,
      profession: job.profession,
      employmentType: job.employmentType,
      experienceLevel: job.experienceLevel,
      location: job.location,
      salaryRange: job.salaryRange,
      description: job.description,
      requirements: job.requirements,
      applicationDeadline: job.applicationDeadline ?? "",
      status: job.status === "draft" ? "draft" : "published",
    });
    setShowJobForm(true);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleSaveJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingJob(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const isEditing = Boolean(jobForm.id);
      const res = await fetch("/api/employer/jobs", {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(jobForm),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to save job posting.");
      }
      setShowJobForm(false);
      setJobForm(emptyJobForm);
      setSuccessMsg(
        isEditing
          ? "Job posting updated."
          : "Job posting created successfully.",
      );
      await loadEmployerPortal();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to save job posting.",
      );
    } finally {
      setSavingJob(false);
    }
  };

  const handleChangeJobStatus = async (jobId: string, status: JobStatus) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch("/api/employer/jobs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: jobId, status }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to update job status.");
      }
      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, status } : j)),
      );
      setSuccessMsg(`Job status updated to ${status}.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to update job status.",
      );
    }
  };

  const handleUpdateApplication = async (
    applicationId: string,
    status: string,
  ) => {
    setUpdatingAppId(applicationId);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch("/api/employer/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: applicationId,
          status,
          employerNotes: appNotesDraft[applicationId] ?? "",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to update application.");
      }
      setApplications((prev) =>
        prev.map((a) => (a.id === applicationId ? json.application : a)),
      );
      setSuccessMsg("Applicant status and notes saved.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to update application.",
      );
    } finally {
      setUpdatingAppId(null);
    }
  };

  const handleDownloadCv = async (applicationId: string) => {
    setDownloadingCvId(applicationId);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/candidate/cv?applicationId=${encodeURIComponent(applicationId)}`,
      );
      const json = await res.json();
      if (!res.ok || !json.downloadUrl) {
        throw new Error(json.error || "Failed to generate CV download link.");
      }
      window.open(json.downloadUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to download CV.",
      );
    } finally {
      setDownloadingCvId(null);
    }
  };

  const filteredApplications =
    appFilterJob === "all"
      ? applications
      : applications.filter((a) => a.jobId === appFilterJob);

  const verificationBadge =
    employer?.verificationStatus === "verified"
      ? "bg-emerald-500/10 text-emerald-300 border-emerald-400/30"
      : employer?.verificationStatus === "suspended"
        ? "bg-rose-500/10 text-rose-300 border-rose-400/30"
        : "bg-amber-500/10 text-amber-300 border-amber-400/30";

  return (
    <div className="min-h-screen bg-tech-gradient text-slate-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-20">
        <Breadcrumbs
          items={[
            { label: "EthioGatewayJobs", href: "/?view=jobs" },
            { label: "Employer Portal" },
          ]}
        />
        {/* Top Navigation */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/?view=jobs"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>EthioGatewayJobs</span>
            </Link>
            <Link
              href="/account"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200 transition-colors"
            >
              <UserCheck className="w-4 h-4 text-sky-400" />
              <span>Candidate Account</span>
            </Link>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                Employer Portal
              </h1>
              <p className="text-xs text-slate-400">
                Signed in as{" "}
                <span className="text-sky-400 font-medium">
                  {userName || userEmail}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={loadEmployerPortal}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200 transition-colors"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
              />
              <span>Refresh</span>
            </button>
            <form action="/logout?next=/login" method="POST">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-400/20 text-xs font-bold text-rose-300 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </form>
          </div>
        </div>

        {/* Migration Pending Banner */}
        {migrationPending && (
          <div className="mb-6 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-xs text-amber-200 flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-amber-100">
                Database Migration Pending
              </p>
              <p className="mt-1 text-amber-200/80">
                The EthioGatewayJobs WP4 migration (
                <code>20261204220500_ethiogateway_jobs_platform.sql</code>) has
                not been applied to the database yet. Employer and job storage
                will activate once the migration is executed.
              </p>
            </div>
          </div>
        )}

        {/* Employer Status Summary */}
        {employer && (
          <div className="glass-panel rounded-3xl border border-white/10 p-6 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-sky-500/10 border border-sky-400/20 flex items-center justify-center shrink-0">
                <Building2 className="w-6 h-6 text-sky-400" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-lg font-extrabold text-white">
                    {employer.companyName}
                  </h2>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${verificationBadge}`}
                  >
                    {employer.verificationStatus}
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  {employer.industry} • {employer.location}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {employer.contactEmail}
                  {employer.contactPhone ? ` • ${employer.contactPhone}` : ""}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 text-xs">
              <div className="px-3.5 py-2 rounded-xl bg-slate-900/70 border border-white/10">
                <span className="text-slate-400 block text-[10px] uppercase">
                  Jobs
                </span>
                <span className="font-bold text-white">{jobs.length}</span>
              </div>
              <div className="px-3.5 py-2 rounded-xl bg-slate-900/70 border border-white/10">
                <span className="text-slate-400 block text-[10px] uppercase">
                  Applicants
                </span>
                <span className="font-bold text-white">
                  {applications.length}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Alerts */}
        {errorMsg && (
          <div className="mb-5 rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="mb-5 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 mb-6 p-1.5 rounded-2xl bg-slate-900/70 border border-white/10 w-fit">
          <button
            type="button"
            onClick={() => setActiveTab("jobs")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              activeTab === "jobs"
                ? "bg-sky-500 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Briefcase className="w-4 h-4" />
            <span>Job Postings ({jobs.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("applicants")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              activeTab === "applicants"
                ? "bg-sky-500 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Applicants ({applications.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("profile")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              activeTab === "profile"
                ? "bg-sky-500 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Company Profile</span>
          </button>
        </div>

        {loading ? (
          <div className="glass-panel rounded-3xl p-12 text-center border border-white/10">
            <Loader2 className="w-8 h-8 text-sky-400 animate-spin mx-auto mb-3" />
            <p className="text-xs text-slate-400">Loading employer portal...</p>
          </div>
        ) : (
          <>
            {/* COMPANY PROFILE TAB */}
            {activeTab === "profile" && (
              <form
                onSubmit={handleSaveProfile}
                className="glass-panel rounded-3xl border border-white/10 p-6 sm:p-8 space-y-5"
              >
                <div>
                  <h3 className="text-lg font-bold text-white">
                    {employer
                      ? "Edit Company Profile"
                      : "Register Your Employer Profile"}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    EthioGatewayJobs welcomes employers across all industries in
                    Ethiopia. Complete your company profile to start posting
                    jobs.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      Company / Organization Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={profileForm.companyName}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          companyName: e.target.value,
                        })
                      }
                      placeholder="e.g., Abyssinia Logistics PLC"
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      Primary Industry *
                    </label>
                    <select
                      value={profileForm.industry}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          industry: e.target.value,
                        })
                      }
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
                    >
                      {JOB_INDUSTRIES.map((ind) => (
                        <option key={ind} value={ind}>
                          {ind}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      Location *
                    </label>
                    <input
                      type="text"
                      required
                      value={profileForm.location}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          location: e.target.value,
                        })
                      }
                      placeholder="Addis Ababa, Ethiopia"
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      Contact Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={profileForm.contactEmail}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          contactEmail: e.target.value,
                        })
                      }
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      Contact Phone
                    </label>
                    <input
                      type="tel"
                      value={profileForm.contactPhone}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          contactPhone: e.target.value,
                        })
                      }
                      placeholder="+251 9..."
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      Website (optional)
                    </label>
                    <input
                      type="url"
                      value={profileForm.website}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          website: e.target.value,
                        })
                      }
                      placeholder="https://example.com"
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Company Overview
                  </label>
                  <textarea
                    rows={4}
                    value={profileForm.description}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        description: e.target.value,
                      })
                    }
                    placeholder="Describe your organization, mission, and work culture..."
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingProfile || migrationPending}
                    className="btn-metallic px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 disabled:opacity-50"
                  >
                    {savingProfile && (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    )}
                    <span>
                      {employer
                        ? "Save Company Profile"
                        : "Register Employer Profile"}
                    </span>
                  </button>
                </div>
              </form>
            )}

            {/* JOB POSTINGS TAB */}
            {activeTab === "jobs" && (
              <div className="space-y-6">
                {!employer ? (
                  <div className="glass-panel rounded-3xl p-10 text-center border border-white/10 space-y-4">
                    <Building2 className="w-10 h-10 text-sky-400 mx-auto" />
                    <h3 className="text-lg font-bold text-white">
                      Register Your Company Profile First
                    </h3>
                    <p className="text-xs text-slate-400 max-w-md mx-auto">
                      Before posting jobs on EthioGatewayJobs, please complete
                      your organization profile so job seekers know who is
                      hiring.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab("profile")}
                      className="btn-metallic px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider"
                    >
                      Set Up Company Profile
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-bold text-white">
                          Manage Job Postings
                        </h3>
                        <p className="text-xs text-slate-400">
                          Create, edit, publish, close, or archive vacancies.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleOpenCreateJob}
                        disabled={employer.verificationStatus === "suspended"}
                        className="btn-metallic px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 disabled:opacity-50"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Post a New Job</span>
                      </button>
                    </div>

                    {showJobForm && (
                      <form
                        onSubmit={handleSaveJob}
                        className="glass-panel rounded-3xl border border-sky-400/30 p-6 space-y-4"
                      >
                        <div className="flex items-center justify-between">
                          <h4 className="text-base font-bold text-white">
                            {jobForm.id
                              ? "Edit Job Posting"
                              : "Create Job Posting"}
                          </h4>
                          <button
                            type="button"
                            onClick={() => setShowJobForm(false)}
                            className="text-xs text-slate-400 hover:text-white"
                          >
                            Cancel
                          </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                              Job Title *
                            </label>
                            <input
                              type="text"
                              required
                              value={jobForm.title}
                              onChange={(e) =>
                                setJobForm({
                                  ...jobForm,
                                  title: e.target.value,
                                })
                              }
                              placeholder="e.g., Senior Accountant, Site Civil Engineer"
                              className="w-full px-3.5 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                              Industry *
                            </label>
                            <select
                              value={jobForm.industry}
                              onChange={(e) =>
                                setJobForm({
                                  ...jobForm,
                                  industry: e.target.value,
                                })
                              }
                              className="w-full px-3.5 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
                            >
                              {JOB_INDUSTRIES.map((ind) => (
                                <option key={ind} value={ind}>
                                  {ind}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                              Profession / Role Category
                            </label>
                            <input
                              type="text"
                              value={jobForm.profession}
                              onChange={(e) =>
                                setJobForm({
                                  ...jobForm,
                                  profession: e.target.value,
                                })
                              }
                              placeholder="e.g., Accounting, Nursing, Software Engineering"
                              className="w-full px-3.5 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                              Location *
                            </label>
                            <input
                              type="text"
                              required
                              value={jobForm.location}
                              onChange={(e) =>
                                setJobForm({
                                  ...jobForm,
                                  location: e.target.value,
                                })
                              }
                              className="w-full px-3.5 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                              Employment Type *
                            </label>
                            <select
                              value={jobForm.employmentType}
                              onChange={(e) =>
                                setJobForm({
                                  ...jobForm,
                                  employmentType: e.target
                                    .value as EmploymentType,
                                })
                              }
                              className="w-full px-3.5 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
                            >
                              {EMPLOYMENT_TYPES.map((t) => (
                                <option key={t} value={t}>
                                  {t}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                              Experience Level *
                            </label>
                            <select
                              value={jobForm.experienceLevel}
                              onChange={(e) =>
                                setJobForm({
                                  ...jobForm,
                                  experienceLevel: e.target
                                    .value as ExperienceLevel,
                                })
                              }
                              className="w-full px-3.5 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
                            >
                              {EXPERIENCE_LEVELS.map((lvl) => (
                                <option key={lvl} value={lvl}>
                                  {lvl}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                              Salary / Compensation (optional)
                            </label>
                            <input
                              type="text"
                              value={jobForm.salaryRange}
                              onChange={(e) =>
                                setJobForm({
                                  ...jobForm,
                                  salaryRange: e.target.value,
                                })
                              }
                              placeholder="e.g., 25,000 - 35,000 ETB / month or Negotiable"
                              className="w-full px-3.5 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                              Application Deadline (optional)
                            </label>
                            <input
                              type="date"
                              value={jobForm.applicationDeadline}
                              onChange={(e) =>
                                setJobForm({
                                  ...jobForm,
                                  applicationDeadline: e.target.value,
                                })
                              }
                              className="w-full px-3.5 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                            Job Description *
                          </label>
                          <textarea
                            required
                            rows={4}
                            value={jobForm.description}
                            onChange={(e) =>
                              setJobForm({
                                ...jobForm,
                                description: e.target.value,
                              })
                            }
                            placeholder="Key responsibilities, team context, and role expectations..."
                            className="w-full px-3.5 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                            Qualifications & Requirements
                          </label>
                          <textarea
                            rows={3}
                            value={jobForm.requirements}
                            onChange={(e) =>
                              setJobForm({
                                ...jobForm,
                                requirements: e.target.value,
                              })
                            }
                            placeholder="Education, years of experience, certifications, or languages..."
                            className="w-full px-3.5 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
                          />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                          <div className="flex items-center gap-3 text-xs">
                            <span className="text-slate-400 font-semibold">
                              Visibility:
                            </span>
                            <select
                              value={jobForm.status}
                              onChange={(e) =>
                                setJobForm({
                                  ...jobForm,
                                  status: e.target.value as
                                    | "draft"
                                    | "published",
                                })
                              }
                              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-white"
                            >
                              <option value="published">
                                Publish Immediately
                              </option>
                              <option value="draft">Save as Draft</option>
                            </select>
                          </div>

                          <button
                            type="submit"
                            disabled={savingJob}
                            className="btn-metallic px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2"
                          >
                            {savingJob && (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            )}
                            <span>
                              {jobForm.id ? "Save Changes" : "Create Job"}
                            </span>
                          </button>
                        </div>
                      </form>
                    )}

                    {jobs.length === 0 ? (
                      <div className="glass-panel rounded-3xl p-10 text-center border border-white/10">
                        <Briefcase className="w-9 h-9 text-slate-500 mx-auto mb-3" />
                        <p className="text-sm font-semibold text-white">
                          No job postings yet
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          Click &ldquo;Post a New Job&rdquo; to publish your
                          first vacancy on EthioGatewayJobs.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {jobs.map((job) => (
                          <div
                            key={job.id}
                            className="glass-panel rounded-2xl border border-white/10 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                          >
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="text-base font-bold text-white">
                                  {job.title}
                                </h4>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                                    job.status === "published"
                                      ? "bg-emerald-500/10 text-emerald-300 border-emerald-400/30"
                                      : job.status === "draft"
                                        ? "bg-slate-700/40 text-slate-300 border-white/15"
                                        : "bg-amber-500/10 text-amber-300 border-amber-400/30"
                                  }`}
                                >
                                  {job.status}
                                </span>
                                {job.moderationStatus !== "approved" && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-rose-500/10 text-rose-300 border border-rose-400/30">
                                    Moderation: {job.moderationStatus}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-300">
                                {job.industry} • {job.employmentType} •{" "}
                                {job.experienceLevel} • {job.location}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                Posted{" "}
                                {new Date(job.createdAt).toLocaleDateString()}
                                {job.salaryRange
                                  ? ` • ${job.salaryRange}`
                                  : ""}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleOpenEditJob(job)}
                                className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              {job.status !== "published" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleChangeJobStatus(job.id, "published")
                                  }
                                  className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-xs font-semibold text-emerald-200"
                                >
                                  Publish
                                </button>
                              )}
                              {job.status === "published" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleChangeJobStatus(job.id, "closed")
                                  }
                                  className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 text-xs font-semibold text-amber-200"
                                >
                                  Close
                                </button>
                              )}
                              {job.status !== "archived" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleChangeJobStatus(job.id, "archived")
                                  }
                                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-semibold text-slate-300"
                                >
                                  Archive
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* APPLICANTS TAB */}
            {activeTab === "applicants" && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-white">
                      Applicant Pipeline
                    </h3>
                    <p className="text-xs text-slate-400">
                      Review candidate submissions, download CVs, and update
                      hiring stages.
                    </p>
                  </div>

                  {jobs.length > 0 && (
                    <select
                      value={appFilterJob}
                      onChange={(e) => setAppFilterJob(e.target.value)}
                      className="px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-white focus:outline-none focus:border-sky-400"
                    >
                      <option value="all">All Job Postings</option>
                      {jobs.map((j) => (
                        <option key={j.id} value={j.id}>
                          {j.title}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {filteredApplications.length === 0 ? (
                  <div className="glass-panel rounded-3xl p-10 text-center border border-white/10">
                    <Users className="w-9 h-9 text-slate-500 mx-auto mb-3" />
                    <p className="text-sm font-semibold text-white">
                      No applications received yet
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Applications submitted to your published jobs will appear
                      here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredApplications.map((app) => (
                      <div
                        key={app.id}
                        className="glass-panel rounded-2xl border border-white/10 p-5 space-y-4"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="text-base font-bold text-white">
                                {app.applicantName}
                              </h4>
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-sky-500/10 text-sky-300 border border-sky-400/20">
                                {app.status}
                              </span>
                            </div>
                            <p className="text-xs text-sky-300 mt-0.5 font-medium">
                              Applied for: {app.jobTitle}
                            </p>
                            <p className="text-xs text-slate-400 mt-1">
                              {app.applicantEmail} • {app.applicantPhone} •{" "}
                              {new Date(app.createdAt).toLocaleDateString()}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {app.hasCv && (
                              <button
                                type="button"
                                onClick={() => handleDownloadCv(app.id)}
                                disabled={downloadingCvId === app.id}
                                className="px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-xs font-semibold text-sky-200 inline-flex items-center gap-1.5"
                              >
                                {downloadingCvId === app.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Download className="w-3.5 h-3.5" />
                                )}
                                <span>
                                  {app.cvFilename || "Download CV"}
                                </span>
                              </button>
                            )}
                          </div>
                        </div>

                        {app.coverLetter && (
                          <div className="rounded-xl bg-slate-950/60 border border-white/5 p-3 text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1 mb-1">
                              <FileText className="w-3 h-3" /> Cover Letter
                            </span>
                            {app.coverLetter}
                          </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                          <div className="md:col-span-2">
                            <input
                              type="text"
                              value={appNotesDraft[app.id] ?? ""}
                              onChange={(e) =>
                                setAppNotesDraft((prev) => ({
                                  ...prev,
                                  [app.id]: e.target.value,
                                }))
                              }
                              placeholder="Private employer review notes..."
                              className="w-full px-3.5 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-xs text-white focus:outline-none focus:border-sky-400"
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <select
                              value={app.status}
                              disabled={updatingAppId === app.id}
                              onChange={(e) =>
                                handleUpdateApplication(app.id, e.target.value)
                              }
                              className="flex-1 px-3 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-xs text-white focus:outline-none focus:border-sky-400"
                            >
                              {APPLICATION_STATUS_OPTIONS.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={updatingAppId === app.id}
                              onClick={() =>
                                handleUpdateApplication(app.id, app.status)
                              }
                              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-bold text-white"
                            >
                              {updatingAppId === app.id ? "..." : "Save"}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
