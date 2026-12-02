import { useSyncExternalStore } from "react";
import type {
  CartItem,
  Category,
  CustomOrder,
  Customer,
  CustomerInfo,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  WebsiteSettings,
} from "./types";
import { JERZOVA_ADMIN_CREDENTIALS } from "./types";
import {
  SEED_CATEGORIES,
  SEED_CUSTOM_ORDERS,
  SEED_ORDERS,
  SEED_PRODUCTS,
  SEED_SETTINGS,
} from "./seed";

const KEYS = {
  products: "jerzova_products",
  categories: "jerzova_categories",
  cart: "jerzova_cart",
  wishlist: "jerzova_wishlist",
  orders: "jerzova_orders",
  customOrders: "jerzova_custom_orders",
  settings: "jerzova_settings",
  adminSession: "jerzova_admin_session",
};

export const SHIPPING_FLAT = 99;

function load<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function save<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full (e.g. very large uploaded images) — keep the in-memory state working.
  }
}

interface StoreState {
  products: Product[];
  categories: Category[];
  cart: CartItem[];
  wishlist: string[];
  orders: Order[];
  customOrders: CustomOrder[];
  settings: WebsiteSettings;
}

const listeners = new Set<() => void>();
const savedProducts = load(KEYS.products, SEED_PRODUCTS);
const previousDefaultAddress =
  "JERZOVA Sportswear, Plot 14, Textile Park Road, Surat, Gujarat 395002";
const savedSettings = load(KEYS.settings, SEED_SETTINGS);
const settingsWithCurrentBrand =
  savedSettings.contactAddress === previousDefaultAddress
    ? { ...savedSettings, contactAddress: SEED_SETTINGS.contactAddress }
    : savedSettings;
const productsWithoutPlaceholderHero = savedProducts.map((product) => {
  const isSeedProduct = SEED_PRODUCTS.some((seedProduct) => seedProduct.id === product.id);
  if (!isSeedProduct || !product.images.includes("/images/hero.jpg")) return product;
  return { ...product, images: product.images.filter((image) => image !== "/images/hero.jpg") };
});

const serverState: StoreState = {
  products: SEED_PRODUCTS,
  categories: SEED_CATEGORIES,
  cart: [],
  wishlist: [],
  orders: SEED_ORDERS,
  customOrders: SEED_CUSTOM_ORDERS,
  settings: SEED_SETTINGS,
};

let state: StoreState = {
  products: productsWithoutPlaceholderHero,
  categories: load(KEYS.categories, SEED_CATEGORIES),
  cart: load(KEYS.cart, []),
  wishlist: load(KEYS.wishlist, []),
  orders: load(KEYS.orders, SEED_ORDERS),
  customOrders: load(KEYS.customOrders, SEED_CUSTOM_ORDERS),
  settings: settingsWithCurrentBrand,
};

// Seed every collection on first visit so admin + storefront share the same demo data.
if (typeof window !== "undefined") {
  if (productsWithoutPlaceholderHero.some((product, index) => product !== savedProducts[index])) {
    save(KEYS.products, productsWithoutPlaceholderHero);
  }
  if (settingsWithCurrentBrand !== savedSettings) save(KEYS.settings, settingsWithCurrentBrand);
  for (const [key, value] of [
    [KEYS.products, state.products],
    [KEYS.categories, state.categories],
    [KEYS.orders, state.orders],
    [KEYS.customOrders, state.customOrders],
    [KEYS.settings, state.settings],
  ] as const) {
    if (window.localStorage.getItem(key) === null) save(key, value);
  }
}

function commit(patch: Partial<StoreState>) {
  state = { ...state, ...patch };
  for (const [key, value] of Object.entries(patch)) {
    save(KEYS[key as keyof typeof KEYS] ?? key, value);
  }
  for (const fn of listeners) fn();
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useStore(): StoreState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => serverState,
  );
}

/* ---------- selectors ---------- */

export function getProduct(state: StoreState, slug: string): Product | undefined {
  return state.products.find((p) => p.slug === slug);
}

