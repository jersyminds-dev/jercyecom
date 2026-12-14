"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowUpRight,
  Award,
  BookOpen,
  Boxes,
  CalendarDays,
  CheckCircle2,
  ChartNoAxesCombined,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Clock3,
  Eye,
  Filter,
  FolderTree,
  ImagePlus,
  LayoutDashboard,
  MapPin,
  Menu,
  MessageSquareText,
  Package,
  Search,
  Settings2,
  Shirt,
  Tags,
  Trash2,
  Truck,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { CategoryManagement } from "@/components/admin/category-management";
import { CertificateManagement } from "@/components/admin/certificate-management";
import { CatalogueManagement } from "@/components/admin/catalogue-management";
import { ClientManagement } from "@/components/admin/client-management";
import { ContactMessageManagement } from "@/components/admin/contact-message-management";
import { InventoryModal } from "@/components/admin/inventory-drawer";
import { InventoryManagement } from "@/components/admin/inventory-management";
import { HomepageCategorySettings } from "@/components/admin/homepage-category-settings";
import { ProductEditorModal } from "@/components/admin/product-editor-modal";
import { StoreSettingsPanel } from "@/components/admin/store-settings-panel";
import { TestimonialManagement } from "@/components/admin/testimonial-management";
import { Button } from "@/components/ui/button";
import { calculateTotalStock, getProductPriceRange } from "@/lib/inventory";
import { isCategoryActive, sortByDisplayOrder } from "@/lib/category-helpers";
import { colorHex } from "@/lib/defaults";
import { optimizeImageForStorage } from "@/lib/image-optimization";
import {
  deleteCategory,
  deleteSubcategory,
  deleteCustomOrder,
  deleteOrder,
  deleteProduct,
  deriveCustomers,
  formatDateTime,
  formatINR,
  isAdminLoggedIn,
  logoutAdmin,
  clearAdminSessionFlag,
  refreshCatalogFromServer,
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
  | "overview"
  | "products"
  | "inventory"
  | "categories"
  | "homepage-categories"
  | "subcategories"
  | "orders"
  | "custom"
  | "contact-messages"
  | "testimonials"
  | "customers"
  | "clients"
  | "certificates"
  | "catalogues"
  | "settings";
const TABS: {
  id: AdminTab;
  label: string;
  description: string;
  group: "Main" | "Catalog" | "Sales & CRM" | "Content & Settings";
  icon: LucideIcon;
}[] = [
    {
      id: "overview",
      label: "Overview",
      description: "Store KPIs, recent activity, and quick links.",
      group: "Main",
      icon: LayoutDashboard,
    },
    {
      id: "products",
      label: "Products",
      description: "Add, edit, or organize catalog products.",
      group: "Catalog",
      icon: Package,
    },
    {
      id: "inventory",
      label: "Inventory",
      description: "Track variant stock levels and SKUs.",
      group: "Catalog",
      icon: Boxes,
    },
    {
      id: "categories",
      label: "Categories",
      description: "Manage top-level store categories.",
      group: "Catalog",
      icon: Tags,
    },
    {
      id: "subcategories",
      label: "Subcategories",
      description: "Organize menu groups and collections.",
      group: "Catalog",
      icon: FolderTree,
    },
    {
      id: "orders",
      label: "Orders",
      description: "Review and fulfill customer orders.",
      group: "Sales & CRM",
      icon: ClipboardList,
    },
    {
      id: "custom",
      label: "Teamwear requests",
      description: "Manage custom squad kit inquiries.",
      group: "Sales & CRM",
      icon: Shirt,
    },
    {
      id: "contact-messages",
      label: "Contact messages",
      description: "Read inquiries submitted via Contact Us.",
      group: "Sales & CRM",
      icon: MessageSquareText,
    },
    {
      id: "customers",
      label: "Customers",
      description: "Customer directory and spend history.",
      group: "Sales & CRM",
      icon: Users,
    },
    {
      id: "testimonials",
      label: "Testimonials",
      description: "Publish and curate customer reviews.",
      group: "Content & Settings",
      icon: MessageSquareText,
    },
    {
      id: "clients",
      label: "Clients",
      description: "Manage partner & club showcase gallery.",
      group: "Content & Settings",
      icon: ImagePlus,
    },
    {
      id: "certificates",
      label: "Certificates",
      description: "Upload quality & award certificates.",
      group: "Content & Settings",
      icon: Award,
    },
    {
      id: "catalogues",
      label: "Catalogues PDF",
      description: "Manage downloadable PDF catalogues.",
      group: "Content & Settings",
      icon: BookOpen,
    },
    {
      id: "settings",
      label: "Store settings",
      description: "Configure storefront messaging and contact details.",
      group: "Content & Settings",
      icon: Settings2,
    },
  ];
const TAB_GROUPS = ["Main", "Catalog", "Sales & CRM", "Content & Settings"] as const;
const BADGES: Badge[] = ["featured", "bestseller", "new"];
const MAX_PRODUCT_IMAGE_UPLOAD_BYTES = 10 * 1024 * 1024;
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

export default function AdminDashboard() {
  const { orders, customOrders, products, categories, subcategories, settings } = useStore();
  const router = useRouter();
  const [authenticated, setAuthenticated] = useState<boolean>();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [orderSearch, setOrderSearch] = useState("");
  const [orderDateRange, setOrderDateRange] = useState("30");
  const [orderStatusFilter, setOrderStatusFilter] = useState<OrderStatus | "all">("all");
  const [orderPage, setOrderPage] = useState(1);
  const [selectedSubcategoryParentId, setSelectedSubcategoryParentId] = useState<string>("all");
  const [productEditor, setProductEditor] = useState<Product | "new" | null>(null);
  const [inventoryProductId, setInventoryProductId] = useState<string | null>(null);
  const [productCategorySlug, setProductCategorySlug] = useState("");
  const [productSubcategoryId, setProductSubcategoryId] = useState("");
  const [fetchedSubcategories, setFetchedSubcategories] = useState<Subcategory[]>([]);
  const [loadingSubcategories, setLoadingSubcategories] = useState(false);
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

  useEffect(() => {
    const selectedCategory = categories.find((c) => c.slug === productCategorySlug);
    if (!selectedCategory) {
      setFetchedSubcategories([]);
      return;
    }
    let cancelled = false;
    setLoadingSubcategories(true);
    fetch(`/api/subcategories/category/${encodeURIComponent(selectedCategory.id)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { subcategories?: Subcategory[] } | null) => {
        if (!cancelled && data && Array.isArray(data.subcategories)) {
          setFetchedSubcategories(data.subcategories);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFetchedSubcategories(
            subcategories.filter(
              (s) => s.categoryId === selectedCategory.id && s.isActive !== false,
            ),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSubcategories(false);
      });
    return () => {
      cancelled = true;
    };
  }, [productCategorySlug, categories, subcategories]);

  if (authenticated !== true) return <main className="p-8 text-center">Opening admin panel…</main>;
  const customers = deriveCustomers(orders, customOrders);
  const sales = orders
    .filter((order) => order.status !== "Cancelled")
    .reduce((sum, order) => sum + order.total, 0);
  const searchTerm = orderSearch.trim().toLowerCase();
  const dateCutoff =
    orderDateRange === "all" ? null : Date.now() - Number(orderDateRange) * 24 * 60 * 60 * 1000;
  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      !searchTerm ||
      order.id.toLowerCase().includes(searchTerm) ||
      order.customer.name.toLowerCase().includes(searchTerm);
    const matchesStatus = orderStatusFilter === "all" || order.status === orderStatusFilter;
    const createdAt = Date.parse(order.createdAt);
    const matchesDate =
      dateCutoff === null || (Number.isFinite(createdAt) && createdAt >= dateCutoff);
    return matchesSearch && matchesStatus && matchesDate;
  });
  const orderPageSize = 5;
  const orderPageCount = Math.max(1, Math.ceil(filteredOrders.length / orderPageSize));
  const currentOrderPage = Math.min(orderPage, orderPageCount);
  const pageOrders = filteredOrders.slice(
    (currentOrderPage - 1) * orderPageSize,
    currentOrderPage * orderPageSize,
  );
  const orderPageNumbers = Array.from(
    { length: Math.min(3, orderPageCount) },
    (_, index) => Math.max(1, Math.min(currentOrderPage - 1, orderPageCount - 2)) + index,
  );
  const availableOrderStatuses = Array.from(new Set(orders.map((order) => order.status)));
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
    const selectedCat = categories.find((c) => c.slug === String(form.get("category")));
    const product: Product = {
      id,
      slug: "",
      name: String(form.get("name")).trim(),
      ...(selectedCat ? { categoryId: selectedCat.id } : {}),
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

  const tabCounts: Partial<Record<AdminTab, number>> = {
    products: products.length,
    categories: categories.length,
    subcategories: subcategories.length,
    orders: orders.length,
    custom: customOrders.length,
    customers: customers.length,
  };

  function selectTab(nextTab: AdminTab) {
    setTab(nextTab);
    setNotice("");
    setMobileNavOpen(false);
  }

  function renderSidebarNav() {
    return (
      <div className="flex h-full flex-col bg-[#0f172a] text-white">
        <div className="box-border flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="inline-flex items-center rounded-lg bg-white px-2 py-1 shadow-xs">
              <img
                src="/images/logo%20(1).svg?v=2"
                alt="JERSEYMINDS"
                width={981}
                height={683}
                className="h-6 w-auto object-contain"
              />
            </span>
            <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-200">
              Admin
            </span>
          </Link>
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileNavOpen(false)}
            className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav
          aria-label="Admin sections"
          className="flex-1 space-y-3 overflow-y-auto px-3 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {TAB_GROUPS.map((group) => (
            <div key={group}>
              <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                {group}
              </p>
              <div className="space-y-0.5">
                {TABS.filter((item) => item.group === group).map((item) => {
                  const active = tab === item.id;
                  const count = tabCounts[item.id];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-current={active ? "page" : undefined}
                      onClick={() => selectTab(item.id)}
                      className={`group flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] font-medium transition-colors ${active
                        ? "bg-primary text-white shadow-sm shadow-primary/30"
                        : "text-slate-300 hover:bg-white/8 hover:text-white"
                        }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <item.icon
                          className={`h-4 w-4 shrink-0 ${active ? "text-white" : "text-slate-400 group-hover:text-white"
                            }`}
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {count !== undefined && count > 0 && (
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${active
                            ? "bg-white/20 text-white"
                            : "bg-white/10 text-slate-300 group-hover:bg-white/15"
                            }`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>
    );
  }

  return (
    <main className="admin-interface flex min-h-screen bg-[#f4f6fa] text-slate-900">
      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:w-64 lg:shrink-0">
        {renderSidebarNav()}
      </aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            aria-hidden="true"
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl">
            {renderSidebarNav()}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 box-border flex h-16 shrink-0 items-center border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex h-full w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileNavOpen(true)}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <span className="hidden h-9 w-9 shrink-0 place-items-center rounded-lg bg-blue-50 text-primary sm:grid">
                <activeTab.icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-semibold leading-tight tracking-tight text-slate-900">
                  {activeTab.label}
                </h1>
                <p className="hidden truncate text-[11px] leading-tight text-slate-500 sm:block">
                  {activeTab.description}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/70 px-2.5 py-1 text-xs font-medium text-emerald-700 md:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Store active
              </span>
              <Button
                asChild
                size="sm"
                variant="outline"
                className="h-8 rounded-lg px-3 text-xs font-medium normal-case"
              >
                <Link href="/">
                  <span className="hidden sm:inline">View storefront</span>
                  <span className="sm:hidden">Store</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-8 rounded-lg border-slate-200 px-3 text-xs font-medium text-slate-700 normal-case hover:border-red-200 hover:bg-red-50 hover:text-red-700"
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

        <div className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8 [&>section]:mt-0">
          {notice && (
            <div
              role="status"
              className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-primary/25 bg-white px-4 py-3 text-sm font-medium text-slate-800 shadow-sm"
            >
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>{notice}</span>
              </div>
              <button
                type="button"
                aria-label="Dismiss notice"
                onClick={() => setNotice("")}
                className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {tab === "overview" && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    label: "Total sales",
                    value: formatINR(sales),
                    icon: ChartNoAxesCombined,
                    tone: "bg-cyan-50 text-cyan-600",
                    bar: "bg-cyan-500",
                    target: "orders" as AdminTab,
                  },
                  {
                    label: "Orders",
                    value: orders.length,
                    icon: ClipboardList,
                    tone: "bg-amber-50 text-amber-600",
                    bar: "bg-amber-500",
                    target: "orders" as AdminTab,
                  },
                  {
                    label: "Products",
                    value: products.length,
                    icon: Package,
                    tone: "bg-blue-50 text-blue-600",
                    bar: "bg-blue-500",
                    target: "products" as AdminTab,
                  },
                  {
                    label: "Customers",
                    value: customers.length,
                    icon: Users,
                    tone: "bg-emerald-50 text-emerald-600",
                    bar: "bg-emerald-500",
                    target: "customers" as AdminTab,
                  },
                ].map(({ label, value, icon: Icon, tone, bar, target }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => selectTab(target)}
                    className="group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          {label}
                        </p>
                        <p className="price-featured mt-2.5 tracking-tight text-slate-900">
                          {value}
                        </p>
                      </div>
                      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${tone}`}>
                        <Icon className="h-5 w-5" />
                      </span>
                    </div>
                    <div className="mt-4 h-1 overflow-hidden rounded-full bg-slate-100">
                      <span className={`block h-full w-1/3 rounded-full ${bar}`} />
                    </div>
                  </button>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  {
                    label: "Categories",
                    value: categories.length,
                    icon: Tags,
                    tone: "bg-violet-50 text-violet-600",
                    target: "categories" as AdminTab,
                  },
                  {
                    label: "Subcategories",
                    value: subcategories.length,
                    icon: FolderTree,
                    tone: "bg-blue-50 text-blue-600",
                    target: "subcategories" as AdminTab,
                  },
                  {
                    label: "Teamwear requests",
                    value: customOrders.length,
                    icon: Shirt,
                    tone: "bg-rose-50 text-rose-600",
                    target: "custom" as AdminTab,
                  },
                ].map(({ label, value, icon: Icon, tone, target }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => selectTab(target)}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                  >
                    <div className="flex items-center gap-3.5">
                      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tone}`}>
                        <Icon className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-xs font-medium text-slate-500">{label}</p>
                        <p className="text-xl font-bold text-slate-900 tabular-nums">{value}</p>
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  </button>
                ))}
              </div>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-bold">Latest orders</h2>
                    <p className="mt-1 text-sm text-slate-500">
                      A quick look at recent customer activity.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectTab("orders")}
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
            </div>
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

          {tab === "inventory" && (
            <InventoryManagement products={products} onNotice={setNotice} />
          )}

          {tab === "categories" && (
            <>
              <CategoryManagement
                view="categories"
                categories={categories}
                subcategories={subcategories}
                products={products}
                onManageSubcategories={(catId) => {
                  setSelectedSubcategoryParentId(catId);
                  setTab("subcategories");
                }}
                onCatalogMutated={async () => {
                  await refreshCatalogFromServer();
                }}
                onNotice={setNotice}
              />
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
                              const subCount = subcategories.filter(
                                (item) => item.categoryId === category.id,
                              ).length;
                              const prodCount = products.filter(
                                (item) =>
                                  item.categoryId === category.id ||
                                  item.categorySlug === category.slug,
                              ).length;
                              const message =
                                subCount > 0 || prodCount > 0
                                  ? `Delete "${category.name}" along with ${subCount} subcategory(s) and ${prodCount} product(s) from the database?`
                                  : `Delete "${category.name}"?`;
                              if (window.confirm(message)) {
                                void runAdminAction(async () => {
                                  await deleteCategory(category.id, { cascade: true });
                                  if (
                                    categoryEditor !== "new" &&
                                    categoryEditor?.id === category.id
                                  ) {
                                    setCategoryEditor(null);
                                  }
                                }, "Category deleted.");
                              }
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
                                          <div className="flex flex-wrap items-center gap-2">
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
                                            <Button
                                              size="sm"
                                              variant="outline"
                                              onClick={() => {
                                                const message =
                                                  subcategoryProducts.length > 0
                                                    ? `Delete subcategory "${subcategory.name}"? ${subcategoryProducts.length} product(s) will be unassigned from it.`
                                                    : `Delete subcategory "${subcategory.name}"?`;
                                                if (window.confirm(message)) {
                                                  void runAdminAction(
                                                    () => deleteSubcategory(subcategory.id),
                                                    "Subcategory deleted.",
                                                  );
                                                }
                                              }}
                                            >
                                              Delete
                                            </Button>
                                          </div>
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
            </>
          )}

          {tab === "subcategories" && (
            <CategoryManagement
              view="subcategories"
              selectedCategoryId={selectedSubcategoryParentId}
              onManageSubcategories={(catId) => setSelectedSubcategoryParentId(catId)}
              categories={categories}
              subcategories={subcategories}
              products={products}
              onCatalogMutated={async () => {
                await refreshCatalogFromServer();
              }}
              onNotice={setNotice}
            />
          )}

              {tab === "orders" && (
                <section className="space-y-5">
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                    {[
                      {
                        label: "Total Orders",
                        filterValue: "all" as const,
                        value: orders.length,
                        icon: ClipboardList,
                        tone: "bg-blue-50 text-blue-600",
                      },
                      {
                        label: "Pending Confirmation",
                        filterValue: "Pending Confirmation" as const,
                        value: orders.filter((order) => order.status === "Pending Confirmation").length,
                        icon: Clock3,
                        tone: "bg-amber-50 text-amber-600",
                      },
                      {
                        label: "Confirmed",
                        filterValue: "Confirmed" as const,
                        value: orders.filter((order) => order.status === "Confirmed").length,
                        icon: CheckCircle2,
                        tone: "bg-emerald-50 text-emerald-600",
                      },
                      {
                        label: "Processing",
                        filterValue: "Processing" as const,
                        value: orders.filter(
                          (order) => order.status === "Processing" || order.status === "In Production",
                        ).length,
                        icon: ChartNoAxesCombined,
                        tone: "bg-violet-50 text-violet-600",
                      },
                      {
                        label: "Delivered",
                        filterValue: "Delivered" as const,
                        value: orders.filter(
                          (order) => order.status === "Delivered" || order.status === "Completed",
                        ).length,
                        icon: Truck,
                        tone: "bg-teal-50 text-teal-600",
                      },
                    ].map(({ label, filterValue, value, icon: Icon, tone }) => {
                      const selected = orderStatusFilter === filterValue;
                      return (
                        <button
                          key={label}
                          type="button"
                          onClick={() => {
                            setOrderStatusFilter(filterValue);
                            setOrderPage(1);
                          }}
                          className={`flex items-center gap-3 rounded-2xl border bg-white px-4 py-3.5 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-sm ${selected
                            ? "border-primary ring-2 ring-primary/15"
                            : "border-slate-200/90 hover:border-slate-300"
                            }`}
                        >
                          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tone}`}>
                            <Icon className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-slate-500">{label}</p>
                            <p className="mt-0.5 text-xl font-bold leading-none text-slate-950 tabular-nums">
                              {value}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
                    <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                      <div>
                        <h2 className="text-lg font-semibold text-slate-950">All Orders</h2>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {filteredOrders.length} {filteredOrders.length === 1 ? "order" : "orders"}{" "}
                          matching current filters
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="relative min-w-[200px] flex-1 sm:flex-initial">
                          <Search
                            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                            aria-hidden="true"
                          />
                          <input
                            type="search"
                            value={orderSearch}
                            onChange={(event) => {
                              setOrderSearch(event.target.value);
                              setOrderPage(1);
                            }}
                            placeholder="Search order ID or customer…"
                            aria-label="Search orders by order ID or customer name"
                            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-xs font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15 sm:w-56"
                          />
                        </label>
                        <label className="relative">
                          <CalendarDays
                            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                            aria-hidden="true"
                          />
                          <select
                            aria-label="Filter orders by date"
                            value={orderDateRange}
                            onChange={(event) => {
                              setOrderDateRange(event.target.value);
                              setOrderPage(1);
                            }}
                            className="h-9 appearance-none rounded-lg border border-slate-200 bg-white pl-8 pr-7 text-xs font-medium text-slate-700 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                          >
                            <option value="7">Last 7 Days</option>
                            <option value="30">Last 30 Days</option>
                            <option value="90">Last 90 Days</option>
                            <option value="all">All Time</option>
                          </select>
                          <ChevronDown
                            className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                            aria-hidden="true"
                          />
                        </label>
                        <label className="relative">
                          <Filter
                            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                            aria-hidden="true"
                          />
                          <select
                            aria-label="Filter orders by status"
                            value={orderStatusFilter}
                            onChange={(event) => {
                              setOrderStatusFilter(event.target.value as OrderStatus | "all");
                              setOrderPage(1);
                            }}
                            className="h-9 appearance-none rounded-lg border border-slate-200 bg-white pl-8 pr-7 text-xs font-medium text-slate-700 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                          >
                            <option value="all">All Statuses</option>
                            {availableOrderStatuses.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                          <ChevronDown
                            className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                            aria-hidden="true"
                          />
                        </label>
                        {(orderSearch || orderDateRange !== "30" || orderStatusFilter !== "all") && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-9 rounded-lg px-3 text-xs font-medium normal-case"
                            onClick={() => {
                              setOrderSearch("");
                              setOrderDateRange("30");
                              setOrderStatusFilter("all");
                              setOrderPage(1);
                            }}
                          >
                            Reset
                          </Button>
                        )}
                      </div>
                    </div>

                    <div className="hidden grid-cols-[1.25fr_1.15fr_1.4fr_0.8fr_minmax(174px,1.25fr)_auto] items-center gap-4 border-b border-slate-100 bg-slate-50/80 px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 xl:grid">
                      <span>Order</span>
                      <span>Customer</span>
                      <span>Product</span>
                      <span>Total</span>
                      <span>Status</span>
                      <span className="text-right">Actions</span>
                    </div>

                    {filteredOrders.length ? (
                      <div className="divide-y divide-slate-100">
                        {pageOrders.map((order) => {
                          const firstItem = order.items[0];
                          const quantity = order.items.reduce((sum, item) => sum + item.qty, 0);
                          const discount =
                            order.discount ??
                            order.items.reduce(
                              (sum, item) =>
                                sum +
                                Math.max(0, (item.originalPrice ?? item.price) - item.price) *
                                item.qty,
                              0,
                            );
                          const subtotal = order.originalSubtotal ?? order.subtotal + discount;
                          const isExpanded = expandedOrderId === order.id;
                          const detailsId = `order-details-${order.id}`;
                          const statusTone =
                            order.status === "Pending Confirmation"
                              ? "border-amber-200 bg-amber-50 text-amber-800"
                              : order.status === "Confirmed" || order.status === "Delivered"
                                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                : order.status === "Processing" || order.status === "In Production"
                                  ? "border-violet-200 bg-violet-50 text-violet-800"
                                  : order.status === "Dispatched" || order.status === "Shipped"
                                    ? "border-blue-200 bg-blue-50 text-blue-800"
                                    : order.status === "Cancelled"
                                      ? "border-red-200 bg-red-50 text-red-800"
                                      : "border-slate-200 bg-slate-50 text-slate-700";

                          return (
                            <Fragment key={order.id}>
                              <article className="grid grid-cols-1 gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50/50 sm:grid-cols-2 sm:px-5 xl:grid-cols-[1.25fr_1.15fr_1.4fr_0.8fr_minmax(174px,1.25fr)_auto] xl:items-center xl:gap-4">
                                <div className="min-w-0">
                                  <p className="truncate font-mono text-xs font-semibold text-slate-900">
                                    #{order.id}
                                  </p>
                                  <p className="mt-0.5 truncate text-[11px] text-slate-500">
                                    {formatDateTime(order.createdAt)}
                                  </p>
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-slate-900">
                                    {order.customer.name}
                                  </p>
                                  <p className="mt-0.5 truncate text-xs text-slate-500">
                                    {order.customer.phone}
                                  </p>
                                </div>
                                <div className="flex min-w-0 items-center gap-2.5">
                                  <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-lg border border-slate-200/80 bg-white">
                                    {firstItem?.image ? (
                                      <img
                                        src={firstItem.image}
                                        alt={firstItem.name}
                                        loading="lazy"
                                        className="h-full w-full object-contain p-1"
                                      />
                                    ) : (
                                      <Package className="h-4 w-4 text-slate-400" aria-hidden="true" />
                                    )}
                                  </span>
                                  <div className="min-w-0">
                                    <p className="truncate text-xs font-semibold text-slate-800">
                                      {firstItem?.name || "Product unavailable"}
                                      {order.items.length > 1 ? ` +${order.items.length - 1}` : ""}
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-slate-500">
                                      {quantity} {quantity === 1 ? "item" : "items"}
                                    </p>
                                  </div>
                                </div>
                                <div>
                                  <p className="text-sm font-bold text-slate-950 tabular-nums">
                                    {formatINR(order.total)}
                                  </p>
                                </div>
                                <div>
                                  <select
                                    aria-label={`Status for order ${order.id}`}
                                    value={order.status}
                                    onChange={(event) => {
                                      const status = event.target.value as OrderStatus;
                                      void runAdminAction(
                                        () => updateOrderStatus(order.id, status),
                                        "Order status updated.",
                                      );
                                    }}
                                    className={`h-8 w-full min-w-[168px] rounded-full border px-3 text-xs font-semibold outline-none focus:ring-2 focus:ring-primary/20 ${statusTone}`}
                                  >
                                    {!ORDER_STATUSES.includes(order.status) && (
                                      <option value={order.status}>{order.status}</option>
                                    )}
                                    {ORDER_STATUSES.map((status) => (
                                      <option key={status} value={status}>
                                        {status}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div className="flex items-center justify-start gap-1.5 xl:justify-end">
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    aria-expanded={isExpanded}
                                    aria-controls={detailsId}
                                    onClick={() =>
                                      setExpandedOrderId(isExpanded ? null : order.id)
                                    }
                                    className="h-8 gap-1 rounded-lg px-2.5 text-xs font-medium normal-case"
                                  >
                                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                    {isExpanded ? "Hide" : "View"}
                                    {isExpanded ? (
                                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                                    ) : (
                                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                                    )}
                                  </Button>
                                  <Button
                                    type="button"
                                    size="icon"
                                    variant="outline"
                                    aria-label={`Delete order ${order.id}`}
                                    title={`Delete order ${order.id}`}
                                    onClick={() => {
                                      if (window.confirm(`Delete order ${order.id}?`)) {
                                        runAdminAction(() => deleteOrder(order.id), "Order deleted.");
                                        if (isExpanded) setExpandedOrderId(null);
                                      }
                                    }}
                                    className="h-8 w-8 rounded-lg text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </Button>
                                </div>
                              </article>

                              {isExpanded && (
                                <div
                                  id={detailsId}
                                  className="border-t border-slate-100 bg-slate-50/70 p-4 sm:p-5"
                                >
                                  <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-4">
                                    <section className="rounded-xl border border-slate-200 bg-white p-4">
                                      <h4 className="text-xl uppercase leading-none text-slate-900">
                                        Product Details
                                      </h4>
                                      <div className="mt-3 space-y-3">
                                        {order.items.map((item, index) => (
                                          <div
                                            key={`${item.productId}-${item.variantId ?? index}`}
                                            className="border-t border-slate-100 pt-3"
                                          >
                                            <div className="flex items-start gap-3">
                                              <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-slate-50">
                                                {item.image ? (
                                                  <img
                                                    src={item.image}
                                                    alt={item.name}
                                                    loading="lazy"
                                                    className="h-full w-full object-contain p-1"
                                                  />
                                                ) : (
                                                  <Package
                                                    className="h-5 w-5 text-slate-400"
                                                    aria-hidden="true"
                                                  />
                                                )}
                                              </span>
                                              <div className="min-w-0">
                                                <p className="text-sm font-medium text-slate-950">
                                                  {item.name}
                                                </p>
                                                <p className="mt-1 break-all text-[11px] text-slate-500">
                                                  SKU: {item.sku || "Not available"}
                                                </p>
                                              </div>
                                            </div>
                                            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                                              <div>
                                                <dt className="text-slate-500">Size</dt>
                                                <dd className="font-medium text-slate-800">{item.size}</dd>
                                              </div>
                                              <div>
                                                <dt className="text-slate-500">Colour</dt>
                                                <dd className="font-medium text-slate-800">{item.color}</dd>
                                              </div>
                                              <div>
                                                <dt className="text-slate-500">Quantity</dt>
                                                <dd className="font-medium text-slate-800">{item.qty}</dd>
                                              </div>
                                              <div>
                                                <dt className="text-slate-500">Unit price</dt>
                                                <dd className="price text-slate-800">
                                                  {formatINR(item.price)}
                                                </dd>
                                              </div>
                                            </dl>
                                          </div>
                                        ))}
                                      </div>
                                    </section>

                                    <section className="rounded-xl border border-slate-200 bg-white p-4">
                                      <h4 className="text-xl uppercase leading-none text-slate-900">
                                        Customer Details
                                      </h4>
                                      <dl className="mt-3 space-y-3 text-sm">
                                        <div>
                                          <dt className="text-xs text-slate-500">Customer name</dt>
                                          <dd className="mt-0.5 font-medium text-slate-900">
                                            {order.customer.name}
                                          </dd>
                                        </div>
                                        <div>
                                          <dt className="text-xs text-slate-500">Phone number</dt>
                                          <dd className="mt-0.5 font-medium text-slate-900">
                                            {order.customer.phone}
                                          </dd>
                                        </div>
                                        <div>
                                          <dt className="text-xs text-slate-500">Email address</dt>
                                          <dd className="mt-0.5 break-all font-medium text-slate-900">
                                            {order.customer.email}
                                          </dd>
                                        </div>
                                      </dl>
                                    </section>

                                    <section className="rounded-xl border border-slate-200 bg-white p-4">
                                      <div className="flex items-center gap-2">
                                        <MapPin
                                          className="h-4 w-4 text-primary"
                                          aria-hidden="true"
                                        />
                                        <h4 className="text-xl uppercase leading-none text-slate-900">
                                          Delivery Address
                                        </h4>
                                      </div>
                                      <address className="mt-3 not-italic text-sm leading-6 text-slate-700">
                                        <span className="font-medium text-slate-950">
                                          {order.customer.address}
                                        </span>
                                        <br />
                                        {order.customer.city}, {order.customer.state}
                                        <br />
                                        PIN {order.customer.pincode}
                                      </address>
                                    </section>

                                    <section className="rounded-xl border border-slate-200 bg-white p-4">
                                      <h4 className="text-xl uppercase leading-none text-slate-900">
                                        Order Summary
                                      </h4>
                                      <dl className="mt-3 space-y-2 text-sm">
                                        <div className="flex justify-between gap-3">
                                          <dt className="text-slate-500">Subtotal</dt>
                                          <dd className="price text-slate-900">
                                            {formatINR(subtotal)}
                                          </dd>
                                        </div>
                                        {discount > 0 && (
                                          <div className="flex justify-between gap-3 text-emerald-700">
                                            <dt>Product discount</dt>
                                            <dd className="price">−{formatINR(discount)}</dd>
                                          </div>
                                        )}
                                        <div className="flex justify-between gap-3">
                                          <dt className="text-slate-500">Shipping charges</dt>
                                          <dd className="price text-slate-900">
                                            {order.shipping === 0
                                              ? "Free"
                                              : formatINR(order.shipping)}
                                          </dd>
                                        </div>
                                        <div className="flex justify-between gap-3 border-t border-slate-200 pt-3">
                                          <dt className="font-semibold text-slate-950">Final total</dt>
                                          <dd
                                            className="price-featured text-primary"
                                          >
                                            {formatINR(order.total)}
                                          </dd>
                                        </div>
                                      </dl>
                                    </section>
                                  </div>
                                </div>
                              )}
                            </Fragment>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="px-6 py-14 text-center">
                        <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-blue-50 text-primary">
                          <ClipboardList className="h-6 w-6" aria-hidden="true" />
                        </span>
                        <h3 className="mt-4 text-2xl uppercase text-slate-900">
                          {orders.length ? "No matching orders" : "No orders yet"}
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                          {orders.length
                            ? "Try another search or clear the selected filters."
                            : "Submitted customer orders will appear here."}
                        </p>
                      </div>
                    )}

                    <footer className="flex flex-col justify-between gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:px-5">
                      <p className="text-xs text-slate-500">
                        Showing{" "}
                        {filteredOrders.length
                          ? `${(currentOrderPage - 1) * orderPageSize + 1}–${Math.min(
                            currentOrderPage * orderPageSize,
                            filteredOrders.length,
                          )}`
                          : "0"}{" "}
                        of {filteredOrders.length} orders
                      </p>
                      {orderPageCount > 1 && (
                        <nav className="flex items-center gap-1" aria-label="Order pages">
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            aria-label="Previous page"
                            disabled={currentOrderPage === 1}
                            onClick={() => setOrderPage(currentOrderPage - 1)}
                            className="h-8 w-8"
                          >
                            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                          </Button>
                          {orderPageNumbers.map((pageNumber) => (
                            <Button
                              key={pageNumber}
                              type="button"
                              size="sm"
                              variant={currentOrderPage === pageNumber ? "primary" : "outline"}
                              aria-current={currentOrderPage === pageNumber ? "page" : undefined}
                              aria-label={`Page ${pageNumber}`}
                              onClick={() => setOrderPage(pageNumber)}
                              className="h-8 min-w-8 px-2"
                            >
                              {pageNumber}
                            </Button>
                          ))}
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            aria-label="Next page"
                            disabled={currentOrderPage === orderPageCount}
                            onClick={() => setOrderPage(currentOrderPage + 1)}
                            className="h-8 w-8"
                          >
                            <ChevronRight className="h-4 w-4" aria-hidden="true" />
                          </Button>
                        </nav>
                      )}
                    </footer>
                  </section>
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
                                  <span className="price">{formatINR(order.estimatedTotal)}</span>{" "}
                                  · {order.id} ·{" "}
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
                            onChange={(event) => {
                              const status = event.target.value as OrderStatus;
                              void runAdminAction(
                                () => updateCustomOrderStatus(order.id, status),
                                "Request status updated.",
                              );
                            }}
                            className="field mt-3 w-auto"
                          >
                            {!ORDER_STATUSES.includes(order.status) && (
                              <option value={order.status}>{order.status}</option>
                            )}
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

              {tab === "contact-messages" && <ContactMessageManagement />}

              {tab === "testimonials" && <TestimonialManagement />}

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
                              <td className="price text-right">{formatINR(customer.totalSpent)}</td>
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

              {tab === "clients" && <ClientManagement />}

              {tab === "certificates" && <CertificateManagement />}

              {tab === "catalogues" && <CatalogueManagement />}

              {tab === "settings" && (
                <StoreSettingsPanel
                  settings={settings}
                  onSave={updateSettings}
                  onNotice={setNotice}
                />
              )}
            </div>
      </div>
    </main>
  );
}
