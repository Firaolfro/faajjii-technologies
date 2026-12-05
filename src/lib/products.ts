export type HardwareCategory =
  | "laptops"
  | "peripherals"
  | "networking"
  | "printers";

export type HardwareImageIcon =
  | "laptop"
  | "printer"
  | "wifi"
  | "headphones"
  | "package";

export const VALID_HARDWARE_CATEGORIES: readonly HardwareCategory[] = [
  "laptops",
  "peripherals",
  "networking",
  "printers",
];

export const VALID_HARDWARE_IMAGE_ICONS: readonly HardwareImageIcon[] = [
  "laptop",
  "printer",
  "wifi",
  "headphones",
  "package",
];

export interface HardwareProduct {
  id: string;
  name: string;
  slug: string;
  category: HardwareCategory;
  price: number;
  originalPrice: number | null;
  specs: string;
  warranty: string;
  stockQuantity: number;
  inStock: boolean;
  imageUrl: string | null;
  imageIcon: HardwareImageIcon;
}

export interface AdminHardwareProduct extends HardwareProduct {
  isActive: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

export function slugifyProductName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}
