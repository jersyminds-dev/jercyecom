export type Badge = "featured" | "bestseller" | "new";

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  imageAlt?: string;
  displayOrder?: number;
  isActive?: boolean;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Subcategory {
  id: string;
  name: string;
  slug?: string;
  categoryId: string;
  menuGroup?: string;
  description?: string;
  image?: string;
  imageAlt?: string;
  displayOrder?: number;
  isActive?: boolean;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CatalogSnapshot {
  products: Product[];
  categories: Category[];
  subcategories: Subcategory[];
}

export interface ClientShowcaseItem {
  id: string;
  name: string;
  image: string;
  caption?: string;
  displayOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CertificateShowcaseItem {
  id: string;
  name: string;
  image: string;
  caption?: string;
  displayOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CatalogueItem {
  id: string;
  name: string;
  pdfUrl?: string;
  pdfFileId?: string;
  pdfData?: string;
  displayOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductVariant {
  id: string;
  size: string;
  color: string;
  sku: string;
  barcode?: string;
  originalPrice: number;
  salePrice: number;
  stockQuantity: number;
  lowStockThreshold: number;
  weight?: number;
  isActive: boolean;
}

export type StockTransactionType =
  | "Initial Stock"
  | "Purchase"
  | "Sale"
  | "Customer Return"
  | "Damaged Stock"
  | "Manual Adjustment"
  | "Stock Correction";

export const STOCK_TRANSACTION_TYPES: StockTransactionType[] = [
  "Initial Stock",
  "Purchase",
  "Sale",
  "Customer Return",
  "Damaged Stock",
  "Manual Adjustment",
  "Stock Correction",
];

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  variantId: string;
  sku: string;
  size: string;
  color: string;
  previousStock: number;
  changedQuantity: number;
  newStock: number;
  transactionType: StockTransactionType;
  reason: string;
  userId: string;
  createdAt: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  categoryId?: string;
  categorySlug: string;
  subcategoryId?: string;
  sku?: string;
  barcode?: string;
  price: number;
  comparePrice?: number;
  images: string[];
  description: string;
  fabric?: string;
  sizeLength?: string;
  model?: string;
  sizes: string[];
  colors: string[];
  colorImages?: Record<string, string>;
  colorGalleryImages?: Record<string, string[]>;
  badges: Badge[];
  offerTitle?: string;
  tags?: string[];
  hasSizes?: boolean;
  variants?: ProductVariant[];
  totalStock?: number;
  featured?: boolean;
  newProduct?: boolean;
  premiumProduct?: boolean;
  trendingProduct?: boolean;
  liveSpecial?: boolean;
  limitedOffer?: boolean;
  prebookingEnabled?: boolean;
  rating?: number;
  reviews?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CartItem {
  productId: string;
  variantId?: string;
  sku?: string;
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
  variantId?: string;
  sku?: string;
  name: string;
  image: string;
  price: number;
  originalPrice?: number;
  size: string;
  color: string;
  qty: number;
}

export type OrderStatus =
  | "Pending Confirmation"
  | "Confirmed"
  | "Processing"
  | "Dispatched"
  | "Delivered"
  | "Cancelled"
  | "New"
  | "In Production"
  | "Shipped"
  | "Completed";

export const ORDER_STATUSES: OrderStatus[] = [
  "Pending Confirmation",
  "Confirmed",
  "Processing",
  "Dispatched",
  "Delivered",
  "Cancelled",
];

export interface Order {
  id: string;
  createdAt: string;
  status: OrderStatus;
  customer: CustomerInfo;
  items: OrderItem[];
  subtotal: number;
  originalSubtotal?: number;
  discount?: number;
  shipping: number;
  total: number;
}

export interface ContactMessage {
  id: string;
  name: string;
  phone: string;
  email: string;
  description: string;
  createdAt: string;
}

export type TestimonialStatus = "pending" | "approved";

export interface Testimonial {
  id: string;
  name: string;
  team?: string;
  role?: string;
  email?: string;
  phone?: string;
  content: string;
  rating?: number;
  photo?: string;
  status: TestimonialStatus;
  createdAt: string;
  approvedAt?: string;
}

export type PublicTestimonial = Pick<
  Testimonial,
  "id" | "name" | "team" | "role" | "content" | "rating" | "photo" | "createdAt"
>;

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
  "Lower Logo",
  "Lower Left",
  "Lower Right",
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
  productId?: string;
  productName?: string;
  kitColor?: string;
  primaryColor: string;
  secondaryColor: string;
  logoDataUrl?: string;
  designImageDataUrl?: string;
  colorReferenceDataUrl?: string;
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
  homeCategoryTitle: string;
  homeCategorySubtitle: string;
  homeCategoryIds?: string[];
  contactEmail: string;
  contactPhone: string;
  contactAddress: string;
  freeShippingAbove: number;
}

export const SIZE_OPTIONS = ["S", "M", "L", "XL", "XXL", "XXXL"] as const;
