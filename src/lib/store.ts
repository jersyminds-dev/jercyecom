import { useEffect, useSyncExternalStore } from "react";
import {
  calculateTotalStock,
  deriveColorsFromVariants,
  deriveSizesFromVariants,
  findProductVariant,
} from "./inventory";
import type {
  CartItem,
  CatalogSnapshot,
  Category,
  CustomOrder,
  Customer,
  CustomerInfo,
  Order,
  OrderStatus,
  Product,
  ProductVariant,
  StockTransactionType,
  Subcategory,
  WebsiteSettings,
} from "./types";
import { DEFAULT_SETTINGS, SHIPPING_FLAT } from "./defaults";
export { SHIPPING_FLAT };
import {
  DEMO_CATEGORY_IDS,
  DEMO_CUSTOM_ORDER_IDS,
  DEMO_ORDER_IDS,
  DEMO_PRODUCT_IDS,
} from "./demo-data-ids";
import { isCatalogSnapshot } from "./catalog-validation";
import { getActiveCategories } from "./category-helpers";

const KEYS = {
  products: "jerzova_products",
  categories: "jerzova_categories",
  subcategories: "jerzova_subcategories",
  cart: "jerzova_cart",
  wishlist: "jerzova_wishlist",
  orders: "jerzova_orders",
  customOrders: "jerzova_custom_orders",
  settings: "jerzova_settings",
  adminSession: "jerzova_admin_session",
};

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
  subcategories: Subcategory[];
  cart: CartItem[];
  wishlist: string[];
  orders: Order[];
  customOrders: CustomOrder[];
  settings: WebsiteSettings;
  catalogSyncError: string | null;
}

const LEGACY_CATALOG_MIGRATION_KEY = "jerzova_catalog_migrated_to_mongodb";
const listeners = new Set<() => void>();
const savedProducts = load<Product[]>(KEYS.products, []);
const productsWithoutDemo = savedProducts.filter((product) => !DEMO_PRODUCT_IDS.has(product.id));
const savedCategories = load<Category[]>(KEYS.categories, []);
const categoriesWithoutDemo = savedCategories.filter(
  (category) => !DEMO_CATEGORY_IDS.has(category.id),
);
const savedSubcategories = load<Subcategory[]>(KEYS.subcategories, []);
const subcategoriesWithoutDemo = savedSubcategories.filter(
  (subcategory) => !DEMO_CATEGORY_IDS.has(subcategory.categoryId),
);
const savedSettings: WebsiteSettings = {
  ...DEFAULT_SETTINGS,
  ...load<Partial<WebsiteSettings>>(KEYS.settings, {}),
};
const settingsWithoutDemo = {
  ...DEFAULT_SETTINGS,
  ...savedSettings,
  announcement:
    savedSettings.announcement ===
    "Free shipping on orders above ₹4,999 · Custom teamwear from just 20 pieces"
      ? DEFAULT_SETTINGS.announcement
      : savedSettings.announcement,
  heroTitle:
    savedSettings.heroTitle === "Design Your Team. Define Your Identity."
      ? DEFAULT_SETTINGS.heroTitle
      : savedSettings.heroTitle,
  heroSubtitle:
    savedSettings.heroSubtitle ===
    "Premium sportswear and fully customised team kits, engineered for every sport and every squad."
      ? DEFAULT_SETTINGS.heroSubtitle
      : savedSettings.heroSubtitle,
  homeCategoryTitle: savedSettings.homeCategoryTitle ?? DEFAULT_SETTINGS.homeCategoryTitle,
  homeCategorySubtitle:
    savedSettings.homeCategorySubtitle ?? DEFAULT_SETTINGS.homeCategorySubtitle,
  contactEmail:
    savedSettings.contactEmail === "hello@jerzova.com"
      ? DEFAULT_SETTINGS.contactEmail
      : savedSettings.contactEmail,
  contactPhone:
    savedSettings.contactPhone === "+91 98765 43210"
      ? DEFAULT_SETTINGS.contactPhone
      : savedSettings.contactPhone,
  contactAddress:
    savedSettings.contactAddress ===
      "JERCYMINDS Sportswear, Plot 14, Textile Park Road, Surat, Gujarat 395002" ||
    savedSettings.contactAddress ===
      "JERZOVA Sportswear, Plot 14, Textile Park Road, Surat, Gujarat 395002"
      ? DEFAULT_SETTINGS.contactAddress
      : savedSettings.contactAddress,
};
const settingsChanged =
  settingsWithoutDemo.announcement !== savedSettings.announcement ||
  settingsWithoutDemo.heroTitle !== savedSettings.heroTitle ||
  settingsWithoutDemo.heroSubtitle !== savedSettings.heroSubtitle ||
  settingsWithoutDemo.homeCategoryTitle !== savedSettings.homeCategoryTitle ||
  settingsWithoutDemo.homeCategorySubtitle !== savedSettings.homeCategorySubtitle ||
  settingsWithoutDemo.contactEmail !== savedSettings.contactEmail ||
  settingsWithoutDemo.contactPhone !== savedSettings.contactPhone ||
  settingsWithoutDemo.contactAddress !== savedSettings.contactAddress;
