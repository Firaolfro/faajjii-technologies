export const VALID_SERVICE_TYPES = [
  "Business Management System (ERP)",
  "Custom Corporate Website",
  "Mobile App (Android/iOS)",
  "AI Workflow & Chatbot",
  "School / Hotel Management",
  "Graphics, Branding & Digital Media",
  "IT Support, Maintenance & Security Assessment",
  "Hardware Bulk Procurement",
  "Web Development",
  "Mobile App Development",
  "Network Setup & IT Infrastructure",
  "ERP & Business Software",
  "CCTV & Security Systems",
  "IT Consulting",
  "Other",
] as const;

export type ServiceTypeOption = (typeof VALID_SERVICE_TYPES)[number];

export const BUDGET_OPTIONS = [
  "Flexible / Not sure yet",
  "Under 50,000 ETB",
  "50,000 - 150,000 ETB",
  "150,000 - 400,000 ETB",
  "150,000 - 500,000 ETB",
  "400,000+ ETB (Enterprise)",
  "500,000+ ETB",
] as const;

export interface ServiceCatalogItem {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  audience: string;
  availability: "Available" | "By Consultation";
  defaultServiceType: ServiceTypeOption;
  items: string[];
  note?: string;
}

export const SERVICE_CATALOG: ServiceCatalogItem[] = [
  {
    id: "web",
    code: "A",
    title: "Websites & Web Applications",
    subtitle: "Modern web presence and custom portals",
    audience: "Businesses, institutions, and growing organizations",
    availability: "Available",
    defaultServiceType: "Custom Corporate Website",
    items: [
      "Business and corporate websites",
      "E-commerce and online platforms",
      "Customer portals and web applications",
      "Custom web-based business solutions",
    ],
  },
  {
    id: "mobile",
    code: "B",
    title: "Android & iOS Mobile Applications",
    subtitle: "Mobile experiences connected to your operations",
    audience: "Retail, logistics, field teams, and service providers",
    availability: "Available",
    defaultServiceType: "Mobile App (Android/iOS)",
    items: [
      "Android applications",
      "iOS applications",
      "Cross-platform applications",
      "Mobile solutions integrated with business systems",
    ],
  },
  {
    id: "erp",
    code: "C",
    title: "Business Systems, ERP & Enterprise Solutions",
    subtitle: "Structured operational software for Ethiopian teams",
    audience: "SMEs, schools, hotels, and multi-branch enterprises",
    availability: "Available",
    defaultServiceType: "Business Management System (ERP)",
    items: [
      "Inventory, sales, and accounting workflows",
      "HR and payroll management",
      "School and hotel management systems",
      "Custom ERP and enterprise applications",
    ],
  },
  {
    id: "ai",
    code: "D",
    title: "AI, Automation & Intelligent Systems",
    subtitle: "Practical workflow automation and AI integration",
    audience: "Organizations streamlining repetitive processes",
    availability: "Available",
    defaultServiceType: "AI Workflow & Chatbot",
    items: [
      "Business process automation",
      "AI-powered applications and chatbots",
      "Intelligent workflows and document search",
      "Data-driven business solutions",
    ],
  },
  {
    id: "media",
    code: "E",
    title: "Graphics, Branding & Digital Media",
    subtitle: "Visual identity and promotional assets",
    audience: "New brands, product launches, and corporate teams",
    availability: "By Consultation",
    defaultServiceType: "Graphics, Branding & Digital Media",
    items: [
      "Brand identity and visual communication",
      "Logo and brand asset development",
      "Marketing and promotional designs",
      "Digital media and creative content",
    ],
  },
  {
    id: "support",
    code: "F",
    title: "IT Support, Maintenance & Authorized Security Assessments",
    subtitle: "Infrastructure care and authorized security reviews",
    audience: "Offices, schools, and organizations requiring IT guidance",
    availability: "By Consultation",
    defaultServiceType: "IT Support, Maintenance & Security Assessment",
    items: [
      "IT consulting and troubleshooting",
      "Network and infrastructure support",
      "System maintenance and reliability checks",
      "Authorized security assessments and recommendations",
    ],
    note: "Offered by consultation; security assessments require explicit authorization and scoped agreement.",
  },
];
