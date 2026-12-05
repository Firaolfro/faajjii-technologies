export const PAYMENT_DIVISIONS = [
  "hardware_store",
  "software_solutions",
  "ethiogateway_jobs",
  "general",
] as const;

export const PAYMENT_PROVIDERS = [
  "cash_on_delivery",
  "chapa",
  "bank_transfer",
  "manual",
] as const;

export const PAYMENT_STATUSES = [
  "pending",
  "successful",
  "failed",
  "cancelled",
  "refunded",
] as const;

export type PaymentDivision = (typeof PAYMENT_DIVISIONS)[number];
export type PaymentProvider = (typeof PAYMENT_PROVIDERS)[number];
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export interface PaymentRecord {
  id: string;
  userId: string | null;
  division: PaymentDivision;
  referenceType: "order" | "inquiry" | "job_service" | "general";
  referenceId: string | null;
  provider: PaymentProvider;
  txRef: string;
  providerTxId: string | null;
  amountEtb: number;
  currency: "ETB";
  status: PaymentStatus;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  verifiedAt: string | null;
  createdAt: string;
}

export const SUPPORT_DIVISIONS = [
  "Software Development & Digital Solutions",
  "Technology Hardware & IT Infrastructure",
  "EthioGatewayJobs",
  "General & Billing",
] as const;

export const SUPPORT_PRIORITIES = ["low", "normal", "high", "urgent"] as const;

export const SUPPORT_STATUSES = [
  "open",
  "in_progress",
  "waiting_customer",
  "resolved",
  "closed",
] as const;

export type SupportDivision = (typeof SUPPORT_DIVISIONS)[number];
export type SupportPriority = (typeof SUPPORT_PRIORITIES)[number];
export type SupportStatus = (typeof SUPPORT_STATUSES)[number];

export interface CustomerSupportTicket {
  id: string;
  division: SupportDivision;
  category: string;
  priority: SupportPriority;
  status: SupportStatus;
  subject: string;
  description: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string | null;
  relatedReference: string | null;
  attachmentNote: string | null;
  customerResponse: string;
  respondedAt: string | null;
  createdAt: string;
}

export interface AdminSupportTicket extends CustomerSupportTicket {
  userId: string | null;
  internalNotes: string;
  updatedAt: string;
}

export function isChapaConfigured(): boolean {
  return Boolean(process.env.CHAPA_SECRET_KEY?.trim());
}