const loadedOrders = load<Order[]>(KEYS.orders, []).filter(
  (order) => !DEMO_ORDER_IDS.has(order.id),
);
const loadedCustomOrders = load<CustomOrder[]>(KEYS.customOrders, []).filter(
  (order) => !DEMO_CUSTOM_ORDER_IDS.has(order.id),
);
const loadedCart = load<CartItem[]>(KEYS.cart, []).filter(
  (item) => !DEMO_PRODUCT_IDS.has(item.productId),
);
const loadedWishlist = load<string[]>(KEYS.wishlist, []).filter(
  (productId) => !DEMO_PRODUCT_IDS.has(productId),
);

const serverState: StoreState = {
  products: [],
  categories: [],
  subcategories: [],
  cart: [],
  wishlist: [],
  orders: [],
  customOrders: [],
  settings: DEFAULT_SETTINGS,
  catalogSyncError: null,
};

let state: StoreState = {
  products: productsWithoutDemo,
  categories: categoriesWithoutDemo,
  subcategories: subcategoriesWithoutDemo,
  cart: loadedCart,
  wishlist: loadedWishlist,
  orders: loadedOrders,
  customOrders: loadedCustomOrders,
  settings: settingsWithoutDemo,
  catalogSyncError: null,
};

const legacyCatalog: CatalogSnapshot = {
  products: state.products,
  categories: state.categories,
  subcategories: state.subcategories,
};
let catalogRevision = 0;
let catalogLoadPromise: Promise<void> | null = null;
let adminCatalogSyncPromise: Promise<void> | null = null;

if (typeof window !== "undefined") {
  if (productsWithoutDemo.length !== savedProducts.length) save(KEYS.products, productsWithoutDemo);
  if (categoriesWithoutDemo.length !== savedCategories.length) {
    save(KEYS.categories, categoriesWithoutDemo);
  }
  if (subcategoriesWithoutDemo.length !== savedSubcategories.length) {
    save(KEYS.subcategories, subcategoriesWithoutDemo);
  }
  if (loadedOrders.length !== load<Order[]>(KEYS.orders, []).length)
    save(KEYS.orders, loadedOrders);
  if (loadedCustomOrders.length !== load<CustomOrder[]>(KEYS.customOrders, []).length) {
    save(KEYS.customOrders, loadedCustomOrders);
  }
  if (loadedCart.length !== load<CartItem[]>(KEYS.cart, []).length) save(KEYS.cart, loadedCart);
  if (loadedWishlist.length !== load<string[]>(KEYS.wishlist, []).length) {
    save(KEYS.wishlist, loadedWishlist);
  }
  if (settingsChanged) save(KEYS.settings, settingsWithoutDemo);
  for (const [key, value] of [
    [KEYS.products, state.products],
    [KEYS.categories, state.categories],
    [KEYS.subcategories, state.subcategories],
    [KEYS.orders, state.orders],
    [KEYS.customOrders, state.customOrders],
    [KEYS.settings, state.settings],
  ] as const) {
    if (window.localStorage.getItem(key) === null) save(key, value);
  }

  window.addEventListener("storage", (event) => {
    if (event.storageArea !== window.localStorage) return;

    if (event.key === null) {
      state = {
        ...state,
        products: load<Product[]>(KEYS.products, []).filter(
          (product) => !DEMO_PRODUCT_IDS.has(product.id),
        ),
        categories: load<Category[]>(KEYS.categories, []).filter(
          (category) => !DEMO_CATEGORY_IDS.has(category.id),
        ),
        subcategories: load<Subcategory[]>(KEYS.subcategories, []).filter(
          (subcategory) => !DEMO_CATEGORY_IDS.has(subcategory.categoryId),
        ),
      };
    } else if (event.key === KEYS.products) {
      state = {
        ...state,
        products: load<Product[]>(KEYS.products, []).filter(
          (product) => !DEMO_PRODUCT_IDS.has(product.id),
        ),
      };
    } else if (event.key === KEYS.categories) {
      state = {
        ...state,
        categories: load<Category[]>(KEYS.categories, []).filter(
          (category) => !DEMO_CATEGORY_IDS.has(category.id),
        ),
      };
    } else if (event.key === KEYS.subcategories) {
      state = {
        ...state,
        subcategories: load<Subcategory[]>(KEYS.subcategories, []).filter(
          (subcategory) => !DEMO_CATEGORY_IDS.has(subcategory.categoryId),
        ),
      };
    } else {
      return;
    }

    for (const fn of listeners) fn();
  });
}

