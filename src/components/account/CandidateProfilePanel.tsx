"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  ShieldAlert,
  Trash2,
  Upload,
} from "lucide-react";
import { JOB_INDUSTRIES, type CandidateProfile } from "@/lib/jobs";

export default function CandidateProfilePanel() {
  const [loading, setLoading] = useState(true);
  const [migrationPending, setMigrationPending] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingCv, setUploadingCv] = useState(false);
  const [deletingCv, setDeletingCv] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [profile, setProfile] = useState<CandidateProfile>({
    userId: "",
    headline: "",
    bio: "",
    skills: "",
    experienceSummary: "",
    educationSummary: "",
    location: "",
    preferredIndustry: "",
    cvFilename: null,
    hasCv: false,
    updatedAt: null,
  });

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/candidate/profile", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to load candidate profile.");
      }
      if (json.migrationPending) {
        setMigrationPending(true);
      } else {
        setMigrationPending(false);
      }
      if (json.profile) {
        setProfile(json.profile);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Failed to load candidate profile.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch("/api/candidate/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headline: profile.headline,
          bio: profile.bio,
          skills: profile.skills,
          experienceSummary: profile.experienceSummary,
          educationSummary: profile.educationSummary,
          location: profile.location,
          preferredIndustry: profile.preferredIndustry,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to save candidate profile.");
      }
      if (json.profile) {
        setProfile(json.profile);
      }
      setSuccessMsg("Candidate profile saved.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Failed to save candidate profile.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleUploadCv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadingCv(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/candidate/cv", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to upload CV.");
      }
      setProfile((prev) => ({
        ...prev,
        cvFilename: json.cvFilename ?? file.name,
        hasCv: true,
      }));
      setSuccessMsg("CV uploaded to private storage.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to upload CV.");
    } finally {
      setUploadingCv(false);
    }
  };

  const handleDownloadCv = async () => {
    setErrorMsg(null);
    try {
      const res = await fetch("/api/candidate/cv", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.downloadUrl) {
        throw new Error(json.error || "Failed to generate download link.");
      }
      window.open(json.downloadUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to download CV.",
      );
    }
  };

  const handleDeleteCv = async () => {
    setDeletingCv(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch("/api/candidate/cv", { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to remove CV.");
      }
      setProfile((prev) => ({
        ...prev,
        cvFilename: null,
        hasCv: false,
      }));
      setSuccessMsg("CV removed from your profile.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to remove CV.");
    } finally {
      setDeletingCv(false);
    }
  };

  if (loading) {
    return (
      <div className="glass-panel rounded-3xl border border-sky-500/20 p-10 text-center">
        <Loader2 className="w-7 h-7 text-sky-400 animate-spin mx-auto mb-2" />
        <p className="text-xs text-slate-400">Loading candidate profile...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {migrationPending && (
        <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-xs text-amber-200 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-amber-100">
              Candidate Profile Migration Pending
            </p>
            <p className="mt-1 text-amber-200/80">
              Apply <code>20261204220500_ethiogateway_jobs_platform.sql</code>{" "}
              to enable candidate profile and private CV storage.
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

      {/* Private CV / Resume Storage Card */}
      <div className="glass-panel rounded-3xl border border-sky-500/20 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-sky-400" />
              <span>Private CV / Resume</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Upload a PDF or Word document (max 5 MB). Stored privately and
              shared only when you attach it to a job application.
            </p>
          </div>

          <label className="btn-metallic px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer self-start sm:self-auto">
            {uploadingCv ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            <span>{profile.hasCv ? "Replace CV" : "Upload CV"}</span>
            <input
              type="file"
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={handleUploadCv}
              disabled={uploadingCv || migrationPending}
              className="hidden"
            />
          </label>
        </div>

        {profile.hasCv && profile.cvFilename ? (
          <div className="rounded-2xl bg-slate-950/60 border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <FileText className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-white">
                  {profile.cvFilename}
                </p>
                <p className="text-[11px] text-emerald-300">
                  Stored securely in private candidate-cvs bucket
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadCv}
                className="px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-xs font-semibold text-sky-200 inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>
              <button
                type="button"
                onClick={handleDeleteCv}
                disabled={deletingCv}
                className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-xs font-semibold text-rose-200 inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{deletingCv ? "Removing..." : "Remove"}</span>
              </button>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-400 italic">
            No CV uploaded yet.
          </p>
        )}
      </div>

      {/* Professional Profile Form */}
      <form
        onSubmit={handleSaveProfile}
        className="glass-panel rounded-3xl border border-sky-500/20 p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white">
              Professional Profile
            </h3>
            <p className="text-xs text-slate-400">
              Keep your career summary ready for EthioGatewayJobs opportunities.
            </p>
          </div>
          <Link
            href="/employer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:text-sky-300"
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Hiring? Open Employer Portal</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
              Professional Headline
            </label>
            <input
              type="text"
              value={profile.headline}
              onChange={(e) =>
                setProfile({ ...profile, headline: e.target.value })
              }
              placeholder="e.g., Certified Accountant / Full-Stack Developer"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
              Preferred Industry
            </label>
            <select
              value={profile.preferredIndustry}
              onChange={(e) =>
                setProfile({ ...profile, preferredIndustry: e.target.value })
              }
              className="w-full px-3.5 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
            >
              <option value="">Any Industry</option>
              {JOB_INDUSTRIES.map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
              Location
            </label>
            <input
              type="text"
              value={profile.location}
              onChange={(e) =>
                setProfile({ ...profile, location: e.target.value })
              }
              placeholder="Addis Ababa, Ethiopia"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
              Key Skills
            </label>
            <input
              type="text"
              value={profile.skills}
              onChange={(e) =>
                setProfile({ ...profile, skills: e.target.value })
              }
              placeholder="e.g., Financial Modeling, Project Management, AutoCAD"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
            Bio / Career Summary
          </label>
          <textarea
            rows={3}
            value={profile.bio}
            onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
            placeholder="Brief overview of your background and career goals..."
            className="w-full px-3.5 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
              Experience Summary
            </label>
            <textarea
              rows={3}
              value={profile.experienceSummary}
              onChange={(e) =>
                setProfile({ ...profile, experienceSummary: e.target.value })
              }
              placeholder="Previous roles, companies, and achievements..."
              className="w-full px-3.5 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
              Education & Certifications
            </label>
            <textarea
              rows={3}
              value={profile.educationSummary}
              onChange={(e) =>
                setProfile({ ...profile, educationSummary: e.target.value })
              }
              placeholder="Degrees, diplomas, and professional certifications..."
              className="w-full px-3.5 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || migrationPending}
            className="btn-metallic px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 disabled:opacity-50"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Save Candidate Profile</span>
          </button>
        </div>
      </form>
    </div>
  );
}