export function getCategory(state: StoreState, slug: string): Category | undefined {
  return state.categories.find((c) => c.slug === slug);
}

export function getCartCount(cart: CartItem[]): number {
  return cart.reduce((n, item) => n + item.qty, 0);
}

export function getCartTotal(products: Product[], cart: CartItem[]): number {
  return cart.reduce((sum, item) => {
    const product = products.find((p) => p.id === item.productId);
    return product ? sum + product.price * item.qty : sum;
  }, 0);
}

export function deriveCustomers(orders: Order[], customOrders: CustomOrder[]): Customer[] {
  const map = new Map<string, Customer>();
  const upsert = (info: CustomerInfo, orderId: string, spent: number, at: string) => {
    const key = info.email.trim().toLowerCase();
    if (!key) return;
    const existing = map.get(key);
    if (existing) {
      existing.orderCount += 1;
      existing.totalSpent += spent;
      existing.orderIds.push(orderId);
      if (at > existing.lastOrderAt) existing.lastOrderAt = at;
    } else {
      map.set(key, {
        id: key,
        name: info.name,
        email: info.email,
        phone: info.phone,
        orderCount: 1,
        totalSpent: spent,
        lastOrderAt: at,
        orderIds: [orderId],
      });
    }
  };
  for (const o of orders) upsert(o.customer, o.id, o.total, o.createdAt);
  for (const c of customOrders) upsert(c.customer, c.id, c.estimatedTotal, c.createdAt);
  return [...map.values()].sort((a, b) => (a.lastOrderAt < b.lastOrderAt ? 1 : -1));
}

/* ---------- cart & wishlist ---------- */

export function addToCart(productId: string, size: string, color: string, qty: number) {
  const cart = [...state.cart];
  const idx = cart.findIndex(
    (i) => i.productId === productId && i.size === size && i.color === color,
  );
  const existing = cart[idx];
  if (existing) cart[idx] = { ...existing, qty: existing.qty + qty };
  else cart.push({ productId, size, color, qty });
  commit({ cart });
}

export function setCartQty(productId: string, size: string, color: string, qty: number) {
  const cart =
    qty <= 0
      ? state.cart.filter(
          (i) => !(i.productId === productId && i.size === size && i.color === color),
        )
      : state.cart.map((i) =>
          i.productId === productId && i.size === size && i.color === color ? { ...i, qty } : i,
        );
  commit({ cart });
}

export function removeFromCart(productId: string, size: string, color: string) {
  commit({
    cart: state.cart.filter(
      (i) => !(i.productId === productId && i.size === size && i.color === color),
    ),
  });
}

export function clearCart() {
  commit({ cart: [] });
}

export function toggleWishlist(productId: string) {
  const wishlist = state.wishlist.includes(productId)
    ? state.wishlist.filter((id) => id !== productId)
    : [...state.wishlist, productId];
  commit({ wishlist });
}

/* ---------- orders & custom orders ---------- */

function newId(prefix: string): string {
  const stamp = Date.now().toString(36).toUpperCase().slice(-5);
  const rand = Math.random().toString(36).toUpperCase().slice(2, 5);
  return `${prefix}-${stamp}${rand}`;
}

export function placeOrder(customer: CustomerInfo, products: Product[]): Order {
  if (state.cart.length === 0) {
    throw new Error("Cannot place an order with an empty cart.");
  }
  const items: OrderItem[] = state.cart.flatMap((item) => {
    const product = products.find((p) => p.id === item.productId);
    if (!product) return [];
    return [
      {
        productId: product.id,
        name: product.name,
        image: product.images[0] ?? "",
        price: product.price,
        size: item.size,
        color: item.color,
        qty: item.qty,
      },
    ];
  });
  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const shipping =
    subtotal >= state.settings.freeShippingAbove || subtotal === 0 ? 0 : SHIPPING_FLAT;
  const order: Order = {
    id: newId("JZ"),
    createdAt: new Date().toISOString(),
    status: "New",
    customer,
    items,
    subtotal,
    shipping,
    total: subtotal + shipping,
  };
  commit({ orders: [order, ...state.orders], cart: [] });
  return order;
}