function commit(patch: Partial<StoreState>) {
  state = { ...state, ...patch };
  for (const [key, value] of Object.entries(patch)) {
    save(KEYS[key as keyof typeof KEYS] ?? key, value);
  }
  for (const fn of listeners) fn();
}

function setCatalogSyncError(error: unknown) {
  state = {
    ...state,
    catalogSyncError:
      error instanceof Error ? error.message : "The catalog could not be synchronized.",
  };
  for (const fn of listeners) fn();
}

function applyRemoteCatalog(catalog: CatalogSnapshot, revision: number) {
  catalogRevision = revision;
  state = { ...state, catalogSyncError: null };
  commit(catalog);
}

function isApiRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isProductVariant(value: unknown): value is ProductVariant {
  if (!isApiRecord(value)) return false;
  return (
    typeof value["id"] === "string" &&
    typeof value["size"] === "string" &&
    typeof value["color"] === "string" &&
    typeof value["sku"] === "string" &&
    (value["barcode"] === undefined || typeof value["barcode"] === "string") &&
    typeof value["originalPrice"] === "number" &&
    typeof value["salePrice"] === "number" &&
    typeof value["stockQuantity"] === "number" &&
    typeof value["lowStockThreshold"] === "number" &&
    typeof value["isActive"] === "boolean"
  );
}

async function readApiResponse(response: Response): Promise<Record<string, unknown>> {
  const body: unknown = await response.json();
  if (!isApiRecord(body)) throw new Error("The service returned an invalid response.");
  return body;
}

function getApiError(body: Record<string, unknown>, fallback: string): string {
  return typeof body["error"] === "string" ? body["error"] : fallback;
}

export async function refreshCatalogFromServer(): Promise<void> {
  try {
    const response = await fetch("/api/catalog", { cache: "no-store" });
    const body = await readApiResponse(response);
    if (!response.ok) {
      throw new Error(getApiError(body, "Could not load the catalog from MongoDB."));
    }

    if (body["catalog"] !== null) {
      if (
        !isCatalogSnapshot(body["catalog"]) ||
        typeof body["revision"] !== "number" ||
        !Number.isInteger(body["revision"]) ||
        body["revision"] < 1
      ) {
        throw new Error("The catalog service returned invalid catalog data.");
      }
      applyRemoteCatalog(body["catalog"], body["revision"]);
    }
  } catch (error) {
    setCatalogSyncError(error);
    throw error;
  }
}

function loadCatalogOnce(): Promise<void> {
  if (!catalogLoadPromise) {
    catalogLoadPromise = refreshCatalogFromServer().catch(() => undefined);
  }
  return catalogLoadPromise;
}

async function synchronizeCatalogForAdmin(): Promise<void> {
  await loadCatalogOnce();
  if (window.localStorage.getItem(LEGACY_CATALOG_MIGRATION_KEY) === "1") return;

  const response = await fetch("/api/catalog/migrate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(legacyCatalog),
  });
  const body = await readApiResponse(response);
  if (!response.ok) {
    const error = new Error(getApiError(body, "Could not migrate the catalog to MongoDB."));
    setCatalogSyncError(error);
    throw error;
  }
  if (
    !isCatalogSnapshot(body["catalog"]) ||
    typeof body["revision"] !== "number" ||
    !Number.isInteger(body["revision"]) ||
    body["revision"] < 1
  ) {
    const error = new Error("The catalog service returned invalid migration data.");
    setCatalogSyncError(error);
    throw error;
  }

  applyRemoteCatalog(body["catalog"], body["revision"]);
  window.localStorage.setItem(LEGACY_CATALOG_MIGRATION_KEY, "1");
}

