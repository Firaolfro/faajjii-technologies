-- ==============================================================================
-- FAAJJI TECHNOLOGIES: PRODUCTION POSTGRESQL DATABASE SCHEMA
-- Run this in your Supabase Project -> SQL Editor -> Click 'Run'
-- ==============================================================================

-- 1. Hardware Store Orders Table
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  order_number TEXT UNIQUE NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  delivery_subcity TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  items JSONB NOT NULL,
  total_amount NUMERIC NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Corporate Software RFPs & Inquiries Table
CREATE TABLE IF NOT EXISTS inquiries (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  service_type TEXT NOT NULL,
  budget TEXT,
  details TEXT,
  status TEXT NOT NULL DEFAULT 'New',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. EthioGatewayJobs Candidate Applications Table
CREATE TABLE IF NOT EXISTS job_applications (
  id TEXT PRIMARY KEY,
  job_id TEXT NOT NULL,
  job_title TEXT NOT NULL,
  company TEXT NOT NULL,
  applicant_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  cover_note TEXT,
  status TEXT NOT NULL DEFAULT 'Under Review',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security (RLS)
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_applications ENABLE ROW LEVEL SECURITY;

-- Allow Public Access for Demo / Client Usage
CREATE POLICY "Allow public read access on orders" ON orders FOR SELECT USING (true);
CREATE POLICY "Allow public insert on orders" ON orders FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on orders" ON orders FOR UPDATE USING (true);

CREATE POLICY "Allow public read access on inquiries" ON inquiries FOR SELECT USING (true);
CREATE POLICY "Allow public insert on inquiries" ON inquiries FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on inquiries" ON inquiries FOR UPDATE USING (true);

CREATE POLICY "Allow public read access on job_applications" ON job_applications FOR SELECT USING (true);
CREATE POLICY "Allow public insert on job_applications" ON job_applications FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on job_applications" ON job_applications FOR UPDATE USING (true);

-- Insert Initial Real Demo Seed Records
INSERT INTO orders (id, order_number, customer_name, customer_phone, delivery_subcity, payment_method, items, total_amount, status)
VALUES 
  ('ord-1', 'FJ-948211', 'Dawit Haile', '+251 911 445 678', 'Bole, Addis Ababa', 'Chapa (Telebirr)', '[{"id":"p1","name":"Dell Latitude 5440","price":118000,"quantity":1}]'::jsonb, 118000, 'Processing'),
  ('ord-2', 'FJ-812390', 'Tigist Alemu', '+251 922 987 123', 'Kirkos, Addis Ababa', 'Cash on Delivery', '[{"id":"p2","name":"HP LaserJet Pro MFP","price":74500,"quantity":1}]'::jsonb, 74500, 'Out for Delivery')
ON CONFLICT (id) DO NOTHING;

INSERT INTO inquiries (id, name, email, phone, service_type, budget, details, status)
VALUES
  ('inq-1', 'Abyssinia Logistics PLC', 'contact@abyssinialogistics.et', '+251 911 556 677', 'Business Management System (ERP)', '150,000 - 400,000 ETB', 'Centralized fleet, warehouse inventory and billing management system.', 'New'),
  ('inq-2', 'Hillside Academy', 'admin@hillsideacademy.edu.et', '+251 912 334 455', 'School / Hotel Management', '50,000 - 150,000 ETB', 'Student records, tuition tracking and SMS notifications.', 'Proposal Sent')
ON CONFLICT (id) DO NOTHING;