export interface CustomOrderInput {
  customer: CustomerInfo;
  customizationType?: "team" | "single";
  teamName: string;
  jerseyNumber?: string;
  categorySlug: string;
  jerseyType: string;
  primaryColor: string;
  secondaryColor: string;
  logoDataUrl?: string;
  logoPlacement: string;
  members: CustomOrder["members"];
  perPiecePrice: number;
  notes?: string;
}

export function submitCustomOrder(input: CustomOrderInput): CustomOrder {
  const totalQty = input.members.reduce((n, m) => n + 1, 0);
  const order: CustomOrder = {
    id: newId("JZC"),
    createdAt: new Date().toISOString(),
    status: "New",
    ...input,
    totalQty,
    estimatedTotal: totalQty * input.perPiecePrice,
  };
  commit({ customOrders: [order, ...state.customOrders] });
  return order;
}

export function updateOrderStatus(orderId: string, status: OrderStatus) {
  commit({
    orders: state.orders.map((o) => (o.id === orderId ? { ...o, status } : o)),
  });
}

export function deleteOrder(orderId: string) {
  commit({ orders: state.orders.filter((order) => order.id !== orderId) });
}

export function updateCustomOrderStatus(orderId: string, status: OrderStatus) {
  commit({
    customOrders: state.customOrders.map((o) => (o.id === orderId ? { ...o, status } : o)),
  });
}

export function deleteCustomOrder(orderId: string) {
  commit({ customOrders: state.customOrders.filter((order) => order.id !== orderId) });
}

/* ---------- admin catalog management ---------- */

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function saveProduct(product: Product) {
  const exists = state.products.some((p) => p.id === product.id);
  const clean = { ...product, slug: slugify(product.name) || product.id };
  if (exists) {
    commit({ products: state.products.map((p) => (p.id === product.id ? clean : p)) });
  } else {
    commit({ products: [clean, ...state.products] });
  }
}

export function deleteProduct(productId: string) {
  commit({
    products: state.products.filter((p) => p.id !== productId),
    cart: state.cart.filter((i) => i.productId !== productId),
    wishlist: state.wishlist.filter((id) => id !== productId),
  });
}

export function saveCategory(category: Category) {
  const slug = slugify(category.name) || category.id;
  const exists = state.categories.some((c) => c.id === category.id);
  if (exists) {
    const previous = state.categories.find((c) => c.id === category.id);
    commit({
      categories: state.categories.map((c) => (c.id === category.id ? { ...category, slug } : c)),
      ...(previous && previous.slug !== slug
        ? {
            products: state.products.map((product) =>
              product.categorySlug === previous.slug ? { ...product, categorySlug: slug } : product,
            ),
          }
        : {}),
    });
  } else {
    commit({ categories: [...state.categories, { ...category, slug }] });
  }
}

export function deleteCategory(categoryId: string) {
  const category = state.categories.find((c) => c.id === categoryId);
  if (!category) return;
  const hasProducts = state.products.some((p) => p.categorySlug === category.slug);
  if (hasProducts) {
    throw new Error("This category has products assigned. Move or delete them first.");
  }
  commit({ categories: state.categories.filter((c) => c.id !== categoryId) });
}

export function updateSettings(patch: Partial<WebsiteSettings>) {
  commit({ settings: { ...state.settings, ...patch } });
}

/* ---------- admin auth (demo) ---------- */

export function isAdminLoggedIn(): boolean {
  return typeof window !== "undefined" && window.localStorage.getItem(KEYS.adminSession) === "1";
}

export function loginAdmin(username: string, password: string): boolean {
  if (
    username.trim().toLowerCase() === JERZOVA_ADMIN_CREDENTIALS.username &&
    password === JERZOVA_ADMIN_CREDENTIALS.password
  ) {
    window.localStorage.setItem(KEYS.adminSession, "1");
    return true;
  }
  return false;
}

export function logoutAdmin() {
  window.localStorage.removeItem(KEYS.adminSession);
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