async function persistCatalog(catalog: CatalogSnapshot): Promise<void> {
  try {
    const response = await fetch("/api/catalog", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ catalog, revision: catalogRevision }),
    });
    const body = await readApiResponse(response);
    if (response.status === 409 && isCatalogSnapshot(body["catalog"])) {
      const currentRevision =
        typeof body["revision"] === "number" && Number.isInteger(body["revision"])
          ? body["revision"]
          : catalogRevision;
      applyRemoteCatalog(body["catalog"], currentRevision);
      throw new Error(getApiError(body, "The catalog changed in another session. Try again."));
    }
    if (!response.ok) {
      throw new Error(getApiError(body, "Could not save the catalog to MongoDB."));
    }
    if (
      typeof body["revision"] !== "number" ||
      !Number.isInteger(body["revision"]) ||
      body["revision"] <= catalogRevision
    ) {
      throw new Error("The catalog service returned an invalid revision.");
    }
    applyRemoteCatalog(catalog, body["revision"]);
  } catch (error) {
    setCatalogSyncError(error);
    throw error;
  }
}

async function commitCatalog(
  catalog: CatalogSnapshot,
  additionalState: Partial<StoreState> = {},
): Promise<void> {
  await persistCatalog(catalog);
  if (Object.keys(additionalState).length) commit(additionalState);
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useStore(): StoreState {
  useEffect(() => {
    void loadCatalogOnce();
  }, []);

  return useSyncExternalStore(
    subscribe,
    () => state,
    () => serverState,
  );
}

export async function verifyAdminSession(): Promise<boolean> {
  const response = await fetch("/api/admin/session", { cache: "no-store" });
  const body = await readApiResponse(response);
  if (!response.ok) {
    throw new Error(getApiError(body, "Could not verify the admin session."));
  }
  return body["authenticated"] === true;
}

export function clearAdminSessionFlag() {
  if (typeof window !== "undefined") window.localStorage.removeItem(KEYS.adminSession);
}

export async function syncCatalogForAdmin(): Promise<void> {
  if (!adminCatalogSyncPromise) {
    adminCatalogSyncPromise = synchronizeCatalogForAdmin()
      .then(async () => {
        try {
          const [ordersRes, customRes, settingsRes] = await Promise.all([
            fetch("/api/orders", { cache: "no-store" }),
            fetch("/api/custom-orders", { cache: "no-store" }),
            fetch("/api/settings", { cache: "no-store" }),
          ]);
          const patch: Partial<StoreState> = {};
          if (ordersRes.ok) {
            const data = (await ordersRes.json()) as { orders?: Order[] };
            if (Array.isArray(data.orders)) patch.orders = data.orders;
          }
          if (customRes.ok) {
            const data = (await customRes.json()) as { customOrders?: CustomOrder[] };
            if (Array.isArray(data.customOrders)) patch.customOrders = data.customOrders;
          }
          if (settingsRes.ok) {
            const data = (await settingsRes.json()) as { settings?: Partial<WebsiteSettings> };
            if (data.settings) patch.settings = { ...DEFAULT_SETTINGS, ...data.settings };
          }
          if (Object.keys(patch).length > 0) commit(patch);
        } catch {
          // Keep local state if optional endpoints fail
        }
      })
      .finally(() => {
        adminCatalogSyncPromise = null;
      });
  }
  return adminCatalogSyncPromise;
}

/* ---------- selectors ---------- */

export function getProduct(state: StoreState, slug: string): Product | undefined {
  return state.products.find((p) => p.slug === slug);
}

export function getCategory(state: StoreState, slug: string): Category | undefined {
  return state.categories.find((c) => c.slug === slug);
}

export function getUniqueCategories(categories: Category[]): Category[] {
  const seenSlugs = new Set<string>();
  return categories.filter((category) => {
    if (seenSlugs.has(category.slug)) return false;
    seenSlugs.add(category.slug);
    return true;
  });
}

export function getHomepageCategories(
  categories: Category[],
  selectedCategoryIds?: string[],
): Category[] {
  const activeCategories = getUniqueCategories(getActiveCategories(categories));
  if (selectedCategoryIds === undefined) return activeCategories;

  const selectedIds = new Set(selectedCategoryIds);
  return activeCategories.filter((category) => selectedIds.has(category.id));
}

export function getCartCount(cart: CartItem[]): number {
  return cart.reduce((n, item) => n + item.qty, 0);
}

export function getCartTotal(products: Product[], cart: CartItem[]): number {
  return cart.reduce((sum, item) => {
    const product = products.find((p) => p.id === item.productId);
    if (!product) return sum;
    const variant = findProductVariant(product, item.size, item.color, item.variantId);
    const unitPrice = variant ? variant.salePrice : product.price;
    return sum + unitPrice * item.qty;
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

export function addToCart(
  productId: string,
  size: string,
  color: string,
  qty: number,
  variantId?: string,
  sku?: string,
) {
  const cart = [...state.cart];
  const idx = cart.findIndex(
    (i) => i.productId === productId && i.size === size && i.color === color,
  );
  const existing = cart[idx];
  if (existing) {
    cart[idx] = {
      ...existing,
      qty: existing.qty + qty,
      ...(variantId ? { variantId } : {}),
      ...(sku ? { sku } : {}),
    };
  } else {
    cart.push({
      productId,
      size,
      color,
      qty,
      ...(variantId ? { variantId } : {}),
      ...(sku ? { sku } : {}),
    });
  }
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

export async function placeOrderWithInventory(customer: CustomerInfo): Promise<Order> {
  if (state.cart.length === 0) {
    throw new Error("Cannot place an order with an empty cart.");
  }
  const response = await fetch("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ customer, items: state.cart }),
  });
  const body = await readApiResponse(response);
  if (!response.ok) {
    throw new Error(getApiError(body, "Could not place order."));
  }

  const savedOrder = body["order"];
  if (
    !isApiRecord(savedOrder) ||
    typeof savedOrder["id"] !== "string" ||
    typeof savedOrder["createdAt"] !== "string" ||
    typeof savedOrder["status"] !== "string" ||
    !Array.isArray(savedOrder["items"]) ||
    !isApiRecord(savedOrder["customer"]) ||
    typeof savedOrder["subtotal"] !== "number" ||
    typeof savedOrder["shipping"] !== "number" ||
    typeof savedOrder["total"] !== "number"
  ) {
    throw new Error("The order service did not confirm that your order was saved.");
  }
  const order = savedOrder as unknown as Order;
  const nextProducts = Array.isArray(body["products"])
    ? (body["products"] as Product[])
    : state.products;
  commit({ products: nextProducts, orders: [order, ...state.orders], cart: [] });
  return order;
}

export interface CustomOrderInput {
  customer: CustomerInfo;
  customizationType?: "team" | "single";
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
  members: CustomOrder["members"];
  perPiecePrice: number;
  notes?: string;
}

export function submitCustomOrder(input: CustomOrderInput): CustomOrder {
  const totalQty = input.members.reduce((n, m) => n + 1, 0);
  const order: CustomOrder = {
    id: newId("JZC"),
    createdAt: new Date().toISOString(),
    status: "Pending Confirmation",
    ...input,
    totalQty,
    estimatedTotal: totalQty * input.perPiecePrice,
  };
  commit({ customOrders: [order, ...state.customOrders] });
  if (typeof window !== "undefined") {
    void fetch("/api/custom-orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customOrder: order }),
    }).catch(() => undefined);
  }
  return order;
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const response = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  const body = await readApiResponse(response);
  if (!response.ok) {
    throw new Error(getApiError(body, "Could not update order status."));
  }
  commit({
    orders: state.orders.map((order) => (order.id === orderId ? { ...order, status } : order)),
  });
}

export async function deleteOrder(orderId: string): Promise<void> {
  const response = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
    method: "DELETE",
  });
  const body = await readApiResponse(response);
  if (!response.ok) {
    throw new Error(getApiError(body, "Could not delete order."));
  }

  commit({ orders: state.orders.filter((order) => order.id !== orderId) });
}

export async function updateCustomOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const response = await fetch(`/api/custom-orders/${encodeURIComponent(orderId)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  const body = await readApiResponse(response);
  if (!response.ok) {
    throw new Error(getApiError(body, "Could not update request status."));
  }
  commit({
    customOrders: state.customOrders.map((order) =>
      order.id === orderId ? { ...order, status } : order,
    ),
  });
}

export async function deleteCustomOrder(orderId: string): Promise<void> {
  const response = await fetch(`/api/custom-orders/${encodeURIComponent(orderId)}`, {
    method: "DELETE",
  });
  const body = await readApiResponse(response);
  if (!response.ok) {
    throw new Error(getApiError(body, "Could not delete custom order."));
  }

  commit({ customOrders: state.customOrders.filter((order) => order.id !== orderId) });
}

/* ---------- admin catalog management ---------- */

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function saveProduct(product: Product): Promise<void> {
  if (product.subcategoryId) {
    const category = state.categories.find((item) => item.slug === product.categorySlug);
    const subcategory = state.subcategories.find((item) => item.id === product.subcategoryId);
    if (!category || !subcategory || subcategory.categoryId !== category.id) {
      throw new Error("Choose a subcategory that belongs to the selected category.");
    }
  }

  const exists = state.products.some((p) => p.id === product.id);
  const clean = { ...product, slug: slugify(product.name) || product.id };
  const endpoint = exists ? `/api/products/${encodeURIComponent(product.id)}` : "/api/products";
  const response = await fetch(endpoint, {
    method: exists ? "PUT" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(clean),
  });
  const body = await readApiResponse(response);
  if (!response.ok) {
    const message = getApiError(body, "Could not save product.");
    setCatalogSyncError(new Error(message));
    throw new Error(message);
  }
  const savedProduct = (body["product"] as Product | undefined) ?? clean;
  if (typeof body["revision"] === "number" && Number.isInteger(body["revision"])) {
    catalogRevision = body["revision"];
  }
  const nextProducts = exists
    ? state.products.map((p) => (p.id === savedProduct.id ? savedProduct : p))
    : [savedProduct, ...state.products];
  state = { ...state, catalogSyncError: null };
  commit({ products: nextProducts });
}

export async function adjustVariantStock(
  productId: string,
  variantId: string,
  payload: {
    newStock?: number;
    quantityChange?: number;
    transactionType: StockTransactionType;
    reason: string;
  },
): Promise<void> {
  const response = await fetch(
    `/api/products/${encodeURIComponent(productId)}/variants/${encodeURIComponent(variantId)}/stock`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
  );
  const body = await readApiResponse(response);
  if (!response.ok) {
    throw new Error(getApiError(body, "Could not update variant stock."));
  }
  if (typeof body["revision"] === "number" && Number.isInteger(body["revision"])) {
    catalogRevision = body["revision"];
  }
  const updatedVariant = body["variant"] as Product["variants"] extends Array<infer V> ? V : never;
  const totalStock = typeof body["totalStock"] === "number" ? body["totalStock"] : undefined;
  const nextProducts = state.products.map((p) => {
    if (p.id !== productId) return p;
    const nextVariants = (p.variants ?? []).map((v) =>
      v.id === variantId && updatedVariant ? updatedVariant : v,
    );
    return {
      ...p,
      variants: nextVariants,
      ...(totalStock !== undefined ? { totalStock } : {}),
    };
  });
  commit({ products: nextProducts });
}

export async function updateProductVariant(
  productId: string,
  variantId: string,
  patch: Partial<Omit<ProductVariant, "id" | "stockQuantity">>,
): Promise<void> {
  const response = await fetch(
    `/api/products/${encodeURIComponent(productId)}/variants/${encodeURIComponent(variantId)}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    },
  );
  const body = await readApiResponse(response);
  if (!response.ok) {
    throw new Error(getApiError(body, "Could not update inventory item."));
  }
  if (!isProductVariant(body["variant"]) || body["variant"].id !== variantId) {
    throw new Error("The inventory service returned invalid variant data.");
  }
  if (typeof body["revision"] === "number" && Number.isInteger(body["revision"])) {
    catalogRevision = body["revision"];
  }

  const updatedVariant = body["variant"];
  const nextProducts = state.products.map((product) => {
    if (product.id !== productId) return product;
    const variants = (product.variants ?? []).map((variant) =>
      variant.id === variantId ? updatedVariant : variant,
    );
    return {
      ...product,
      variants,
      sizes: deriveSizesFromVariants(variants, product.sizes),
      colors: deriveColorsFromVariants(variants, product.colors),
      totalStock:
        typeof body["totalStock"] === "number"
          ? body["totalStock"]
          : calculateTotalStock(variants),
    };
  });
  commit({ products: nextProducts });
}

