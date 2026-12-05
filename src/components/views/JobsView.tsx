"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  Download,
  FileText,
  Filter,
  Loader2,
  MapPin,
  MessageSquare,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import {
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVELS,
  JOB_INDUSTRIES,
  type CandidateProfile,
  type JobListing,
} from "@/lib/jobs";
import { MotionReveal } from "@/components/ui/MotionReveal";

const interviewQuestions = [
  {
    q: "Tell me about a challenging project or responsibility in your field and how you handled it.",
    tip: "Use the STAR method (Situation, Task, Action, Result) and highlight measurable outcomes.",
  },
  {
    q: "How do you prioritize tasks when managing tight deadlines or competing demands?",
    tip: "Explain how you assess urgency, communicate with stakeholders, and maintain quality.",
  },
  {
    q: "Why do you want to join our organization and contribute to this role?",
    tip: "Connect your practical skills and work ethic to the employer's industry and goals in Ethiopia.",
  },
];

export function JobsView() {
  const [activeTab, setActiveTab] = useState<"jobs" | "cv" | "interview">(
    "jobs",
  );

  // Marketplace data & filters
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [jobsError, setJobsError] = useState<string | null>(null);
  const [migrationPending, setMigrationPending] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIndustry, setSelectedIndustry] = useState("all");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedLevel, setSelectedLevel] = useState("all");
  const [locationFilter, setLocationFilter] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "deadline">("newest");

  // Modals
  const [detailJob, setDetailJob] = useState<JobListing | null>(null);
  const [applyingJob, setApplyingJob] = useState<JobListing | null>(null);
  const [candidateProfile, setCandidateProfile] =
    useState<CandidateProfile | null>(null);
  const [attachProfileCv, setAttachProfileCv] = useState(true);

  const [appForm, setAppForm] = useState({
    name: "",
    email: "",
    phone: "",
    coverNote: "",
  });
  const [submittingApp, setSubmittingApp] = useState(false);
  const [appError, setAppError] = useState<string | null>(null);
  const [appSuccess, setAppSuccess] = useState<string | null>(null);

  // CV Builder State
  const [cvData, setCvData] = useState({
    fullName: "",
    title: "",
    email: "",
    phone: "",
    location: "Addis Ababa, Ethiopia",
    summary: "",
    skills: "",
    experience: "",
    education: "",
  });

  // Interview Simulator State
  const [qIndex, setQIndex] = useState(0);
  const [answerDraft, setAnswerDraft] = useState("");
  const [showTip, setShowTip] = useState(false);

  const fetchJobs = useCallback(async () => {
    setLoadingJobs(true);
    setJobsError(null);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set("q", searchQuery.trim());
      if (selectedIndustry !== "all") params.set("industry", selectedIndustry);
      if (selectedType !== "all") params.set("employmentType", selectedType);
      if (selectedLevel !== "all")
        params.set("experienceLevel", selectedLevel);
      if (locationFilter.trim())
        params.set("location", locationFilter.trim());
      params.set("sort", sortBy);

      const res = await fetch(`/api/jobs?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to load job listings.");
      }
      setMigrationPending(Boolean(json.migrationPending));
      setJobs(Array.isArray(json.jobs) ? json.jobs : []);
    } catch (err) {
      setJobsError(
        err instanceof Error ? err.message : "Failed to load job listings.",
      );
    } finally {
      setLoadingJobs(false);
    }
  }, [
    searchQuery,
    selectedIndustry,
    selectedType,
    selectedLevel,
    locationFilter,
    sortBy,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchJobs();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchJobs]);

  // Check if user is signed in and has a candidate profile/CV
  useEffect(() => {
    let active = true;
    fetch("/api/candidate/profile", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json?.profile) {
          setCandidateProfile(json.profile);
          setAttachProfileCv(Boolean(json.profile.hasCv));
        }
      })
      .catch(() => {
        // Guest visitor — ignore
      });
    return () => {
      active = false;
    };
  }, []);

  const openApplyModal = (job: JobListing) => {
    setDetailJob(null);
    setApplyingJob(job);
    setAppError(null);
    setAppSuccess(null);
    setAttachProfileCv(Boolean(candidateProfile?.hasCv));
  };

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyingJob) return;
    setSubmittingApp(true);
    setAppError(null);

    try {
      const res = await fetch("/api/job-applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: applyingJob.id,
          applicantName: appForm.name,
          email: appForm.email,
          phone: appForm.phone,
          coverNote: appForm.coverNote,
          attachProfileCv: Boolean(
            candidateProfile?.hasCv && attachProfileCv,
          ),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to submit application.");
      }
      setAppSuccess(
        `Application submitted for ${applyingJob.title} at ${applyingJob.company}.`,
      );
      setAppForm({ name: "", email: "", phone: "", coverNote: "" });
    } catch (err) {
      setAppError(
        err instanceof Error ? err.message : "Failed to submit application.",
      );
    } finally {
      setSubmittingApp(false);
    }
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setSelectedIndustry("all");
    setSelectedType("all");
    setSelectedLevel("all");
    setLocationFilter("");
    setSortBy("newest");
  };

  const handleDownloadCV = () => {
    window.print();
  };

  return (
    <div className="min-h-screen pt-20 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      {/* Header Banner */}
      <MotionReveal>
        <div className="mb-10 text-center space-y-4">
          <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-400/20 text-emerald-300 text-xs font-semibold">
            <Briefcase className="w-3.5 h-3.5" />
            <span>
              EthioGatewayJobs • All-Industry Employment &amp; Career Platform
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            Connecting Talent &amp; Employers{" "}
            <span className="text-sky-400">Across Ethiopia</span>
          </h1>

          <p className="text-slate-300 max-w-2xl mx-auto text-sm sm:text-base">
            Explore verified opportunities across engineering, finance,
            healthcare, education, logistics, hospitality, skilled trades, and
            more—or manage your hiring pipeline as an employer.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/employer"
              className="btn-metallic px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2"
            >
              <Building2 className="w-4 h-4" />
              <span>Employer Portal &amp; Post a Job</span>
            </Link>
            <Link
              href="/account"
              className="px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold uppercase tracking-wider text-slate-200 inline-flex items-center gap-2 transition-colors"
            >
              <UserCheck className="w-4 h-4 text-sky-400" />
              <span>Candidate Profile &amp; CV</span>
            </Link>
          </div>
        </div>
      </MotionReveal>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap justify-center gap-2 mb-10">
        {[
          { id: "jobs", label: "Job Marketplace", icon: Briefcase },
          { id: "cv", label: "ATS CV Builder", icon: FileText },
          { id: "interview", label: "Interview Prep", icon: MessageSquare },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                active
                  ? "bg-sky-500 text-slate-950 shadow-[0_0_20px_rgba(56,189,248,0.4)]"
                  : "glass-panel text-slate-300 hover:text-white hover:border-sky-400/30"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: JOB MARKETPLACE */}
      {activeTab === "jobs" && (
        <div className="space-y-6">
          {/* Search & Filter Panel */}
          <div className="glass-panel rounded-3xl p-5 border border-white/10 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-5 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search job title, profession, or keyword..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-sky-400"
                />
              </div>

              <div className="md:col-span-4 relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                  placeholder="City or region (e.g., Addis Ababa, Hawassa)"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-sky-400"
                />
              </div>

              <div className="md:col-span-3">
                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as "newest" | "deadline")
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
                >
                  <option value="newest">Sort: Newest First</option>
                  <option value="deadline">Sort: Soonest Deadline</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={selectedIndustry}
                onChange={(e) => setSelectedIndustry(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-xs text-slate-200 focus:outline-none focus:border-sky-400"
              >
                <option value="all">All Industries</option>
                {JOB_INDUSTRIES.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>

              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-xs text-slate-200 focus:outline-none focus:border-sky-400"
              >
                <option value="all">All Employment Types</option>
                {EMPLOYMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              <select
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950/70 border border-white/10 text-xs text-slate-200 focus:outline-none focus:border-sky-400"
              >
                <option value="all">All Experience Levels</option>
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 pt-1">
              <span>
                {loadingJobs
                  ? "Searching opportunities..."
                  : `${jobs.length} open ${jobs.length === 1 ? "position" : "positions"} found`}
              </span>
              {(searchQuery ||
                selectedIndustry !== "all" ||
                selectedType !== "all" ||
                selectedLevel !== "all" ||
                locationFilter) && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="text-sky-400 hover:text-sky-300 font-semibold inline-flex items-center gap-1"
                >
                  <Filter className="w-3 h-3" />
                  <span>Reset Filters</span>
                </button>
              )}
            </div>
          </div>

          {/* Job Listings Grid */}
          {loadingJobs ? (
            <div className="glass-panel rounded-3xl p-14 text-center border border-white/10">
              <Loader2 className="w-8 h-8 text-sky-400 animate-spin mx-auto mb-3" />
              <p className="text-xs text-slate-400">
                Loading live opportunities from EthioGatewayJobs...
              </p>
            </div>
          ) : jobsError ? (
            <div className="glass-panel rounded-3xl p-10 text-center border border-rose-400/30 bg-rose-500/5 space-y-3">
              <p className="text-sm font-semibold text-rose-200">{jobsError}</p>
              <button
                type="button"
                onClick={fetchJobs}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white"
              >
                Try Again
              </button>
            </div>
          ) : jobs.length === 0 ? (
            <div className="glass-panel rounded-3xl p-12 text-center border border-white/10 space-y-4">
              <Briefcase className="w-10 h-10 text-slate-500 mx-auto" />
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-white">
                  {migrationPending
                    ? "Marketplace Database Setup Pending"
                    : "No Matching Job Openings Right Now"}
                </h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  {migrationPending
                    ? "EthioGatewayJobs tables will go live as soon as the WP4 database migration is applied."
                    : "Try adjusting your search keywords or filters, or post a new opening via the Employer Portal."}
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200"
                >
                  Clear Filters
                </button>
                <Link
                  href="/employer"
                  className="btn-metallic px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider"
                >
                  Post a Job
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {jobs.map((job, idx) => (
                <MotionReveal key={job.id} delayMs={Math.min(idx * 50, 250)}>
                  <div className="glass-panel rounded-2xl p-6 border border-white/10 hover:border-sky-400/35 transition-all flex flex-col justify-between h-full">
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <span className="px-2.5 py-1 rounded-full bg-sky-500/10 border border-sky-400/20 text-sky-300 text-[11px] font-bold">
                          {job.industry}
                        </span>
                        <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-400/20 text-emerald-300 text-[11px] font-semibold">
                          {job.employmentType}
                        </span>
                      </div>

                      <h3 className="text-xl font-bold text-white mb-1">
                        {job.title}
                      </h3>

                      <div className="flex flex-wrap items-center gap-2 text-sm text-sky-300 font-medium mb-4">
                        <span>{job.company}</span>
                        {job.employerVerified && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[10px] font-bold text-emerald-300">
                            <ShieldCheck className="w-3 h-3" />
                            Verified
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-300 mb-4">
                        <span className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          {job.location}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          {job.experienceLevel}
                        </span>
                        {job.salaryRange && (
                          <span className="flex items-center gap-1.5 text-emerald-300 font-semibold">
                            <DollarSign className="w-3.5 h-3.5 shrink-0" />
                            {job.salaryRange}
                          </span>
                        )}
                        {job.applicationDeadline && (
                          <span className="flex items-center gap-1.5 text-amber-300">
                            <Calendar className="w-3.5 h-3.5 shrink-0" />
                            Deadline: {job.applicationDeadline}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-300/90 leading-relaxed line-clamp-3 mb-5">
                        {job.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-4 border-t border-white/10">
                      <button
                        type="button"
                        onClick={() => setDetailJob(job)}
                        className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200 transition-colors"
                      >
                        View Details
                      </button>
                      <button
                        type="button"
                        onClick={() => openApplyModal(job)}
                        className="btn-metallic px-5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider"
                      >
                        Apply Now
                      </button>
                    </div>
                  </div>
                </MotionReveal>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ATS CV BUILDER */}
      {activeTab === "cv" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="glass-panel rounded-2xl p-6 border border-white/10 space-y-4">
            <h2 className="text-xl font-bold text-white flex items-center space-x-2">
              <FileText className="w-5 h-5 text-sky-400" />
              <span>ATS-Friendly CV Builder</span>
            </h2>
            <p className="text-xs text-slate-400">
              Prepare a clean, printable CV for any profession, or upload your
              existing PDF/Word CV inside{" "}
              <Link href="/account" className="text-sky-400 underline">
                Candidate Profile &amp; CV
              </Link>
              .
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Full Name"
                value={cvData.fullName}
                onChange={(e) =>
                  setCvData({ ...cvData, fullName: e.target.value })
                }
                className="px-3.5 py-2.5 rounded-xl bg-slate-900/70 border border-white/10 text-xs text-white focus:outline-none focus:border-sky-400"
              />
              <input
                type="text"
                placeholder="Professional Title"
                value={cvData.title}
                onChange={(e) =>
                  setCvData({ ...cvData, title: e.target.value })
                }
                className="px-3.5 py-2.5 rounded-xl bg-slate-900/70 border border-white/10 text-xs text-white focus:outline-none focus:border-sky-400"
              />
              <input
                type="email"
                placeholder="Email"
                value={cvData.email}
                onChange={(e) =>
                  setCvData({ ...cvData, email: e.target.value })
                }
                className="px-3.5 py-2.5 rounded-xl bg-slate-900/70 border border-white/10 text-xs text-white focus:outline-none focus:border-sky-400"
              />
              <input
                type="tel"
                placeholder="Phone (+251...)"
                value={cvData.phone}
                onChange={(e) =>
                  setCvData({ ...cvData, phone: e.target.value })
                }
                className="px-3.5 py-2.5 rounded-xl bg-slate-900/70 border border-white/10 text-xs text-white focus:outline-none focus:border-sky-400"
              />
            </div>

            <textarea
              rows={3}
              placeholder="Professional Summary..."
              value={cvData.summary}
              onChange={(e) =>
                setCvData({ ...cvData, summary: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/70 border border-white/10 text-xs text-white focus:outline-none focus:border-sky-400"
            />
            <textarea
              rows={2}
              placeholder="Core Skills (comma separated)"
              value={cvData.skills}
              onChange={(e) =>
                setCvData({ ...cvData, skills: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/70 border border-white/10 text-xs text-white focus:outline-none focus:border-sky-400"
            />
            <textarea
              rows={3}
              placeholder="Work Experience"
              value={cvData.experience}
              onChange={(e) =>
                setCvData({ ...cvData, experience: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/70 border border-white/10 text-xs text-white focus:outline-none focus:border-sky-400"
            />
            <textarea
              rows={2}
              placeholder="Education & Certifications"
              value={cvData.education}
              onChange={(e) =>
                setCvData({ ...cvData, education: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/70 border border-white/10 text-xs text-white focus:outline-none focus:border-sky-400"
            />

            <button
              type="button"
              onClick={handleDownloadCV}
              className="btn-metallic w-full py-3 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Print / Save as PDF</span>
            </button>
          </div>

          <div className="bg-white text-slate-900 rounded-2xl p-8 shadow-2xl space-y-5 font-sans">
            <div className="border-b-2 border-slate-200 pb-4">
              <h3 className="text-2xl font-bold text-slate-900">
                {cvData.fullName || "Your Full Name"}
              </h3>
              <p className="text-sm font-semibold text-sky-700">
                {cvData.title || "Professional Title"}
              </p>
              <p className="text-xs text-slate-600 mt-1">
                {cvData.location}
                {cvData.email ? ` • ${cvData.email}` : ""}
                {cvData.phone ? ` • ${cvData.phone}` : ""}
              </p>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Summary
              </h4>
              <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                {cvData.summary ||
                  "Write a concise summary of your experience, strengths, and career focus."}
              </p>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Skills
              </h4>
              <p className="text-xs text-slate-700">
                {cvData.skills || "Add your key technical and workplace skills."}
              </p>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Experience
              </h4>
              <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                {cvData.experience ||
                  "List your roles, organizations, and measurable achievements."}
              </p>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Education
              </h4>
              <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                {cvData.education ||
                  "List degrees, diplomas, and relevant certifications."}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: INTERVIEW PREP */}
      {activeTab === "interview" && (
        <div className="max-w-3xl mx-auto glass-panel rounded-3xl p-6 sm:p-8 border border-white/10 space-y-6">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-400">
              <Sparkles className="w-4 h-4" />
              Interview Practice ({qIndex + 1} / {interviewQuestions.length})
            </span>
            <button
              type="button"
              onClick={() => {
                setQIndex((prev) => (prev + 1) % interviewQuestions.length);
                setAnswerDraft("");
                setShowTip(false);
              }}
              className="text-xs font-semibold text-slate-300 hover:text-white"
            >
              Next Question →
            </button>
          </div>

          <h2 className="text-xl font-bold text-white leading-snug">
            {interviewQuestions[qIndex].q}
          </h2>

          <textarea
            rows={5}
            value={answerDraft}
            onChange={(e) => setAnswerDraft(e.target.value)}
            placeholder="Draft your structured response here..."
            className="w-full px-4 py-3 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
          />

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setShowTip((v) => !v)}
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-sky-300"
            >
              {showTip ? "Hide Coaching Tip" : "Show Coaching Tip"}
            </button>
          </div>

          {showTip && (
            <div className="rounded-2xl bg-sky-500/10 border border-sky-400/20 p-4 text-xs text-sky-200 leading-relaxed">
              {interviewQuestions[qIndex].tip}
            </div>
          )}
        </div>
      )}

      {/* JOB DETAIL MODAL */}
      {detailJob && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel rounded-3xl border border-sky-400/30 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-sky-500/10 border border-sky-400/20 text-sky-300 text-[11px] font-bold">
                    {detailJob.industry}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-400/20 text-emerald-300 text-[11px] font-semibold">
                    {detailJob.employmentType}
                  </span>
                </div>
                <h2 className="text-2xl font-extrabold text-white">
                  {detailJob.title}
                </h2>
                <p className="text-sm text-sky-300 font-medium mt-1">
                  {detailJob.company} • {detailJob.location}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailJob(null)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs bg-slate-900/60 rounded-2xl p-4 border border-white/10">
              <div>
                <span className="text-slate-400 block">Experience</span>
                <span className="font-semibold text-white">
                  {detailJob.experienceLevel}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Compensation</span>
                <span className="font-semibold text-emerald-300">
                  {detailJob.salaryRange || "Negotiable"}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Deadline</span>
                <span className="font-semibold text-amber-300">
                  {detailJob.applicationDeadline || "Open until filled"}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Role Description
              </h3>
              <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                {detailJob.description}
              </p>
            </div>

            {detailJob.requirements && (
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Qualifications &amp; Requirements
                </h3>
                <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                  {detailJob.requirements}
                </p>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDetailJob(null)}
                className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-slate-300"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => openApplyModal(detailJob)}
                className="btn-metallic px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider"
              >
                Apply for this Role
              </button>
            </div>
          </div>
        </div>
      )}

      {/* JOB APPLICATION MODAL */}
      {applyingJob && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel rounded-3xl border border-sky-400/30 max-w-lg w-full p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-white">
                  Apply: {applyingJob.title}
                </h2>
                <p className="text-xs text-sky-300 mt-0.5">
                  {applyingJob.company} • {applyingJob.location}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setApplyingJob(null)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {appSuccess ? (
              <div className="space-y-4 py-4 text-center">
                <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
                <p className="text-sm font-semibold text-white">{appSuccess}</p>
                <p className="text-xs text-slate-400">
                  Track your application status anytime from your{" "}
                  <Link href="/account" className="text-sky-400 underline">
                    Account Portal
                  </Link>
                  .
                </p>
                <button
                  type="button"
                  onClick={() => setApplyingJob(null)}
                  className="btn-metallic px-6 py-2.5 rounded-xl text-xs font-bold uppercase"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplySubmit} className="space-y-4">
                {appError && (
                  <div className="rounded-xl bg-rose-500/10 border border-rose-400/30 px-3.5 py-2.5 text-xs text-rose-200">
                    {appError}
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={appForm.name}
                    onChange={(e) =>
                      setAppForm({ ...appForm, name: e.target.value })
                    }
                    placeholder="Abebe Kebede"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                      Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={appForm.email}
                      onChange={(e) =>
                        setAppForm({ ...appForm, email: e.target.value })
                      }
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                      Phone *
                    </label>
                    <input
                      type="tel"
                      required
                      value={appForm.phone}
                      onChange={(e) =>
                        setAppForm({ ...appForm, phone: e.target.value })
                      }
                      placeholder="+251 911..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-300 mb-1">
                    Cover Note / Summary
                  </label>
                  <textarea
                    rows={3}
                    value={appForm.coverNote}
                    onChange={(e) =>
                      setAppForm({ ...appForm, coverNote: e.target.value })
                    }
                    placeholder="Briefly highlight your relevant experience..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-white focus:outline-none focus:border-sky-400"
                  />
                </div>

                {candidateProfile?.hasCv ? (
                  <label className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/20 text-xs text-emerald-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={attachProfileCv}
                      onChange={(e) => setAttachProfileCv(e.target.checked)}
                      className="rounded border-emerald-400"
                    />
                    <span>
                      Attach my saved CV (
                      <strong>{candidateProfile.cvFilename}</strong>)
                    </span>
                  </label>
                ) : (
                  <p className="text-[11px] text-slate-400">
                    Want to attach a PDF/Word CV? Upload one in your{" "}
                    <Link href="/account" className="text-sky-400 underline">
                      Candidate Profile
                    </Link>{" "}
                    first.
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submittingApp}
                  className="btn-metallic w-full py-3 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {submittingApp ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>Submit Application</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
