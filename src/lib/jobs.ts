export interface JobListing {
  id: string;
  title: string;
  company: string;
  location: string;
  type: "Full-time" | "Internship" | "Entry-Level" | "Remote";
  salary: string;
  postedDate: string;
  tags: string[];
  description: string;
}

export const sampleJobs: JobListing[] = [
  {
    id: "j1",
    title: "Junior React / Next.js Developer",
    company: "Faajji Technologies (Software Division)",
    location: "Bole, Addis Ababa",
    type: "Full-time",
    salary: "25,000 - 40,000 ETB / month",
    postedDate: "2 days ago",
    tags: ["React", "TypeScript", "Tailwind CSS", "Next.js"],
    description: "Join our core software team building enterprise ERPs, e-commerce, and high-performance client web applications.",
  },
  {
    id: "j2",
    title: "IT Support & Network Maintenance Intern",
    company: "Ethio-Fintech Solutions",
    location: "Kazanchis, Addis Ababa",
    type: "Internship",
    salary: "12,000 ETB stipend / month",
    postedDate: "Just now",
    tags: ["Cisco", "Hardware", "Networking", "Fresh Graduate"],
    description: "Opportunity for recent university graduates to gain hands-on experience in corporate networking, switch configurations, and hardware troubleshooting.",
  },
  {
    id: "j3",
    title: "ERP & Accounting Systems Assistant",
    company: "Habesha Commercial Trading",
    location: "Mercato / Addis Ababa",
    type: "Entry-Level",
    salary: "18,000 - 28,000 ETB / month",
    postedDate: "3 days ago",
    tags: ["Accounting", "ERP", "Excel", "Inventory"],
    description: "Assist in deploying and managing business management systems, stock reconciliation, and Ethiopian tax invoicing workflows.",
  },
  {
    id: "j4",
    title: "Mobile App Developer (Flutter / React Native)",
    company: "AfroTech Digital Ventures",
    location: "Addis Ababa / Hybrid",
    type: "Full-time",
    salary: "35,000 - 55,000 ETB / month",
    postedDate: "1 week ago",
    tags: ["Flutter", "Dart", "Firebase", "REST APIs"],
    description: "Develop cutting-edge mobile commerce and logistics tracking apps for the Ethiopian regional market.",
  },
];