export async function deleteProductVariant(productId: string, variantId: string): Promise<void> {
  const response = await fetch(
    `/api/products/${encodeURIComponent(productId)}/variants/${encodeURIComponent(variantId)}`,
    { method: "DELETE" },
  );
  const body = await readApiResponse(response);
  if (!response.ok) {
    throw new Error(getApiError(body, "Could not delete inventory item."));
  }
  if (body["deletedId"] !== variantId) {
    throw new Error("The inventory service did not confirm the item deletion.");
  }
  if (typeof body["revision"] === "number" && Number.isInteger(body["revision"])) {
    catalogRevision = body["revision"];
  }

  const nextProducts = state.products.map((product) => {
    if (product.id !== productId) return product;
    const variants = (product.variants ?? []).filter((variant) => variant.id !== variantId);
    return {
      ...product,
      variants,
      sizes: deriveSizesFromVariants(variants, product.sizes),
      colors: deriveColorsFromVariants(variants, product.colors),
      totalStock:
        typeof body["totalStock"] === "number"
          ? body["totalStock"]
          : calculateTotalStock(variants),
    };
  });
  commit({ products: nextProducts });
}

export async function deleteProduct(productId: string): Promise<void> {
  await commitCatalog(
    {
      products: state.products.filter((p) => p.id !== productId),
      categories: state.categories,
      subcategories: state.subcategories,
    },
    {
      cart: state.cart.filter((i) => i.productId !== productId),
      wishlist: state.wishlist.filter((id) => id !== productId),
    },
  );
}

