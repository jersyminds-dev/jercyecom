"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowUpRight,
  Boxes,
  ChartNoAxesCombined,
  ClipboardList,
  ImagePlus,
  LayoutDashboard,
  Package,
  Settings2,
  Shirt,
  Tags,
  Trash2,
  Users,
  type LucideIcon,
} from "lucide-react";
import { InventoryModal } from "@/components/admin/inventory-drawer";
import { ProductEditorModal } from "@/components/admin/product-editor-modal";
import { Button } from "@/components/ui/button";
import { calculateTotalStock, getProductPriceRange } from "@/lib/inventory";
import { colorHex } from "@/lib/seed";
import {
  deleteCategory,
  deleteCustomOrder,
  deleteOrder,
  deleteProduct,
  deriveCustomers,
  formatDateTime,
  formatINR,
  isAdminLoggedIn,
  logoutAdmin,
  clearAdminSessionFlag,
  syncCatalogForAdmin,
  verifyAdminSession,
  saveCategory,
  saveCategorySubcategoryGroups,
  saveProduct,
  updateCustomOrderStatus,
  updateOrderStatus,
  updateSettings,
  useStore,
} from "@/lib/store";
import type { Badge, Category, OrderStatus, Product, Subcategory } from "@/lib/types";
import { ORDER_STATUSES } from "@/lib/types";

type AdminTab =
  "overview" | "products" | "categories" | "orders" | "custom" | "customers" | "settings";
const TABS: { id: AdminTab; label: string; icon: LucideIcon }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "products", label: "Products", icon: Package },
  { id: "categories", label: "Categories", icon: Tags },
  { id: "orders", label: "Orders", icon: ClipboardList },
  { id: "custom", label: "Teamwear requests", icon: Shirt },
  { id: "customers", label: "Customers", icon: Users },
  { id: "settings", label: "Store settings", icon: Settings2 },
];
const BADGES: Badge[] = ["featured", "bestseller", "new"];
const MAX_PRODUCT_IMAGE_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_PRODUCT_IMAGE_STORAGE_BYTES = 300 * 1024;
const MAX_PRODUCT_IMAGE_UPLOADS = 4;

type CategoryMenuGroupDraft = {
  id: string;
  menuGroup: string;
  names: string;
};

