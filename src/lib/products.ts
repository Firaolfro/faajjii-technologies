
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