export async function saveCategory(category: Category): Promise<void> {
  const slug = slugify(category.name) || category.id;
  const existingCategory = state.categories.find((existing) => existing.id === category.id);
  const duplicate = state.categories.find(
    (existing) => existing.id !== category.id && existing.slug === slug,
  );
  if (duplicate && (!existingCategory || existingCategory.slug !== slug)) {
    throw new Error("A category with this name already exists.");
  }

  if (existingCategory) {
    const previous = existingCategory;
    const products =
      previous && previous.slug !== slug
        ? state.products.map((product) =>
            product.categorySlug === previous.slug ? { ...product, categorySlug: slug } : product,
          )
        : state.products;
    await commitCatalog({
      products,
      categories: state.categories.map((c) => (c.id === category.id ? { ...category, slug } : c)),
      subcategories: state.subcategories,
    });
  } else {
    await commitCatalog({
      products: state.products,
      categories: [...state.categories, { ...category, slug }],
      subcategories: state.subcategories,
    });
  }
}

export async function deleteCategory(
  categoryId: string,
  options?: { cascade?: boolean },
): Promise<void> {
  const category = state.categories.find((c) => c.id === categoryId);
  if (!category) return;
  const removedSubcategoryIds = new Set(
    state.subcategories
      .filter((subcategory) => subcategory.categoryId === categoryId)
      .map((subcategory) => subcategory.id),
  );
  if (!options?.cascade) {
    const hasProducts = state.products.some(
      (product) =>
        product.categoryId === categoryId ||
        product.categorySlug === category.slug ||
        (product.subcategoryId !== undefined && removedSubcategoryIds.has(product.subcategoryId)),
    );
    if (hasProducts) {
      throw new Error("This category has products assigned. Move or delete them first.");
    }
    const hasSubcategories = state.subcategories.some(
      (subcategory) => subcategory.categoryId === categoryId,
    );
    if (hasSubcategories) {
      throw new Error("This category has subcategories assigned. Move or delete them first.");
    }
  }
  await commitCatalog({
    products: state.products.filter(
      (product) =>
        product.categoryId !== categoryId &&
        product.categorySlug !== category.slug &&
        (product.subcategoryId === undefined ||
          !removedSubcategoryIds.has(product.subcategoryId)),
    ),
    categories: state.categories.filter((c) => c.id !== categoryId),
    subcategories: state.subcategories.filter((s) => s.categoryId !== categoryId),
  });
}