function createCategoryMenuGroupDraft(menuGroup = "", names = ""): CategoryMenuGroupDraft {
  return {
    id: `menu-group-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    menuGroup,
    names,
  };
}

function groupSubcategoriesByHeading(subcategories: Subcategory[]) {
  const groups: { heading: string; subcategories: Subcategory[] }[] = [];

  for (const subcategory of subcategories) {
    const heading = subcategory.menuGroup?.trim() ?? "";
    let group = groups.find((item) => item.heading.toLowerCase() === heading.toLowerCase());
    if (!group) {
      group = { heading, subcategories: [] };
      groups.push(group);
    }
    group.subcategories.push(subcategory);
  }

  return groups;
}

async function optimizeImageForStorage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
    let width = Math.max(1, Math.round(bitmap.width * scale));
    let height = Math.max(1, Math.round(bitmap.height * scale));

    for (let attempt = 0; attempt < 12; attempt += 1) {
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Image processing is unavailable.");
      context.drawImage(bitmap, 0, 0, width, height);

      for (const quality of [0.85, 0.7, 0.55, 0.4]) {
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/webp", quality),
        );
        if (blob && blob.size <= MAX_PRODUCT_IMAGE_STORAGE_BYTES) {
          const reader = new FileReader();
          return await new Promise<string>((resolve, reject) => {
            reader.onload = () =>
              typeof reader.result === "string"
                ? resolve(reader.result)
                : reject(new Error("Could not read the optimized image."));
            reader.onerror = () => reject(new Error("Could not read the optimized image."));
            reader.readAsDataURL(blob);
          });
        }
      }

      if (width === 1 && height === 1) break;
      width = Math.max(1, Math.floor(width * 0.75));
      height = Math.max(1, Math.floor(height * 0.75));
    }

    throw new Error(`Could not optimize "${file.name}" for browser storage.`);
  } finally {
    bitmap.close();
  }
}

export default function AdminDashboard() {
  const { orders, customOrders, products, categories, subcategories, settings } = useStore();
  const router = useRouter();
  const [authenticated, setAuthenticated] = useState<boolean>();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [productEditor, setProductEditor] = useState<Product | "new" | null>(null);
  const [inventoryProductId, setInventoryProductId] = useState<string | null>(null);
  const [productCategorySlug, setProductCategorySlug] = useState("");
  const [productSubcategoryId, setProductSubcategoryId] = useState("");
  const [uploadedProductImages, setUploadedProductImages] = useState<
    { name: string; dataUrl: string }[]
  >([]);
  const [productImageError, setProductImageError] = useState("");
  const productImageInputRef = useRef<HTMLInputElement>(null);
  const [categoryEditor, setCategoryEditor] = useState<Category | "new" | null>(null);
  const [categoryMenuGroups, setCategoryMenuGroups] = useState<CategoryMenuGroupDraft[]>([]);
  const [uploadedCategoryImage, setUploadedCategoryImage] = useState<{
    name: string;
    dataUrl: string;
  } | null>(null);
  const [categoryImageError, setCategoryImageError] = useState("");
  const categoryImageInputRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function checkAdminSession() {
      if (!isAdminLoggedIn()) {
        setAuthenticated(false);
        router.replace("/admin/login");
        return;
      }

      try {
        const valid = await verifyAdminSession();
        if (cancelled) return;
        if (!valid) {
          clearAdminSessionFlag();
          setAuthenticated(false);
          router.replace("/admin/login");
          return;
        }

        setAuthenticated(true);
        void syncCatalogForAdmin().catch((error: unknown) => {
          if (!cancelled) {
            setNotice(error instanceof Error ? error.message : "Could not sync the catalog.");
          }
        });
      } catch (error) {
        if (!cancelled) {
          setNotice(error instanceof Error ? error.message : "Could not verify the admin session.");
          setAuthenticated(true);
        }
      }
    }

    void checkAdminSession();
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (authenticated !== true) return <main className="p-8 text-center">Opening admin panel…</main>;
  const customers = deriveCustomers(orders, customOrders);
  const sales = orders
    .filter((order) => order.status !== "Cancelled")
    .reduce((sum, order) => sum + order.total, 0);
  const activeTab = TABS.find((item) => item.id === tab) ?? TABS[0]!;
  const preferredNewProductCategory =
    [...categories]
      .reverse()
      .find((category) =>
        subcategories.some((subcategory) => subcategory.categoryId === category.id),
      )?.slug ??
    categories[0]?.slug ??
    "";

  async function runAdminAction(
    action: () => void | Promise<void>,
    success: string,
  ): Promise<boolean> {
    try {
      await action();
      setNotice(success);
      return true;
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The action could not be completed.");
      return false;
    }
  }

  function openProductEditor(
    product: Product | "new",
    assignment?: { categorySlug: string; subcategoryId: string },
  ) {
    setProductEditor(product);
    setProductCategorySlug(
      product === "new"
        ? (assignment?.categorySlug ?? preferredNewProductCategory)
        : product.categorySlug,
    );
    setProductSubcategoryId(
      product === "new" ? (assignment?.subcategoryId ?? "") : (product.subcategoryId ?? ""),
    );
    setProductImageError("");
    setUploadedProductImages(
      product === "new"
        ? []
        : product.images
          .filter((image) => image.startsWith("data:image/"))
          .map((dataUrl) => ({ name: "Uploaded product image", dataUrl })),
    );
    if (productImageInputRef.current) productImageInputRef.current.value = "";
  }

  function openCategoryEditor(category: Category | "new") {
    setCategoryEditor(category);
    setCategoryMenuGroups(
      category === "new"
        ? [createCategoryMenuGroupDraft()]
        : groupSubcategoriesByHeading(
          subcategories.filter((item) => item.categoryId === category.id),
        ).map((group) =>
          createCategoryMenuGroupDraft(
            group.heading,
            group.subcategories.map((subcategory) => subcategory.name).join(", "),
          ),
        ),
    );
    setUploadedCategoryImage(null);
    setCategoryImageError("");
    if (categoryImageInputRef.current) categoryImageInputRef.current.value = "";
  }

  function closeCategoryEditor() {
    setCategoryEditor(null);
    setUploadedCategoryImage(null);
    setCategoryImageError("");
    if (categoryImageInputRef.current) categoryImageInputRef.current.value = "";
  }

  async function uploadCategoryImage(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setCategoryImageError("");

    try {
      if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
        throw new Error("Choose a PNG, JPG, or WEBP category image.");
      }
      if (file.size > MAX_PRODUCT_IMAGE_UPLOAD_BYTES) {
        throw new Error("The category image must be 10 MB or smaller.");
      }
      setUploadedCategoryImage({
        name: file.name,
        dataUrl: await optimizeImageForStorage(file),
      });
    } catch (error) {
      setCategoryImageError(
        error instanceof Error ? error.message : "The category image could not be uploaded.",
      );
    } finally {
      input.value = "";
    }
  }

  async function uploadProductImages(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);
    if (!files.length) return;
    setProductImageError("");
    const additions: { name: string; dataUrl: string }[] = [];
    try {
      for (const file of files) {
        if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
          throw new Error("Choose PNG, JPG, or WEBP product images.");
        }
        if (file.size > MAX_PRODUCT_IMAGE_UPLOAD_BYTES) {
          throw new Error("Each product image must be 10 MB or smaller.");
        }
        if (uploadedProductImages.length + additions.length >= MAX_PRODUCT_IMAGE_UPLOADS) {
          throw new Error(`You can upload up to ${MAX_PRODUCT_IMAGE_UPLOADS} product images.`);
        }

        additions.push({ name: file.name, dataUrl: await optimizeImageForStorage(file) });
      }
      setUploadedProductImages((current) => [...current, ...additions]);
    } catch (error) {
      setProductImageError(
        error instanceof Error ? error.message : "The product image could not be uploaded.",
      );
    } finally {
      input.value = "";
    }
  }

  async function submitProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const id = productEditor === "new" ? `prd-admin-${Date.now()}` : productEditor?.id;
    if (!id) return;
    const imageList = String(form.get("images"))
      .split(",")
      .map((image) => image.trim())
      .filter(Boolean);
    imageList.push(...uploadedProductImages.map(({ dataUrl }) => dataUrl));
    const price = Number(form.get("price"));
    const comparePrice = Number(form.get("comparePrice"));
    const badges = form
      .getAll("badges")
      .filter((badge): badge is Badge => BADGES.includes(badge as Badge));
    if (!Number.isFinite(price) || price < 0) {
      setNotice("Enter a valid non-negative price.");
      return;
    }
    const product: Product = {
      id,
      slug: "",
      name: String(form.get("name")).trim(),
      categorySlug: String(form.get("category")),
      ...(String(form.get("subcategory") ?? "")
        ? { subcategoryId: String(form.get("subcategory")) }
        : {}),
      price,
      ...(comparePrice > 0 ? { comparePrice } : {}),
      images: imageList,
      description: String(form.get("description")).trim(),
      fabric: String(form.get("fabric")).trim(),
      sizes: String(form.get("sizes"))
        .split(",")
        .map((size) => size.trim())
        .filter(Boolean),
      colors: String(form.get("colors"))
        .split(",")
        .map((color) => color.trim())
        .filter(Boolean),
      badges,
    };
    if (await runAdminAction(() => saveProduct(product), "Product saved.")) {
      setProductEditor(null);
      setUploadedProductImages([]);
      setProductImageError("");
    }
  }

  async function submitCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const editingCategory = categoryEditor && categoryEditor !== "new" ? categoryEditor : undefined;
    const subcategoryGroups = categoryMenuGroups.map((group) => ({
      menuGroup: group.menuGroup.trim(),
      names: group.names
        .split(/[,\n]/)
        .map((name) => name.trim())
        .filter(Boolean),
    }));
    const subcategoryNames = subcategoryGroups.flatMap((group) => group.names);
    if (
      new Set(subcategoryNames.map((name) => name.toLowerCase())).size !== subcategoryNames.length
    ) {
      setNotice("Subcategory names must be unique within a category.");
      return;
    }

    const imageUrl = String(form.get("image")).trim();
    const image = uploadedCategoryImage?.dataUrl ?? (imageUrl || editingCategory?.image || "");
    const category: Category = {
      id: categoryEditor === "new" ? `cat-admin-${Date.now()}` : (editingCategory?.id ?? ""),
      slug: "",
      name: String(form.get("name")).trim(),
      description: String(form.get("description")).trim(),
      image,
    };
    if (
      await runAdminAction(async () => {
        await saveCategory(category);
        await saveCategorySubcategoryGroups(category.id, subcategoryGroups);
      }, "Category saved.")
    ) {
      closeCategoryEditor();
    }
  }

  function submitSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    updateSettings({
      announcement: String(form.get("announcement")),
      heroTitle: String(form.get("heroTitle")),
      heroSubtitle: String(form.get("heroSubtitle")),
      contactEmail: String(form.get("contactEmail")),
      contactPhone: String(form.get("contactPhone")),
      contactAddress: String(form.get("contactAddress")),
      freeShippingAbove: Math.max(0, Number(form.get("freeShippingAbove")) || 0),
    });
    setNotice("Store settings saved.");
  }

  return (
    <main className="admin-interface min-h-screen bg-[#f4f6fa]">
      <header className="border-b border-white/10 bg-[#111827] text-white shadow-lg shadow-slate-950/10">
        <div className="container-page flex min-h-[76px] flex-wrap items-center justify-between gap-4 py-3">
          <div>
            <Link href="/" className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary font-display text-xl font-extrabold text-white shadow-lg shadow-primary/20">
                J
              </span>
              <span>
                <span className="block font-display text-lg font-extrabold tracking-wider">
                  JERZCRAFT
                </span>
                <span className="block text-[11px] text-white/55">Store administration</span>
              </span>
            </Link>
          </div>
          <div className="flex gap-3">
            <Button asChild variant="outline-light" className="normal-case">
              <Link href="/">
                View storefront <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              variant="outline-light"
              className="normal-case"
              onClick={async () => {
                try {
                  await logoutAdmin();
                  router.replace("/admin/login");
                } catch (error) {
                  setNotice(
                    error instanceof Error
                      ? error.message
                      : "Could not sign out of the admin panel.",
                  );
                }
              }}
            >
              Sign out
            </Button>
          </div>
        </div>
      </header>
      <div className="container-page py-8 lg:py-10">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
              Store control center
            </p>
            <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Admin dashboard
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage your catalog, sales, and customer experience.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-emerald-700 shadow-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Store is active
          </div>
        </div>
        <div className="grid min-w-0 items-stretch gap-6 lg:grid-cols-[244px_minmax(0,1fr)]">
          <label className="label-text block lg:hidden">
            Admin section
            <select
              value={tab}
              onChange={(event) => {
                setTab(event.target.value as AdminTab);
                setNotice("");
              }}
              className="field mt-2"
            >
              {TABS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <nav
            aria-label="Admin sections"
            className="hidden gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:flex lg:flex-col lg:overflow-visible"
          >
            <p className="hidden px-3 pb-2 pt-1 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400 lg:block">
              Workspace
            </p>
            {TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-current={tab === item.id ? "page" : undefined}
                onClick={() => {
                  setTab(item.id);
                  setNotice("");
                }}
                className={`group flex shrink-0 items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition-all ${tab === item.id
                  ? "bg-[#111827] text-white shadow-md shadow-slate-900/10"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                  }`}
              >
                <span
                  className={`grid h-8 w-8 place-items-center rounded-lg ${tab === item.id ? "bg-white/10 text-primary" : "bg-slate-100 text-slate-500 group-hover:text-primary"}`}
                >
                  <item.icon className="h-4 w-4" />
                </span>
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            ))}
            <div className="mt-auto hidden border-t border-slate-100 px-3 pt-4 lg:block">
              <p className="text-xs font-semibold text-slate-700">JERZCRAFT Admin</p>
              <p className="mt-1 text-[11px] text-slate-400">Local demo workspace</p>
            </div>
          </nav>
          <div className="min-w-0">
            <div className="mb-4 flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                  Current section
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold">{activeTab.label}</h2>
              </div>
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-primary">
                <activeTab.icon className="h-5 w-5" />
              </span>
            </div>
            {notice && (
              <p
                role="status"
                className="mb-4 rounded-xl border border-primary/20 bg-white px-4 py-3 text-sm shadow-sm"
              >
                {notice}
              </p>
            )}

            {tab === "overview" && (
              <>
                <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {[
                    { label: "Products", value: products.length, icon: Package, tone: "blue" },
                    { label: "Categories", value: categories.length, icon: Tags, tone: "violet" },
                    { label: "Orders", value: orders.length, icon: ClipboardList, tone: "amber" },
                    {
                      label: "Teamwear requests",
                      value: customOrders.length,
                      icon: Shirt,
                      tone: "rose",
                    },
                    { label: "Customers", value: customers.length, icon: Users, tone: "emerald" },
                    {
                      label: "Demo sales",
                      value: formatINR(sales),
                      icon: ChartNoAxesCombined,
                      tone: "cyan",
                    },
                  ].map(({ label, value, icon: Icon, tone }) => (
                    <div
                      key={label}
                      className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-sm font-medium text-slate-500">{label}</p>
                          <p className="mt-3 font-display text-3xl font-extrabold tracking-tight text-slate-900">
                            {value}
                          </p>
                        </div>
                        <span
                          className={`grid h-11 w-11 place-items-center rounded-xl ${tone === "blue"
                            ? "bg-blue-50 text-blue-600"
                            : tone === "violet"
                              ? "bg-violet-50 text-violet-600"
                              : tone === "amber"
                                ? "bg-amber-50 text-amber-600"
                                : tone === "rose"
                                  ? "bg-rose-50 text-rose-600"
                                  : tone === "emerald"
                                    ? "bg-emerald-50 text-emerald-600"
                                    : "bg-cyan-50 text-cyan-600"
                            }`}
                        >
                          <Icon className="h-5 w-5" />
                        </span>
                      </div>
                      <div className="mt-4 h-1 overflow-hidden rounded-full bg-slate-100">
                        <span
                          className={`block h-full w-1/3 rounded-full ${tone === "blue"
                            ? "bg-blue-500"
                            : tone === "violet"
                              ? "bg-violet-500"
                              : tone === "amber"
                                ? "bg-amber-500"
                                : tone === "rose"
                                  ? "bg-rose-500"
                                  : tone === "emerald"
                                    ? "bg-emerald-500"
                                    : "bg-cyan-500"
                            }`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h2 className="font-display text-2xl font-bold">Latest orders</h2>
                      <p className="mt-1 text-sm text-slate-500">
                        A quick look at recent customer activity.
                      </p>
                    </div>
                    <button
                      onClick={() => setTab("orders")}
                      className="rounded-lg px-3 py-2 text-sm font-semibold text-primary transition-colors hover:bg-blue-50"
                    >
                      View all
                    </button>
                  </div>
                  <div className="mt-4 space-y-3">
                    {orders.slice(0, 5).map((order, index) => (
                      <div
                        key={order.id}
                        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl px-3 py-3 text-sm sm:px-4 ${index % 2 === 0 ? "bg-slate-50" : "bg-white"
                          }`}
                      >
                        <span className="flex items-center gap-3">
                          <span className="grid h-9 w-9 place-items-center rounded-lg bg-white text-slate-500 shadow-sm">
                            <Boxes className="h-4 w-4" />
                          </span>
                          <span>
                            <strong className="block text-slate-800">{order.id}</strong>
                            <span className="text-xs text-slate-500">{order.customer.name}</span>
                          </span>
                        </span>
                        <span className="flex items-center gap-3">
                          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                            {order.status}
                          </span>
                          <strong>{formatINR(order.total)}</strong>
                        </span>
                      </div>
                    ))}
                    {orders.length === 0 && (
                      <p className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                        No orders yet. New customer orders will appear here.
                      </p>
                    )}
                  </div>
                </section>
              </>
            )}

            {tab === "products" && (
              <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-bold">Product catalog</h2>
                    <p className="text-sm text-muted-foreground">
                      Add, edit or remove products displayed in the shop.
                    </p>
                  </div>
                  <Button onClick={() => openProductEditor("new")}>Add product</Button>
                </div>
                {productEditor && (
                  < ProductEditorModal
                    editing={productEditor}
                    allProducts={products}
                    categories={categories}
                    subcategories={subcategories}
                    initialCategorySlug={productCategorySlug || preferredNewProductCategory}
                    initialSubcategoryId={productSubcategoryId}
                    onSave={async (product) =>
                      runAdminAction(() => saveProduct(product), "Product saved.")
                    }
                    onClose={() => {
                      setProductEditor(null);
                      setUploadedProductImages([]);
                      setProductImageError("");
                    }}
                    uploadImages={async (files) => {
                      const next: { name: string; dataUrl: string }[] = [];
                      for (const file of Array.from(files).slice(0, 4)) {
                        try {
                          const dataUrl = await optimizeImageForStorage(file);
                          next.push({ name: file.name, dataUrl });
                        } catch (err) {
                          return {
                            images: next,
                            error:
                              err instanceof Error ? err.message : "Could not optimize image.",
                          };
                        }
                      }
                      return { images: next, error: "" };
                    }}
                  />
                )}
                {inventoryProductId && (() => {
                  const invProduct = products.find((p) => p.id === inventoryProductId);
                  return invProduct ? (
                    <InventoryModal
                      product={invProduct}
                      onClose={() => setInventoryProductId(null)}
                    />
                  ) : null;
                })()}
                      <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200">
                        <table className="w-full min-w-[820px] text-left text-sm">
                          <thead className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            <tr>
                              <th className="px-4 py-3">Product</th>
                              <th className="px-3 py-3">Category</th>
                              <th className="px-3 py-3">Variants</th>
                              <th className="px-3 py-3">Colors / Sizes</th>
                              <th className="px-3 py-3">Total Stock</th>
                              <th className="px-3 py-3">Price</th>
                              <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                          </thead>
                            <tbody className="divide-y divide-slate-100 bg-white">
                              {products.map((product) => {
                                const variants = product.variants ?? [];
                                const totalStock = variants.length
                                  ? calculateTotalStock(variants)
                                  : (product.totalStock ?? 0);
                                const hasLowStock = variants.some(
                                  (v) => v.isActive && v.stockQuantity <= (v.lowStockThreshold ?? 5),
                                );
                                const range = getProductPriceRange(product);
                                const categoryName =
                                  categories.find((c) => c.slug === product.categorySlug)?.name ??
                                  product.categorySlug;
                                return (
                                      <tr
                                        key={product.id}
                                        className="transition-colors hover:bg-blue-50/35"
                                      >
                                        <td className="px-4 py-3.5">
                                          <div className="flex items-center gap-3">
                                            {product.images[0] ? (
                                              <img
                                                src={product.images[0]}
                                                alt=""
                                                className="h-12 w-12 rounded-lg border border-slate-200 object-cover"
                                              />
                                            ) : (
                                              <span
                                                aria-hidden="true"
                                                className="grid h-12 w-12 place-items-center rounded-lg bg-slate-100 text-slate-400"
                                              >
                                                <ImagePlus className="h-5 w-5" />
                                              </span>
                                            )}
                                            <div>
                                              <p className="font-semibold text-slate-900">{product.name}</p>
                                              {product.sku && (
                                                  <p className="font-mono text-[11px] text-slate-400">
                                                    {product.sku}
                                                  </p>
                                    )}
                                                </div>
                                </div>
                                        </td>
                                          <td className="px-3 py-3.5">
                                            <span className="inline-block rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                                              {categoryName}
                                            </span>
                                          </td>
                                            <td className="px-3 py-3.5">
                                              <span
                                                className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${variants.length > 0
                                                    ? "bg-blue-50 text-primary"
                                                    : "bg-slate-100 text-slate-500"
                                                  }`}
                                              >
                                                {variants.length} {variants.length === 1 ? "variant" : "variants"}
                                              </span>
                                            </td>
                                              <td className="px-3 py-3.5">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                  {product.colors.length > 0 ? (
                                                    product.colors.map((c) => (
                                                      <span
                                                        key={c}
                                                        title={c}
                                                        className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                                                      >
                                                        <span
                                                          className="h-2.5 w-2.5 rounded-full border border-black/20"
                                                          style={{ backgroundColor: colorHex(c) }}
                                                        />
                                                        {c}
                                                      </span>
                                                    ))
                                                  ) : (
                                                    <span className="text-xs text-slate-400">—</span>
                                                  )}
                                                </div>
                                                <div className="mt-1.5 flex flex-wrap gap-1">
                                                  {product.sizes.map((s) => (
                                                    <span
                                                      key={s}
                                                      className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-600"
                                                    >
                                                      {s}
                                                    </span>
                                                  ))}
                                                </div>
                                              </td>
                                                <td className="px-3 py-3.5">
                                                  {variants.length > 0 ? (
                                                    <span
                                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${totalStock === 0
                                                          ? "bg-rose-100 text-rose-700"
                                                          : hasLowStock
                                                            ? "bg-amber-100 text-amber-800"
                                                            : "bg-emerald-100 text-emerald-700"
                                    }`}
                                  >
                                                  {totalStock}
                                                  {hasLowStock && " · Low"}
                                                </span>
                                                ) : (
                                                <span className="inline-block rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                                                  Standard
                                                </span>
                                )}
                                              </td>
                                                <td className="px-3 py-3.5 font-bold text-slate-900">
                                                  {range.min === range.max
                                                    ? formatINR(range.min)
                                                    : `${formatINR(range.min)} – ${formatINR(range.max)}`}
                                                </td>
                              <td className="px-4 py-3.5 text-right">
                                                      <div className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
                                                        <button
                                                          type="button"
                                                          onClick={() => setInventoryProductId(product.id)}
                                                          className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-white"
                                                        >
                                                          Inventory
                                  </button>
                                                      <button
                                                        type="button"
                                                        onClick={() => openProductEditor(product)}
                                                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100"
                                                      >
                                                        Edit
                                  </button>
                                                    <button
                                                      type="button"
                                                      onClick={() => {
                                                        if (window.confirm(`Delete "${product.name}"?`))
                                                          void runAdminAction(
                                                            () => deleteProduct(product.id),
                                                            "Product deleted.",
                                                          );
                                                      }}
                                                      className="rounded-lg border border-rose-200 bg-rose-50/70 px-2.5 py-1.5 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-600 hover:text-white"
                                                    >
                                                      Delete
                                                  </button>
                                                </div>
                                              </td>
                                            </tr>
                                            );
                        })}
                                          </tbody>
                                        </table>
                                      </div>
                                    </section>
            )}

                                    {tab === "categories" && (
                                      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                          <div>
                                            <h2 className="font-display text-2xl font-bold">Categories</h2>
                                            <p className="text-sm text-muted-foreground">
                                              Add multiple subcategories to a category, then add products to each one.
                                            </p>
                                          </div>
                                          <Button onClick={() => openCategoryEditor("new")}>Add category</Button>
                                        </div>
                                        {categoryEditor && (
                                          <form
                                            key={categoryEditor === "new" ? "new" : categoryEditor.id}
                                            onSubmit={submitCategory}
                                            className="mt-5 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2"
                                          >
                                            <h3 className="font-display text-xl font-bold sm:col-span-2">
                                              {categoryEditor === "new" ? "New category" : "Edit category"}
                                            </h3>
                                            <label className="label-text">
                                              Name
                                              <input
                                                name="name"
                                                required
                                                defaultValue={categoryEditor === "new" ? "" : categoryEditor.name}
                                                className="field mt-1"
                                              />
                                            </label>
                                            <label className="label-text">
                                              Image URL (optional)
                                              <input
                                                name="image"
                                                defaultValue={
                                                  categoryEditor === "new" || categoryEditor.image.startsWith("data:image/")
                                                    ? ""
                                                    : categoryEditor.image
                                                }
                                                placeholder="Paste an image URL or upload a file"
                                                className="field mt-1"
                                              />
                                            </label>
                                            <div className="sm:col-span-2">
                                              <input
                                                ref={categoryImageInputRef}
                                                type="file"
                                                accept="image/png,image/jpeg,image/webp"
                                                aria-label="Upload category image"
                                                className="sr-only"
                                                onChange={uploadCategoryImage}
                                              />
                                              <div className="flex flex-wrap items-center gap-3">
                                                <Button
                                                  type="button"
                                                  variant="outline"
                                                  onClick={() => categoryImageInputRef.current?.click()}
                                                >
                                                  <ImagePlus className="mr-2 h-4 w-4" />
                                                  Upload image from device
                                                </Button>
                                                <span className="text-xs text-muted-foreground">
                                                  PNG, JPG, or WEBP · up to 10 MB
                                                </span>
                                              </div>
                                              {(uploadedCategoryImage ||
                                                (categoryEditor !== "new" && categoryEditor.image)) && (
                                                  <div className="mt-3 flex items-center gap-3">
                                                    <img
                                                      src={
                                                        uploadedCategoryImage?.dataUrl ??
                                                        (categoryEditor !== "new" ? categoryEditor.image : "")
                                                      }
                                                      alt="Category image preview"
                                                      className="h-16 w-16 rounded-lg border object-cover"
                                                    />
                                                    <span className="text-sm text-muted-foreground">
                                                      {uploadedCategoryImage?.name ?? "Current category image"}
                                                    </span>
                                                    {uploadedCategoryImage && (
                                                      <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() => setUploadedCategoryImage(null)}
                                                      >
                                                        Remove upload
                                                      </Button>
                                                    )}
                                                  </div>
                                                )}
                                              {categoryImageError && (
                                                <p role="alert" className="mt-2 text-sm text-destructive">
                                                  {categoryImageError}
                                                </p>
                                              )}
                                            </div>
                                            <label className="label-text sm:col-span-2">
                                              Description (optional)
                                              <textarea
                                                name="description"
                                                defaultValue={categoryEditor === "new" ? "" : categoryEditor.description}
                                                className="field mt-1"
                                              />
                                            </label>
                                            <div className="space-y-3 sm:col-span-2">
                                              <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div>
                                                  <h4 className="text-sm font-bold">Shop menu groups</h4>
                                                  <p className="text-xs text-muted-foreground">
                                                    Add a heading and its subcategories. Add products to each subcategory
                                                    after saving.
                                                  </p>
                                                </div>
                                                <Button
                                                  type="button"
                                                  size="sm"
                                                  variant="outline"
                                                  onClick={() =>
                                                    setCategoryMenuGroups((groups) => [
                                                      ...groups,
                                                      createCategoryMenuGroupDraft(),
                                                    ])
                                                  }
                                                >
                                                  Add menu heading
                                                </Button>
                                              </div>
                                              {categoryMenuGroups.map((group, index) => (
                                                <section
                                                  key={group.id}
                                                  className="grid gap-3 rounded-lg border border-slate-200 bg-white p-3 sm:grid-cols-2"
                                                >
                                                  <div className="flex items-center justify-between gap-3 sm:col-span-2">
                                                    <h5 className="text-sm font-semibold">Menu group {index + 1}</h5>
                                                    {categoryMenuGroups.length > 1 && (
                                                      <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() =>
                                                          setCategoryMenuGroups((groups) =>
                                                            groups.filter((item) => item.id !== group.id),
                                                          )
                                                        }
                                                      >
                                                        Remove group
                                                      </Button>
                                                    )}
                                                  </div>
                                                  <label className="label-text">
                                                    Heading
                                                    <input
                                                      value={group.menuGroup}
                                                      onChange={(event) =>
                                                        setCategoryMenuGroups((groups) =>
                                                          groups.map((item) =>
                                                            item.id === group.id
                                                              ? { ...item, menuGroup: event.target.value }
                                                              : item,
                                                          ),
                                                        )
                                                      }
                                                      placeholder="e.g. Trending or Clothing"
                                                      className="field mt-1"
                                                    />
                                                  </label>
                                                  <label className="label-text">
                                                    Subcategory names
                                                    <textarea
                                                      value={group.names}
                                                      onChange={(event) =>
                                                        setCategoryMenuGroups((groups) =>
                                                          groups.map((item) =>
                                                            item.id === group.id
                                                              ? { ...item, names: event.target.value }
                                                              : item,
                                                          ),
                                                        )
                                                      }
                                                      placeholder="Tops, Shorts, Tracksuits"
                                                      className="field mt-1"
                                                    />
                                                    <span className="mt-1 block text-xs font-normal text-muted-foreground">
                                                      Separate multiple subcategories with commas.
                                                    </span>
                                                  </label>
                                                </section>
                                              ))}
                                            </div>
                                            <div className="flex gap-2 sm:col-span-2">
                                              <Button>Save category</Button>
                                              <Button type="button" variant="outline" onClick={closeCategoryEditor}>
                                                Cancel
                                              </Button>
                                            </div>
                                          </form>
                                        )}
                                        <div className="mt-5 divide-y divide-border">
                                          {categories.map((category) => {
                                            const categorySubcategories = subcategories.filter(
                                              (item) => item.categoryId === category.id,
                                            );
                                            const subcategoryGroups = groupSubcategoriesByHeading(categorySubcategories);
                                            return (
                                              <div key={category.id} className="py-3">
                                                <div className="flex flex-wrap items-center gap-3">
                                                  {category.image ? (
                                                    <img
                                                      src={category.image}
                                                      alt=""
                                                      className="h-12 w-12 rounded object-cover"
                                                    />
                                                  ) : (
                                                    <span
                                                      aria-hidden="true"
                                                      className="grid h-12 w-12 place-items-center rounded bg-slate-100 text-slate-400"
                                                    >
                                                      <ImagePlus className="h-5 w-5" />
                                                    </span>
                                                  )}
                                                  <div className="min-w-40 flex-1">
                                                    <p className="font-semibold">{category.name}</p>
                                                    <p className="text-xs text-muted-foreground">
                                                      Subcategories:{" "}
                                                      {subcategories
                                                        .filter((item) => item.categoryId === category.id)
                                                        .map((item) => item.name)
                                                        .join(", ") || "None"}
                                                    </p>
                                                  </div>
                                                  <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => openCategoryEditor(category)}
                                                  >
                                                    Edit category & menu
                                                  </Button>
                                                  <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => {
                                                      if (window.confirm(`Delete "${category.name}"?`))
                                                        void runAdminAction(
                                                          () => deleteCategory(category.id),
                                                          "Category deleted.",
                                                        );
                                                    }}
                                                  >
                                                    Delete
                                                  </Button>
                                                </div>
                                                <div className="ml-4 space-y-4 border-l-2 border-slate-100 pl-4 sm:ml-16">
                                                  {subcategoryGroups.length ? (
                                                    subcategoryGroups.map((group) => (
                                                      <section
                                                        key={`${category.id}-${group.heading.toLowerCase() || "other"}`}
                                                        className="rounded-lg bg-slate-50 p-3"
                                                      >
                                                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                                          <h3 className="font-display font-bold">
                                                            {group.heading || "Other subcategories"}
                                                          </h3>
                                                        </div>
                                                        <div>
                                                          {group.subcategories.map((subcategory) => {
                                                            const subcategoryProducts = products.filter(
                                                              (product) => product.subcategoryId === subcategory.id,
                                                            );
                                                            return (
                                                              <div
                                                                key={subcategory.id}
                                                                className="border-b border-slate-200 py-3 last:border-b-0"
                                                              >
                                                                <div className="flex flex-wrap items-center justify-between gap-3">
                                                                  <div className="min-w-40 flex-1">
                                                                    <p className="font-medium">{subcategory.name}</p>
                                                                    {subcategoryProducts.length ? (
                                                                      <p className="mt-1 text-xs text-muted-foreground">
                                                                        Products:{" "}
                                                                        {subcategoryProducts
                                                                          .map((product) => product.name)
                                                                          .join(", ")}
                                                                      </p>
                                                                    ) : (
                                                                      <p className="mt-1 text-xs text-muted-foreground">
                                                                        No products yet
                                                                      </p>
                                                                    )}
                                                                  </div>
                                                                  <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    onClick={() => {
                                                                      setTab("products");
                                                                      setNotice("");
                                                                      openProductEditor("new", {
                                                                        categorySlug: category.slug,
                                                                        subcategoryId: subcategory.id,
                                                                      });
                                                                    }}
                                                                  >
                                                                    Add product
                                                                  </Button>
                                                                </div>
                                                              </div>
                                                            );
                                                          })}
                                                        </div>
                                                      </section>
                                                    ))
                                                  ) : (
                                                    <p className="py-3 text-xs text-muted-foreground">
                                                      No menu headings yet. Use Add menu heading to organize subcategories.
                                                    </p>
                                                  )}
                                                </div>
                                              </div>
                                            );
                                          })}
                                        </div>
                                      </section>
                                    )}

                                    {tab === "orders" && (
                                      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                                        <h2 className="font-display text-2xl font-bold">Customer orders</h2>
                                        {orders.length ? (
                                          <div className="mt-4 space-y-4">
                                            {orders.map((order) => (
                                              <article key={order.id} className="rounded-lg border border-border p-4">
                                                <div className="flex flex-wrap justify-between gap-3">
                                                  <div>
                                                    <p className="font-bold">
                                                      {order.id} · {order.customer.name}
                                                    </p>
                                                    <p className="text-sm text-muted-foreground">
                                                      {order.customer.email} · {order.customer.phone}
                                                    </p>
                                                    <p className="mt-1 text-xs text-muted-foreground">
                                                      {order.customer.address}, {order.customer.city},{" "}
                                                      {order.customer.state} {order.customer.pincode} ·{" "}
                                                      {formatDateTime(order.createdAt)}
                                                    </p>
                                                  </div>
                                                  <strong>{formatINR(order.total)}</strong>
                                                </div>
                                                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                                                  <select
                                                    aria-label={`Status for order ${order.id}`}
                                                    value={order.status}
                                                    onChange={(event) =>
                                                      updateOrderStatus(order.id, event.target.value as OrderStatus)
                                                    }
                                                    className="field w-auto"
                                                  >
                                                    {ORDER_STATUSES.map((status) => (
                                                      <option key={status}>{status}</option>
                                                    ))}
                                                  </select>
                                                  <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => {
                                                      if (window.confirm(`Delete order ${order.id}?`))
                                                        runAdminAction(() => deleteOrder(order.id), "Order deleted.");
                                                    }}
                                                  >
                                                    Delete order
                                                  </Button>
                                                </div>
                                                <ul className="mt-3 space-y-1 text-sm">
                                                  {order.items.map((item, index) => (
                                                    <li key={`${item.productId}-${index}`}>
                                                      {item.qty} × {item.name} · {item.size} / {item.color} ·{" "}
                                                      {formatINR(item.price * item.qty)}
                                                    </li>
                                                  ))}
                                                </ul>
                                              </article>
                                            ))}
                                          </div>
                                        ) : (
                                          <p className="mt-4 text-sm text-muted-foreground">No orders yet.</p>
                                        )}
                                      </section>
                                    )}

                                    {tab === "custom" && (
                                      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                                        <h2 className="font-display text-2xl font-bold">Custom teamwear requests</h2>
                                        {customOrders.length ? (
                                          <div className="mt-4 space-y-4">
                                            {customOrders.map((order) => (
                                              <article key={order.id} className="rounded-lg border border-border p-4">
                                                <div className="flex flex-wrap items-start justify-between gap-4">
                                                  <div className="flex gap-4">
                                                    {order.logoDataUrl && (
                                                      <img
                                                        src={order.logoDataUrl}
                                                        alt={`${order.teamName} logo`}
                                                        className="h-16 w-16 rounded border border-border object-contain p-1"
                                                      />
                                                    )}
                                                    <div>
                                                      <p className="font-bold">
                                                        {order.customizationType === "single"
                                                          ? "Single jersey"
                                                          : "Team kit"}{" "}
                                                        · {order.teamName}
                                                        {order.jerseyNumber ? ` · #${order.jerseyNumber}` : ""} ·{" "}
                                                        {order.jerseyType}
                                                      </p>
                                                      <p className="text-sm text-muted-foreground">
                                                        {order.customer.name} · {order.customer.email} ·{" "}
                                                        {order.customer.phone}
                                                      </p>
                                                      <p className="mt-1 text-sm">
                                                        {order.totalQty} pieces · {order.primaryColor} /{" "}
                                                        {order.secondaryColor} · logo: {order.logoPlacement}
                                                      </p>
                                                      <p className="text-sm font-semibold">
                                                        {formatINR(order.estimatedTotal)} · {order.id} ·{" "}
                                                        {formatDateTime(order.createdAt)}
                                                      </p>
                                                      {order.notes && (
                                                        <p className="mt-2 text-sm text-muted-foreground">{order.notes}</p>
                                                      )}
                                                    </div>
                                                  </div>
                                                  <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => {
                                                      if (window.confirm(`Delete request ${order.id}?`))
                                                        runAdminAction(
                                                          () => deleteCustomOrder(order.id),
                                                          "Request deleted.",
                                                        );
                                                    }}
                                                  >
                                                    Delete
                                                  </Button>
                                                </div>
                                                <details className="mt-3 text-sm">
                                                  <summary className="cursor-pointer font-semibold">
                                                    Player roster ({order.members.length})
                                                  </summary>
                                                  <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                                                    {order.members.map((member) => (
                                                      <li key={member.id}>
                                                        {member.number}. {member.name} · {member.size} · {member.color}
                                                      </li>
                                                    ))}
                                                  </ul>
                                                </details>
                                                <select
                                                  aria-label={`Status for teamwear request ${order.id}`}
                                                  value={order.status}
                                                  onChange={(event) =>
                                                    updateCustomOrderStatus(order.id, event.target.value as OrderStatus)
                                                  }
                                                  className="field mt-3 w-auto"
                                                >
                                                  {ORDER_STATUSES.map((status) => (
                                                    <option key={status}>{status}</option>
                                                  ))}
                                                </select>
                                              </article>
                                            ))}
                                          </div>
                                        ) : (
                                          <p className="mt-4 text-sm text-muted-foreground">No custom requests yet.</p>
                                        )}
                                      </section>
                                    )}

                                    {tab === "customers" && (
                                      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                                        <h2 className="font-display text-2xl font-bold">Customers</h2>
                                        {customers.length ? (
                                          <div className="mt-4 overflow-x-auto">
                                            <table className="w-full min-w-[640px] text-left text-sm">
                                              <thead>
                                                <tr className="border-b border-border text-muted-foreground">
                                                  <th className="py-3">Customer</th>
                                                  <th>Contact</th>
                                                  <th>Orders</th>
                                                  <th>Last order</th>
                                                  <th className="text-right">Spend</th>
                                                </tr>
                                              </thead>
                                              <tbody>
                                                {customers.map((customer) => (
                                                  <tr key={customer.id} className="border-b border-border/70">
                                                    <td className="py-3 font-semibold">{customer.name}</td>
                                                    <td>
                                                      {customer.email}
                                                      <br />
                                                      {customer.phone}
                                                    </td>
                                                    <td>{customer.orderCount}</td>
                                                    <td>{formatDateTime(customer.lastOrderAt)}</td>
                                                    <td className="text-right">{formatINR(customer.totalSpent)}</td>
                                                  </tr>
                                                ))}
                                              </tbody>
                                            </table>
                                          </div>
                                        ) : (
                                          <p className="mt-4 text-sm text-muted-foreground">No customers yet.</p>
                                        )}
                                      </section>
                                    )}

                                    {tab === "settings" && (
                                      <form
                                        onSubmit={submitSettings}
                                        className="mt-6 grid max-w-3xl gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2"
                                      >
                                        <h2 className="font-display text-2xl font-bold sm:col-span-2">Store settings</h2>
                                        <label className="label-text sm:col-span-2">
                                          Announcement bar
                                          <input
                                            name="announcement"
                                            required
                                            defaultValue={settings.announcement}
                                            className="field mt-1"
                                          />
                                        </label>
                                        <label className="label-text">
                                          Homepage headline
                                          <input
                                            name="heroTitle"
                                            required
                                            defaultValue={settings.heroTitle}
                                            className="field mt-1"
                                          />
                                        </label>
                                        <label className="label-text">
                                          Free shipping threshold (₹)
                                          <input
                                            name="freeShippingAbove"
                                            type="number"
                                            min="0"
                                            defaultValue={settings.freeShippingAbove}
                                            className="field mt-1"
                                          />
                                        </label>
                                        <label className="label-text sm:col-span-2">
                                          Homepage subtitle
                                          <textarea
                                            name="heroSubtitle"
                                            required
                                            defaultValue={settings.heroSubtitle}
                                            className="field mt-1"
                                          />
                                        </label>
                                        <label className="label-text">
                                          Contact email
                                          <input
                                            name="contactEmail"
                                            type="email"
                                            required
                                            defaultValue={settings.contactEmail}
                                            className="field mt-1"
                                          />
                                        </label>
                                        <label className="label-text">
                                          Contact phone
                                          <input
                                            name="contactPhone"
                                            required
                                            defaultValue={settings.contactPhone}
                                            className="field mt-1"
                                          />
                                        </label>
                                        <label className="label-text sm:col-span-2">
                                          Contact address
                                          <textarea
                                            name="contactAddress"
                                            required
                                            defaultValue={settings.contactAddress}
                                            className="field mt-1"
                                          />
                                        </label>
                                        <Button className="sm:col-span-2">Save settings</Button>
                                      </form>
                                    )}
                                  </div>
        </div>
                          </div>
                        </main>
                        );
}
