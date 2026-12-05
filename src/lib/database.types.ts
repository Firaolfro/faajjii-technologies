import type {
  StoreOrder,
  OrderItem,
  ServiceInquiry,
  JobApplication,
} from "./types";

export interface OrderRow {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  delivery_subcity: string;
  payment_method: string;
  items: OrderItem[] | string;
  total_amount: number | string;
  status: StoreOrder["status"];
  created_at: string | null;
}

export interface InquiryRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  service_type: string;
  budget: string | null;
  details: string | null;
  status: ServiceInquiry["status"];
  proposal_summary?: string | null;
  quoted_amount_etb?: number | string | null;
  created_at: string | null;
  updated_at?: string | null;
}

export interface AdminInquiryRow extends InquiryRow {
  admin_notes?: string | null;
}

export interface ApplicationRow {
  id: string;
  job_id: string;
  job_title: string;
  company: string;
  applicant_name: string;
  email: string;
  phone: string;
  cover_note: string | null;
  status: JobApplication["status"];
  created_at: string | null;
}