export async function saveSubcategory(subcategory: Subcategory): Promise<void> {
  if (!state.categories.some((category) => category.id === subcategory.categoryId)) {
    throw new Error("Choose an existing category for this subcategory.");
  }

  const name = subcategory.name.trim();
  if (!name) throw new Error("Enter a subcategory name.");

  const duplicate = state.subcategories.some(
    (existing) =>
      existing.id !== subcategory.id &&
      existing.categoryId === subcategory.categoryId &&
      existing.name.trim().toLowerCase() === name.toLowerCase(),
  );
  if (duplicate) throw new Error("A subcategory with this name already exists in the category.");

  const saved = { ...subcategory, name };
  const exists = state.subcategories.some((item) => item.id === subcategory.id);
  const category = state.categories.find((item) => item.id === saved.categoryId);
  const products =
    exists && category
      ? state.products.map((product) =>
          product.subcategoryId === subcategory.id
            ? { ...product, categorySlug: category.slug }
            : product,
        )
      : state.products;
  await commitCatalog({
    categories: state.categories,
    subcategories: exists
      ? state.subcategories.map((item) => (item.id === subcategory.id ? saved : item))
      : [...state.subcategories, saved],
    products,
  });
}

export async function saveCategorySubcategoryGroups(
  categoryId: string,
  groups: { menuGroup?: string; names: string[] }[],
): Promise<void> {
  const category = state.categories.find((item) => item.id === categoryId);
  if (!category) throw new Error("Choose an existing category.");

  const cleanGroups = groups.map((group) => ({
    menuGroup: group.menuGroup,
    names: group.names.map((name) => name.trim()).filter(Boolean),
  }));
  const cleanNames = cleanGroups.flatMap((group) => group.names);
  const normalizedNames = cleanNames.map((name) => name.toLowerCase());
  if (new Set(normalizedNames).size !== normalizedNames.length) {
    throw new Error("Subcategory names must be unique within a category.");
  }

  const existing = state.subcategories.filter((item) => item.categoryId === categoryId);
  const usedIds = new Set<string>();
  const nextForCategory = cleanGroups.flatMap((group) => {
    const menuGroup = group.menuGroup?.trim();
    return group.names.map((name) => {
      const match = existing.find(
        (item) => !usedIds.has(item.id) && item.name.trim().toLowerCase() === name.toLowerCase(),
      );
      const subcategory: Subcategory = match
        ? { ...match, name }
        : { id: newId("SUB"), name, categoryId };

      if (match) usedIds.add(match.id);
      if (group.menuGroup !== undefined) {
        if (menuGroup) subcategory.menuGroup = menuGroup;
        else delete subcategory.menuGroup;
      } else if (!match && menuGroup) {
        subcategory.menuGroup = menuGroup;
      }

      return subcategory;
    });
  });
  const removedIds = new Set(
    existing.filter((item) => !usedIds.has(item.id)).map((item) => item.id),
  );

  await commitCatalog({
    products: state.products.map((product) => {
      if (!product.subcategoryId || !removedIds.has(product.subcategoryId)) return product;
      const updatedProduct = { ...product };
      delete updatedProduct.subcategoryId;
      return updatedProduct;
    }),
    categories: state.categories,
    subcategories: [
      ...state.subcategories.filter((item) => item.categoryId !== categoryId),
      ...nextForCategory,
    ],
  });
}

