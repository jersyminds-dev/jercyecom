"use client";

import {
  Eye,
  FolderTree,
  ImagePlus,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { optimizeImageForStorage } from "@/lib/image-optimization";
import {
  getSubcategorySlug,
  isCategoryActive,
  isSubcategoryActive,
  slugifyName,
  sortByDisplayOrder,
} from "@/lib/category-helpers";
import type { Category, Product, Subcategory } from "@/lib/types";
import { cn } from "@/lib/utils";

const MAX_CATEGORY_IMAGE_UPLOAD_BYTES = 10 * 1024 * 1024;
const CATEGORY_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

async function optimizeCategoryImage(
  file: File,
  kind: "category" | "subcategory",
): Promise<string> {
  if (!CATEGORY_IMAGE_TYPES.includes(file.type)) {
    throw new Error(`Choose a PNG, JPG, or WEBP ${kind} image.`);
  }
  if (file.size > MAX_CATEGORY_IMAGE_UPLOAD_BYTES) {
    throw new Error(`The ${kind} image must be 10 MB or smaller.`);
  }
  return optimizeImageForStorage(file);
}

export function CategoryManagement({
  view = "categories",
  selectedCategoryId = "all",
  onManageSubcategories,
  categories,
  subcategories,
  products,
  onCatalogMutated,
  onNotice,
}: {
  view?: "categories" | "subcategories";
  selectedCategoryId?: string;
  onManageSubcategories?: (categoryId: string) => void;
  categories: Category[];
  subcategories: Subcategory[];
  products: Product[];
  onCatalogMutated: () => Promise<void>;
  onNotice: (msg: string) => void;
}) {
  const [catModal, setCatModal] = useState<Category | "new" | null>(null);
  const [catName, setCatName] = useState("");
  const [catSlug, setCatSlug] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [catImage, setCatImage] = useState("");
  const [uploadedCatImage, setUploadedCatImage] = useState<{
    name: string;
    dataUrl: string;
  } | null>(null);
  const [catImageError, setCatImageError] = useState("");
  const [catImageAlt, setCatImageAlt] = useState("");
  const [catOrder, setCatOrder] = useState("1");
  const [catActive, setCatActive] = useState(true);
  const [catSeoTitle, setCatSeoTitle] = useState("");
  const [catSeoDesc, setCatSeoDesc] = useState("");
  const [catSeoKeywords, setCatSeoKeywords] = useState("");

  const [managingCategoryId, setManagingCategoryId] = useState<string>(selectedCategoryId);
  const effectiveCategoryId = onManageSubcategories ? selectedCategoryId : managingCategoryId;
  const [subModal, setSubModal] = useState<Subcategory | "new" | null>(null);
  const [subName, setSubName] = useState("");
  const [subSlug, setSubSlug] = useState("");
  const [subParentId, setSubParentId] = useState("");
  const [subDesc, setSubDesc] = useState("");
  const [subImage, setSubImage] = useState("");
  const [uploadedSubImage, setUploadedSubImage] = useState<{
    name: string;
    dataUrl: string;
  } | null>(null);
  const [subImageError, setSubImageError] = useState("");
  const [subImageAlt, setSubImageAlt] = useState("");
  const [subOrder, setSubOrder] = useState("1");
  const [subActive, setSubActive] = useState(true);
  const [subSeoTitle, setSubSeoTitle] = useState("");
  const [subSeoDesc, setSubSeoDesc] = useState("");
  const [subSeoKeywords, setSubSeoKeywords] = useState("");
  const [subSearch, setSubSearch] = useState("");
  const [subStatusFilter, setSubStatusFilter] = useState<"all" | "active" | "inactive">("all");

  const [viewCategory, setViewCategory] = useState<Category | null>(null);
  const [saving, setSaving] = useState(false);

  const sortedCategories = useMemo(() => sortByDisplayOrder(categories), [categories]);
  const managingCategory = useMemo(
    () =>
      effectiveCategoryId === "all"
      ? null
        : (categories.find((c) => c.id === effectiveCategoryId) ?? null),
    [categories, effectiveCategoryId],
  );

  const filteredSubcategories = useMemo(() => {
    const q = subSearch.trim().toLowerCase();
    return sortByDisplayOrder(
      subcategories.filter((s) => {
        if (managingCategory && s.categoryId !== managingCategory.id) return false;
        if (subStatusFilter === "active" && !isSubcategoryActive(s)) return false;
        if (subStatusFilter === "inactive" && isSubcategoryActive(s)) return false;
        if (q && !s.name.toLowerCase().includes(q) && !getSubcategorySlug(s).includes(q)) {
          return false;
        }
        return true;
      }),
    );
  }, [managingCategory, subcategories, subSearch, subStatusFilter]);

  function openCategoryModal(target: Category | "new") {
    setCatModal(target);
    if (target === "new") {
      setCatName("");
      setCatSlug("");
      setCatDesc("");
      setCatImage("");
      setUploadedCatImage(null);
      setCatImageError("");
      setCatImageAlt("");
      setCatOrder(String(categories.length + 1));
      setCatActive(true);
      setCatSeoTitle("");
      setCatSeoDesc("");
      setCatSeoKeywords("");
    } else {
      setCatName(target.name);
      setCatSlug(target.slug);
      setCatDesc(target.description);
      const isUploadedImage = target.image.startsWith("data:image/");
      setCatImage(isUploadedImage ? "" : target.image);
      setUploadedCatImage(
        isUploadedImage ? { name: "Current uploaded image", dataUrl: target.image } : null,
      );
      setCatImageError("");
      setCatImageAlt(target.imageAlt ?? "");
      setCatOrder(String(target.displayOrder ?? 1));
      setCatActive(isCategoryActive(target));
      setCatSeoTitle(target.seoTitle ?? "");
      setCatSeoDesc(target.seoDescription ?? "");
      setCatSeoKeywords(target.seoKeywords ?? "");
    }
  }

  function openSubModal(target: Subcategory | "new", parentId: string) {
    setSubModal(target);
    if (target === "new") {
      setSubName("");
      setSubSlug("");
      setSubParentId(parentId);
      setSubDesc("");
      setSubImage("");
      setUploadedSubImage(null);
      setSubImageError("");
      setSubImageAlt("");
      setSubOrder(
        String(subcategories.filter((s) => s.categoryId === parentId).length + 1),
      );
      setSubActive(true);
      setSubSeoTitle("");
      setSubSeoDesc("");
      setSubSeoKeywords("");
    } else {
      setSubName(target.name);
      setSubSlug(getSubcategorySlug(target));
      setSubParentId(target.categoryId);
      setSubDesc(target.description ?? "");
      const targetImage = target.image ?? "";
      const isUploadedImage = targetImage.startsWith("data:image/");
      setSubImage(isUploadedImage ? "" : targetImage);
      setUploadedSubImage(
        isUploadedImage ? { name: "Current uploaded image", dataUrl: targetImage } : null,
      );
      setSubImageError("");
      setSubImageAlt(target.imageAlt ?? "");
      setSubOrder(String(target.displayOrder ?? 1));
      setSubActive(isSubcategoryActive(target));
      setSubSeoTitle(target.seoTitle ?? "");
      setSubSeoDesc(target.seoDescription ?? "");
      setSubSeoKeywords(target.seoKeywords ?? "");
    }
  }

  async function uploadCategoryImage(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setCatImageError("");
    try {
      setUploadedCatImage({
        name: file.name,
        dataUrl: await optimizeCategoryImage(file, "category"),
      });
      setCatImage("");
    } catch (error) {
      setCatImageError(
        error instanceof Error ? error.message : "The category image could not be uploaded.",
      );
    } finally {
      input.value = "";
    }
  }

  async function uploadSubcategoryImage(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setSubImageError("");
    try {
      setUploadedSubImage({
        name: file.name,
        dataUrl: await optimizeCategoryImage(file, "subcategory"),
      });
      setSubImage("");
    } catch (error) {
      setSubImageError(
        error instanceof Error ? error.message : "The subcategory image could not be uploaded.",
      );
    } finally {
      input.value = "";
    }
  }

  async function saveCategoryForm(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const isNew = catModal === "new";
      const payload = {
        name: catName.trim(),
        slug: catSlug.trim() || slugifyName(catName),
        description: catDesc.trim(),
        image: uploadedCatImage?.dataUrl ?? catImage.trim(),
        imageAlt: catImageAlt.trim(),
        displayOrder: Math.max(0, Math.floor(Number(catOrder) || 0)),
        isActive: catActive,
        seoTitle: catSeoTitle.trim(),
        seoDescription: catSeoDesc.trim(),
        seoKeywords: catSeoKeywords.trim(),
      };
      const res = await fetch(
        isNew ? "/api/categories" : `/api/categories/${encodeURIComponent(catModal!.id)}`,
        {
          method: isNew ? "POST" : "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Could not save category.");
      await onCatalogMutated();
      setCatModal(null);
      onNotice(isNew ? "Category created." : "Category updated.");
    } catch (err) {
      onNotice(err instanceof Error ? err.message : "Could not save category.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleCategoryStatus(category: Category) {
    try {
      const nextActive = !isCategoryActive(category);
      const res = await fetch(`/api/categories/${encodeURIComponent(category.id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Could not update category status.");
      await onCatalogMutated();
      onNotice(`Category "${category.name}" ${nextActive ? "activated" : "deactivated"}.`);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : "Could not update category status.");
    }
  }

  async function handleDeleteCategory(category: Category) {
    const subCount = subcategories.filter((s) => s.categoryId === category.id).length;
    const subcategoryIds = new Set(
      subcategories
        .filter((subcategory) => subcategory.categoryId === category.id)
        .map((subcategory) => subcategory.id),
    );
    const prodCount = products.filter(
      (product) =>
        product.categoryId === category.id ||
        product.categorySlug === category.slug ||
        (product.subcategoryId !== undefined && subcategoryIds.has(product.subcategoryId)),
    ).length;
    const message =
      subCount > 0 || prodCount > 0
        ? `Delete category "${category.name}" along with ${subCount} subcategory(s) and ${prodCount} product(s) from the database?`
        : `Delete category "${category.name}"?`;
    if (!window.confirm(message)) return;
    try {
      const res = await fetch(`/api/categories/${encodeURIComponent(category.id)}?cascade=true`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Could not delete category.");
      await onCatalogMutated();
      onNotice(`Category "${category.name}" deleted.`);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : "Could not delete category.");
    }
  }

  async function saveSubcategoryForm(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const isNew = subModal === "new";
      const payload = {
        name: subName.trim(),
        slug: subSlug.trim() || slugifyName(subName),
        categoryId: subParentId,
        description: subDesc.trim(),
        image: uploadedSubImage?.dataUrl ?? subImage.trim(),
        imageAlt: subImageAlt.trim(),
        displayOrder: Math.max(0, Math.floor(Number(subOrder) || 0)),
        isActive: subActive,
        seoTitle: subSeoTitle.trim(),
        seoDescription: subSeoDesc.trim(),
        seoKeywords: subSeoKeywords.trim(),
      };
      const res = await fetch(
        isNew ? "/api/subcategories" : `/api/subcategories/${encodeURIComponent(subModal!.id)}`,
        {
          method: isNew ? "POST" : "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Could not save subcategory.");
      await onCatalogMutated();
      setSubModal(null);
      onNotice(isNew ? "Subcategory created." : "Subcategory updated.");
    } catch (err) {
      onNotice(err instanceof Error ? err.message : "Could not save subcategory.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleSubcategoryStatus(sub: Subcategory) {
    try {
      const nextActive = !isSubcategoryActive(sub);
      const res = await fetch(`/api/subcategories/${encodeURIComponent(sub.id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Could not update subcategory.");
      await onCatalogMutated();
      onNotice(`Subcategory "${sub.name}" ${nextActive ? "activated" : "deactivated"}.`);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : "Could not update subcategory.");
    }
  }

  async function handleDeleteSubcategory(sub: Subcategory) {
    const prodCount = products.filter((p) => p.subcategoryId === sub.id).length;
    const message =
      prodCount > 0
        ? `Delete subcategory "${sub.name}"? ${prodCount} product(s) will be unassigned from it.`
        : `Delete subcategory "${sub.name}"?`;
    if (!window.confirm(message)) return;
    try {
      const res = await fetch(`/api/subcategories/${encodeURIComponent(sub.id)}?cascade=true`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Could not delete subcategory.");
      await onCatalogMutated();
      onNotice(`Subcategory "${sub.name}" deleted.`);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : "Could not delete subcategory.");
    }
  }

  async function handleRunMigration() {
    setSaving(true);
    try {
      const res = await fetch("/api/categories/migrate", { method: "POST" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Migration failed.");
      await onCatalogMutated();
      onNotice("Initialized Men, Women, Kids Sports & Kit Builder categories safely.");
    } catch (err) {
      onNotice(err instanceof Error ? err.message : "Migration failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mt-6 space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold">
            {view === "categories" ? "Category Management" : "Subcategory Management"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {view === "categories"
              ? "Manage main categories, display order, status, and SEO metadata."
              : "Manage subcategories under each main category, slugs, status, and SEO metadata."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={saving} onClick={handleRunMigration}>
            <RefreshCw className="h-4 w-4" /> Sync Default Hierarchy
          </Button>
          {view === "categories" ? (
            <Button type="button" onClick={() => openCategoryModal("new")}>
              <Plus className="h-4 w-4" /> Add Category
            </Button>
          ) : (
            <Button
              type="button"
              disabled={sortedCategories.length === 0}
              onClick={() =>
                openSubModal("new", managingCategory?.id ?? sortedCategories[0]?.id ?? "")
              }
            >
              <Plus className="h-4 w-4" /> Add Subcategory
            </Button>
          )}
        </div>
      </div>

      {/* Main Categories Table */}
      {view === "categories" && (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Category</th>
                <th className="px-3 py-3">Slug</th>
                <th className="px-3 py-3 text-center">Subcategories</th>
                <th className="px-3 py-3 text-center">Products</th>
                <th className="px-3 py-3 text-center">Order</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedCategories.map((cat) => {
                const subCount = subcategories.filter((s) => s.categoryId === cat.id).length;
                const prodCount = products.filter(
                  (p) => p.categoryId === cat.id || p.categorySlug === cat.slug,
                ).length;
                const active = isCategoryActive(cat);
                return (
                  <tr key={cat.id} className="transition-colors hover:bg-blue-50/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {cat.image ? (
                          <img
                            src={cat.image}
                            alt={cat.imageAlt || cat.name}
                            className="h-11 w-11 rounded-lg border object-cover"
                          />
                        ) : (
                          <span className="grid h-11 w-11 place-items-center rounded-lg bg-slate-100 text-slate-400">
                            <ImagePlus className="h-4 w-4" />
                          </span>
                        )}
                        <div>
                          <p className="font-semibold text-slate-900">{cat.name}</p>
                          {cat.seoTitle && (
                            <p className="max-w-[200px] truncate text-[11px] text-slate-400">
                              SEO: {cat.seoTitle}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 font-mono text-xs text-slate-500">/{cat.slug}</td>
                    <td className="px-3 py-3 text-center">
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-primary">
                        {subCount}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center font-semibold">{prodCount}</td>
                    <td className="px-3 py-3 text-center text-xs font-semibold text-slate-500">
                      {cat.displayOrder ?? "—"}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-xs font-bold",
                          active ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600",
                        )}
                      >
                        {active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          title="View Category"
                          onClick={() => setViewCategory(cat)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (onManageSubcategories) onManageSubcategories(cat.id);
                            else setManagingCategoryId(cat.id);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-bold text-primary hover:bg-primary hover:text-white"
                        >
                          <FolderTree className="h-3.5 w-3.5" /> Manage Subcategories
                        </button>
                        <button
                          type="button"
                          title="Edit Category"
                          onClick={() => openCategoryModal(cat)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title={active ? "Deactivate" : "Activate"}
                          onClick={() => void toggleCategoryStatus(cat)}
                          className="rounded-lg border border-amber-200 bg-amber-50 p-1.5 text-amber-700 hover:bg-amber-100"
                        >
                          <Power className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Delete Category"
                          onClick={() => void handleDeleteCategory(cat)}
                          className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-600 hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

        {/* Subcategory Management Section */}
        {view === "subcategories" && (
          <div className="rounded-xl border border-blue-200 bg-blue-50/30 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-xl font-bold">
                  {managingCategory
                    ? `Subcategories under ${managingCategory.name}`
                    : `All Subcategories (${subcategories.length})`}
                </h3>
                <p className="text-xs text-muted-foreground">
                  Add, edit, activate/deactivate, or delete subcategories under each main category.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  disabled={sortedCategories.length === 0}
                  onClick={() =>
                    openSubModal(
                      "new",
                      managingCategory?.id ?? sortedCategories[0]?.id ?? "",
                    )
                  }
                >
                  <Plus className="h-4 w-4" /> Add Subcategory
                </Button>
                {managingCategory && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setManagingCategoryId("all")}
                  >
                    Show All
                  </Button>
                )}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={subSearch}
                  onChange={(e) => setSubSearch(e.target.value)}
                  placeholder="Search subcategories…"
                  className="field bg-white pl-9"
                />
              </div>
              <select
                aria-label="Filter by parent category"
                value={effectiveCategoryId}
                onChange={(e) => {
                  if (onManageSubcategories) onManageSubcategories(e.target.value);
                  else setManagingCategoryId(e.target.value);
                }}
                className="field w-auto bg-white"
              >
                <option value="all">All Categories</option>
                {sortedCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                value={subStatusFilter}
                onChange={(e) => setSubStatusFilter(e.target.value as "all" | "active" | "inactive")}
                className="field w-auto bg-white"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active Only</option>
                <option value="inactive">Inactive Only</option>
              </select>
            </div>

            <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">Subcategory</th>
                    <th className="px-3 py-2.5">Parent</th>
                    <th className="px-3 py-2.5">Slug</th>
                    <th className="px-3 py-2.5 text-center">Products</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSubcategories.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-xs text-muted-foreground">
                        No subcategories yet. Click <strong>Sync Default Hierarchy</strong> or{" "}
                        <strong>Add Subcategory</strong> to create one.
                      </td>
                    </tr>
                  ) : (
                    filteredSubcategories.map((sub) => {
                      const active = isSubcategoryActive(sub);
                      const parent = categories.find((c) => c.id === sub.categoryId);
                      const prodCount = products.filter((p) => p.subcategoryId === sub.id).length;
                      return (
                        <tr key={sub.id}>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2.5">
                              {sub.image ? (
                                <img
                                  src={sub.image}
                                  alt={sub.imageAlt || sub.name}
                                  className="h-9 w-9 rounded border object-cover"
                                />
                              ) : (
                                <span className="grid h-9 w-9 place-items-center rounded bg-slate-100 text-slate-400">
                                  <ImagePlus className="h-4 w-4" />
                                </span>
                              )}
                              <span className="font-semibold">{sub.name}</span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-xs text-muted-foreground">
                            {parent?.name ?? "—"}
                          </td>
                          <td className="px-3 py-2.5 font-mono text-xs text-slate-500">
                            /{parent?.slug ?? "category"}/{getSubcategorySlug(sub)}
                          </td>
                          <td className="px-3 py-2.5 text-center font-semibold">{prodCount}</td>
                          <td className="px-3 py-2.5">
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 text-[11px] font-bold",
                                active
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-slate-200 text-slate-600",
                              )}
                            >
                              {active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <div className="inline-flex gap-1.5">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => openSubModal(sub, sub.categoryId)}
                              >
                                Edit
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => void toggleSubcategoryStatus(sub)}
                              >
                                {active ? "Deactivate" : "Activate"}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => void handleDeleteSubcategory(sub)}
                              >
                                Delete
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* View Category Modal */}
        {viewCategory && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-display text-xl font-bold">{viewCategory.name}</h3>
                <button type="button" onClick={() => setViewCategory(null)}>
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-4 space-y-2 text-sm">
                <p>
                  <strong>Slug:</strong> /{viewCategory.slug}
                </p>
                <p>
                  <strong>Status:</strong> {isCategoryActive(viewCategory) ? "Active" : "Inactive"}
                </p>
                <p>
                  <strong>Description:</strong> {viewCategory.description || "—"}
                </p>
                <p>
                  <strong>SEO Title:</strong> {viewCategory.seoTitle || "—"}
                </p>
                <p>
                  <strong>SEO Description:</strong> {viewCategory.seoDescription || "—"}
                </p>
                <p>
                  <strong>SEO Keywords:</strong> {viewCategory.seoKeywords || "—"}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Add / Edit Category Modal */}
        {catModal && (
          <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4">
            <form
              onSubmit={saveCategoryForm}
              className="my-6 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-display text-xl font-bold">
                  {catModal === "new" ? "Add Category" : `Edit ${catModal.name}`}
                </h3>
                <button type="button" onClick={() => setCatModal(null)}>
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="label-text">
                  Category Name *
                  <input
                    required
                    value={catName}
                    onChange={(e) => {
                      setCatName(e.target.value);
                      if (catModal === "new") setCatSlug(slugifyName(e.target.value));
                    }}
                    className="field mt-1"
                  />
                </label>
                <label className="label-text">
                  Slug *
                  <input
                    required
                    value={catSlug}
                    onChange={(e) => setCatSlug(slugifyName(e.target.value))}
                    className="field mt-1 font-mono text-xs"
                  />
                </label>
                <label className="label-text">
                  Display Order
                  <input
                    type="number"
                    min="0"
                    value={catOrder}
                    onChange={(e) => setCatOrder(e.target.value)}
                    className="field mt-1"
                  />
                </label>
                <label className="flex items-center gap-2 pt-6 text-sm font-semibold">
                  <input
                    type="checkbox"
                    checked={catActive}
                    onChange={(e) => setCatActive(e.target.checked)}
                  />
                  Active (visible on storefront &amp; product form)
                </label>
                <label className="label-text sm:col-span-2">
                  Image URL (optional)
                  <input
                    value={catImage}
                    onChange={(e) => {
                      setCatImage(e.target.value);
                      if (e.target.value.trim()) setUploadedCatImage(null);
                    }}
                    placeholder="/images/categories/cricket.jpg"
                    className="field mt-1"
                  />
                </label>
                <label className="label-text sm:col-span-2">
                  Or upload an image from device (PNG, JPG, or WEBP; max 10 MB)
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={uploadCategoryImage}
                    className="mt-1 block w-full rounded-md border border-slate-200 bg-white p-2 text-sm"
                  />
                </label>
                {(uploadedCatImage || catImage) && (
                  <div className="flex items-center gap-3 sm:col-span-2">
                    <img
                      src={uploadedCatImage?.dataUrl ?? catImage}
                      alt={catName.trim() || "Category image preview"}
                      className="h-20 w-20 rounded-lg border border-slate-200 object-cover"
                    />
                    {uploadedCatImage && (
                      <>
                        <span className="text-sm text-muted-foreground">
                          {uploadedCatImage.name}
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setUploadedCatImage(null)}
                        >
                          Remove upload
                        </Button>
                      </>
                    )}
                  </div>
                )}
                {catImageError && (
                  <p role="alert" className="text-sm text-destructive sm:col-span-2">
                    {catImageError}
                  </p>
                )}
                <label className="label-text sm:col-span-2">
                  Image Alt Text
                  <input
                    value={catImageAlt}
                    onChange={(e) => setCatImageAlt(e.target.value)}
                    className="field mt-1"
                  />
                </label>
                <label className="label-text sm:col-span-2">
                  Description
                  <textarea
                    rows={2}
                    value={catDesc}
                    onChange={(e) => setCatDesc(e.target.value)}
                    className="field mt-1"
                  />
                </label>
                <label className="label-text sm:col-span-2">
                  SEO Title
                  <input
                    value={catSeoTitle}
                    onChange={(e) => setCatSeoTitle(e.target.value)}
                    className="field mt-1"
                  />
                </label>
                <label className="label-text sm:col-span-2">
                  SEO Description
                  <textarea
                    rows={2}
                    value={catSeoDesc}
                    onChange={(e) => setCatSeoDesc(e.target.value)}
                    className="field mt-1"
                  />
                </label>
                <label className="label-text sm:col-span-2">
                  SEO Keywords
                  <input
                    value={catSeoKeywords}
                    onChange={(e) => setCatSeoKeywords(e.target.value)}
                    placeholder="jerseys, sportswear, teamwear"
                    className="field mt-1"
                  />
                </label>
              </div>
              <div className="mt-5 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setCatModal(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving…" : "Save Category"}
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* Add / Edit Subcategory Modal */}
        {subModal && (
          <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4">
            <form
              onSubmit={saveSubcategoryForm}
              className="my-6 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-display text-xl font-bold">
                  {subModal === "new" ? "Add Subcategory" : `Edit ${subModal.name}`}
                </h3>
                <button type="button" onClick={() => setSubModal(null)}>
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="label-text">
                  Subcategory Name *
                  <input
                    required
                    value={subName}
                    onChange={(e) => {
                      setSubName(e.target.value);
                      if (subModal === "new") setSubSlug(slugifyName(e.target.value));
                    }}
                    className="field mt-1"
                  />
                </label>
                <label className="label-text">
                  Slug *
                  <input
                    required
                    value={subSlug}
                    onChange={(e) => setSubSlug(slugifyName(e.target.value))}
                    className="field mt-1 font-mono text-xs"
                  />
                </label>
                <label className="label-text">
                  Parent Category *
                  <select
                    required
                    value={subParentId}
                    onChange={(e) => setSubParentId(e.target.value)}
                    className="field mt-1"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="label-text">
                  Display Order
                  <input
                    type="number"
                    min="0"
                    value={subOrder}
                    onChange={(e) => setSubOrder(e.target.value)}
                    className="field mt-1"
                  />
                </label>
                <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={subActive}
                    onChange={(e) => setSubActive(e.target.checked)}
                  />
                  Active (visible on storefront &amp; product form)
                </label>
                <label className="label-text sm:col-span-2">
                  Subcategory Image URL (optional)
                  <input
                    value={subImage}
                    onChange={(e) => {
                      setSubImage(e.target.value);
                      if (e.target.value.trim()) setUploadedSubImage(null);
                    }}
                    className="field mt-1"
                  />
                </label>
                <label className="label-text sm:col-span-2">
                  Or upload an image from device (PNG, JPG, or WEBP; max 10 MB)
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={uploadSubcategoryImage}
                    className="mt-1 block w-full rounded-md border border-slate-200 bg-white p-2 text-sm"
                  />
                </label>
                {(uploadedSubImage || subImage) && (
                  <div className="flex items-center gap-3 sm:col-span-2">
                    <img
                      src={uploadedSubImage?.dataUrl ?? subImage}
                      alt={subName.trim() || "Subcategory image preview"}
                      className="h-20 w-20 rounded-lg border border-slate-200 object-cover"
                    />
                    {uploadedSubImage && (
                      <>
                        <span className="text-sm text-muted-foreground">
                          {uploadedSubImage.name}
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setUploadedSubImage(null)}
                        >
                          Remove upload
                        </Button>
                      </>
                    )}
                  </div>
                )}
                {subImageError && (
                  <p role="alert" className="text-sm text-destructive sm:col-span-2">
                    {subImageError}
                  </p>
                )}
                <label className="label-text sm:col-span-2">
                  Image Alt Text
                  <input
                    value={subImageAlt}
                    onChange={(e) => setSubImageAlt(e.target.value)}
                    className="field mt-1"
                  />
                </label>
                <label className="label-text sm:col-span-2">
                  Description
                  <textarea
                    rows={2}
                    value={subDesc}
                    onChange={(e) => setSubDesc(e.target.value)}
                    className="field mt-1"
                  />
                </label>
                <label className="label-text sm:col-span-2">
                  SEO Title
                  <input
                    value={subSeoTitle}
                    onChange={(e) => setSubSeoTitle(e.target.value)}
                    className="field mt-1"
                  />
                </label>
                <label className="label-text sm:col-span-2">
                  SEO Description
                  <textarea
                    rows={2}
                    value={subSeoDesc}
                    onChange={(e) => setSubSeoDesc(e.target.value)}
                    className="field mt-1"
                  />
                </label>
                <label className="label-text sm:col-span-2">
                  SEO Keywords
                  <input
                    value={subSeoKeywords}
                    onChange={(e) => setSubSeoKeywords(e.target.value)}
                    className="field mt-1"
                  />
                </label>
              </div>
              <div className="mt-5 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setSubModal(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving…" : "Save Subcategory"}
                </Button>
              </div>
            </form>
          </div>
        )}
    </section>
  );
}
