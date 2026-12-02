export type Badge = "featured" | "bestseller" | "new";

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string;
}

export interface Subcategory {
  id: string;
  name: string;
  categoryId: string;
  menuGroup?: string;
}

export interface CatalogSnapshot {
  products: Product[];
  categories: Category[];
  subcategories: Subcategory[];
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  categorySlug: string;
  subcategoryId?: string;
  price: number;
  comparePrice?: number;
  images: string[];
  description: string;
  fabric?: string;
  sizes: string[];
  colors: string[];
  badges: Badge[];
}

export interface CartItem {
  productId: string;
  size: string;
  color: string;
  qty: number;
}

export interface WishlistItem {
  productId: string;
}

export interface CustomerInfo {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  image: string;
  price: number;
  size: string;
  color: string;
  qty: number;
}

export type OrderStatus =
  "New" | "Confirmed" | "In Production" | "Shipped" | "Completed" | "Cancelled";

export const ORDER_STATUSES: OrderStatus[] = [
  "New",
  "Confirmed",
  "In Production",
  "Shipped",
  "Completed",
  "Cancelled",
];

export interface Order {
  id: string;
  createdAt: string;
  status: OrderStatus;
  customer: CustomerInfo;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
}

export interface TeamMember {
  id: string;
  name: string;
  number: string;
  size: string;
  color: string;
}

export const LOGO_PLACEMENTS = [
  "Front Left Chest",
  "Front Right Chest",
  "Centre Chest",
  "Left Sleeve",
  "Right Sleeve",
  "Back Side",
] as const;

export type LogoPlacement = (typeof LOGO_PLACEMENTS)[number];

export const JERSEY_TYPES = [
  "Cricket Jersey",
  "Football Jersey",
  "Basketball Jersey",
  "Volleyball Jersey",
  "Kabaddi Jersey",
  "Sports T-Shirt",
  "Full Tracksuit",
] as const;

export type JerseyType = (typeof JERSEY_TYPES)[number];

export interface CustomOrder {
  id: string;
  createdAt: string;
  status: OrderStatus;
  customizationType?: "team" | "single";
  customer: CustomerInfo;
  teamName: string;
  jerseyNumber?: string;
  categorySlug: string;
  jerseyType: string;
  primaryColor: string;
  secondaryColor: string;
  logoDataUrl?: string;
  logoPlacement: string;
  members: TeamMember[];
  totalQty: number;
  perPiecePrice: number;
  estimatedTotal: number;
  notes?: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  orderCount: number;
  totalSpent: number;
  lastOrderAt: string;
  orderIds: string[];
}

export interface WebsiteSettings {
  announcement: string;
  heroTitle: string;
  heroSubtitle: string;
  contactEmail: string;
  contactPhone: string;
  contactAddress: string;
  freeShippingAbove: number;
}

export const SIZE_OPTIONS = ["S", "M", "L", "XL", "XXL"] as const;