export async function saveCategorySubcategories(
  categoryId: string,
  names: string[],
  menuGroup?: string,
): Promise<void> {
  await saveCategorySubcategoryGroups(categoryId, [
    { names, ...(menuGroup === undefined ? {} : { menuGroup }) },
  ]);
}

export async function deleteSubcategory(subcategoryId: string): Promise<void> {
  await commitCatalog({
    categories: state.categories,
    subcategories: state.subcategories.filter((subcategory) => subcategory.id !== subcategoryId),
    products: state.products.map((product) => {
      if (product.subcategoryId !== subcategoryId) return product;
      const updatedProduct = { ...product };
      delete updatedProduct.subcategoryId;
      return updatedProduct;
    }),
  });
}

export async function updateSettings(patch: Partial<WebsiteSettings>): Promise<void> {
  const previous = state.settings;
  const next = { ...previous, ...patch };
  commit({ settings: next });
  if (typeof window === "undefined") return;

  const response = await fetch("/api/settings", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(next),
  });
  const body = await readApiResponse(response);
  if (!response.ok) {
    commit({ settings: previous });
    throw new Error(getApiError(body, "Could not save store settings."));
  }
}

/* ---------- admin auth (demo) ---------- */

export function isAdminLoggedIn(): boolean {
  return typeof window !== "undefined" && window.localStorage.getItem(KEYS.adminSession) === "1";
}

export async function loginAdmin(username: string, password: string): Promise<boolean> {
  const response = await fetch("/api/admin/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  const body = await readApiResponse(response);
  if (response.status === 401) return false;
  if (!response.ok) {
    throw new Error(getApiError(body, "Could not sign in to the admin panel."));
  }
  if (typeof window !== "undefined") window.localStorage.setItem(KEYS.adminSession, "1");
  return body["authenticated"] === true;
}

export async function logoutAdmin(): Promise<void> {
  const response = await fetch("/api/admin/session", { method: "DELETE" });
  const body = await readApiResponse(response);
  if (!response.ok) {
    throw new Error(getApiError(body, "Could not sign out of the admin panel."));
  }
  clearAdminSessionFlag();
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
