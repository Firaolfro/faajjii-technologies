export const JOB_INDUSTRIES = [
  "Technology & Engineering",
  "Business, Finance & Administration",
  "Healthcare & Medical",
  "Education & Training",
  "Manufacturing & Industrial",
  "Construction & Real Estate",
  "Hospitality, Tourism & Services",
  "Agriculture & Agribusiness",
  "Logistics, Transport & Supply Chain",
  "Sales, Retail & Marketing",
  "Government, NGO & Development",
  "Legal, Media & Creative",
  "Skilled Trades & Technical Services",
  "Other",
] as const;

export const EMPLOYMENT_TYPES = [
  "Full-time",
  "Part-time",
  "Contract",
  "Temporary",
  "Internship",
  "Remote",
] as const;

export const EXPERIENCE_LEVELS = [
  "Entry-Level",
  "Mid-Level",
  "Senior",
  "Executive",
  "Internship / Graduate",
] as const;

export const JOB_STATUSES = [
  "draft",
  "published",
  "closed",
  "archived",
] as const;

export const JOB_MODERATION_STATUSES = [
  "pending",
  "approved",
  "rejected",
] as const;

export const EMPLOYER_VERIFICATION_STATUSES = [
  "pending",
  "verified",
  "suspended",
] as const;

export type JobIndustry = (typeof JOB_INDUSTRIES)[number];
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];
export type JobStatus = (typeof JOB_STATUSES)[number];
export type JobModerationStatus = (typeof JOB_MODERATION_STATUSES)[number];
export type EmployerVerificationStatus =
  (typeof EMPLOYER_VERIFICATION_STATUSES)[number];

export interface JobListing {
  id: string;
  employerId: string;
  title: string;
  company: string;
  employerVerified: boolean;
  industry: string;
  profession: string;
  employmentType: EmploymentType;
  experienceLevel: ExperienceLevel;
  location: string;
  salaryRange: string;
  description: string;
  requirements: string;
  applicationDeadline: string | null;
  status: JobStatus;
  moderationStatus: JobModerationStatus;
  createdAt: string;
}

export interface EmployerProfile {
  id: string;
  ownerUserId: string;
  companyName: string;
  industry: string;
  location: string;
  website: string;
  description: string;
  contactEmail: string;
  contactPhone: string;
  verificationStatus: EmployerVerificationStatus;
  createdAt: string;
}

export interface CandidateProfile {
  userId: string;
  headline: string;
  bio: string;
  skills: string;
  experienceSummary: string;
  educationSummary: string;
  location: string;
  preferredIndustry: string;
  cvFilename: string | null;
  hasCv: boolean;
  updatedAt: string | null;
}
