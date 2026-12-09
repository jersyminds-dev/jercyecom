"use client";

import {
  AlertTriangle,
  CheckSquare,
  ImagePlus,
  Layers,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  calculateTotalStock,
  generateVariantBarcode,
  generateVariantCombinations,
  generateUniqueVariantSku,
  getVariantStatus,
  validateProductVariants,
} from "@/lib/inventory";
import { colorHex } from "@/lib/defaults";
import { formatINR } from "@/lib/store";
import {
  SIZE_OPTIONS,
  type Badge,
  type Category,
  type Product,
  type ProductVariant,
  type Subcategory,
} from "@/lib/types";
import { cn } from "@/lib/utils";

const DEFAULT_COLORS = ["Red", "Blue", "Black", "White", "Navy", "Green"];
const MAX_PRODUCT_GALLERY_IMAGES = 4;
const MAX_COLOR_SIDE_IMAGES = MAX_PRODUCT_GALLERY_IMAGES - 1;

interface UploadedImage {
  name: string;
  dataUrl: string;
}

export function ProductEditorModal({
  editing,
  allProducts,
  categories,
  subcategories,
  initialCategorySlug,
  initialSubcategoryId,
  onSave,
  onClose,
  uploadImages,
}: {
  editing: Product | "new";
  allProducts: Product[];
  categories: Category[];
  subcategories: Subcategory[];
  initialCategorySlug: string;
  initialSubcategoryId: string;
  onSave: (product: Product) => Promise<boolean>;
  onClose: () => void;
  uploadImages: (files: FileList) => Promise<{ images: UploadedImage[]; error: string }>;
}) {
  const isNew = editing === "new";
  const initialProduct = isNew ? null : editing;

  const [name, setName] = useState(initialProduct?.name ?? "");
  const [sku, setSku] = useState(initialProduct?.sku ?? "");
  const [barcode, setBarcode] = useState(initialProduct?.barcode ?? "");
  const [originalPrice, setOriginalPrice] = useState(
    String(initialProduct?.comparePrice ?? initialProduct?.price ?? ""),
  );
  const [salePrice, setSalePrice] = useState(String(initialProduct?.price ?? ""));
  const [categorySlug, setCategorySlug] = useState(
    initialProduct?.categorySlug ?? initialCategorySlug,
  );
  const [subcategoryId, setSubcategoryId] = useState(
    initialProduct?.subcategoryId ?? initialSubcategoryId,
  );
  const [fabric, setFabric] = useState(initialProduct?.fabric ?? "");
  const [sizeLength, setSizeLength] = useState(initialProduct?.sizeLength ?? "");
  const [description, setDescription] = useState(initialProduct?.description ?? "");
  const [offerTitle, setOfferTitle] = useState(initialProduct?.offerTitle ?? "");
  const [tagsInput, setTagsInput] = useState((initialProduct?.tags ?? []).join(", "));
  const [imageError, setImageError] = useState("");

  // Colors & Sizes selection
  const [colors, setColors] = useState<string[]>(
    initialProduct?.colors?.length ? initialProduct.colors : ["Red", "Blue", "Black"],
  );
  const [newColorInput, setNewColorInput] = useState("");
  const [hasSizes, setHasSizes] = useState(
    initialProduct?.hasSizes ?? (initialProduct?.variants?.length ? true : true),
  );
  const [selectedSizes, setSelectedSizes] = useState<string[]>(
    initialProduct?.sizes?.length ? initialProduct.sizes : ["S", "M", "L", "XL"],
  );
  const [colorImages, setColorImages] = useState<Record<string, string>>(
    initialProduct?.colorImages ?? {},
  );
  const [colorGalleryImages, setColorGalleryImages] = useState<Record<string, string[]>>(
    initialProduct?.colorGalleryImages ?? {},
  );

  // Variants
  const [variants, setVariants] = useState<ProductVariant[]>(initialProduct?.variants ?? []);
  const [selectedVariantIds, setSelectedVariantIds] = useState<Set<string>>(new Set());
  const [bulkOriginalPrice, setBulkOriginalPrice] = useState("");
  const [bulkSalePrice, setBulkSalePrice] = useState("");
  const [bulkStock, setBulkStock] = useState("");
  const [defaultLowStock, setDefaultLowStock] = useState("5");
  const [defaultWeight, setDefaultWeight] = useState("250");

  // Merchandising flags
  const [featured, setFeatured] = useState(
    initialProduct?.featured ?? initialProduct?.badges.includes("featured") ?? false,
  );
  const [newProduct, setNewProduct] = useState(
    initialProduct?.newProduct ?? initialProduct?.badges.includes("new") ?? false,
  );
  const [premiumProduct, setPremiumProduct] = useState(initialProduct?.premiumProduct ?? false);
  const [trendingProduct, setTrendingProduct] = useState(
    initialProduct?.trendingProduct ?? initialProduct?.badges.includes("bestseller") ?? false,
  );
  const [liveSpecial, setLiveSpecial] = useState(initialProduct?.liveSpecial ?? false);
  const [limitedOffer, setLimitedOffer] = useState(initialProduct?.limitedOffer ?? false);
  const [prebookingEnabled, setPrebookingEnabled] = useState(
    initialProduct?.prebookingEnabled ?? false,
  );
  const [rating, setRating] = useState(String(initialProduct?.rating ?? 0));
  const [reviews, setReviews] = useState(String(initialProduct?.reviews ?? 0));

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const totalStock = useMemo(() => calculateTotalStock(variants), [variants]);
  const activeVariantCount = useMemo(() => variants.filter((v) => v.isActive).length, [variants]);
  const origPriceNumber = Math.max(0, Number(originalPrice) || 0);
  const salePriceNumber = Math.max(0, Number(salePrice) || 0);
  const discountPercentage =
    origPriceNumber > 0 && salePriceNumber <= origPriceNumber
      ? Math.max(0, Math.round((1 - salePriceNumber / origPriceNumber) * 100))
      : 0;
  const productSalePriceError =
    origPriceNumber > 0 && salePriceNumber > origPriceNumber
      ? "Sale price cannot exceed the product original price."
      : "";
  const lowStockCount = useMemo(
    () =>
      variants.filter((v) => v.isActive && v.stockQuantity <= (v.lowStockThreshold ?? 5)).length,
    [variants],
  );

  const availableSizeChoices = useMemo(
    () => Array.from(new Set([...SIZE_OPTIONS, ...selectedSizes])),
    [selectedSizes],
  );
  const reservedVariantSkus = useMemo(
    () =>
      allProducts
        .filter((product) => product.id !== initialProduct?.id)
        .flatMap((product) => product.variants?.map((variant) => variant.sku) ?? []),
    [allProducts, initialProduct?.id],
  );

  function toggleSize(size: string) {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size],
    );
  }

  function addColor() {
    const clean = newColorInput.trim();
    if (!clean) return;
    if (!colors.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      setColors((prev) => [...prev, clean]);
    }
    setNewColorInput("");
  }

  function handleGenerateCombinations() {
    setError("");
    const orig = Math.max(0, Number(originalPrice) || Number(salePrice) || 0);
    const sale = Math.max(0, Number(salePrice) || orig);
    if (orig > 0 && sale > orig) {
      setError("Sale price cannot exceed the product original price.");
      return;
    }
    const sizesToUse = hasSizes ? selectedSizes : ["Standard"];
    if (sizesToUse.length === 0) {
      setError("Select at least one size before generating combinations.");
      return;
    }
    if (colors.length === 0) {
      setError("Add at least one colour before generating combinations.");
      return;
    }
    const stock = Math.max(0, Math.floor(Number(bulkStock) || 0));
    const threshold = Math.max(0, Math.floor(Number(defaultLowStock) || 5));
    const weight = Number(defaultWeight) >= 0 ? Number(defaultWeight) : undefined;

    setVariants((prev) =>
      generateVariantCombinations({
        productName: name || "Product",
        baseSku: sku,
        reservedSkus: reservedVariantSkus,
        sizes: sizesToUse,
        colors,
        originalPrice: orig,
        salePrice: sale,
        defaultStock: stock,
        lowStockThreshold: threshold,
        ...(weight !== undefined ? { weight } : {}),
        existingVariants: prev,
      }),
    );
  }

  function handleAddManualVariant() {
    const firstSize = selectedSizes[0] ?? "M";
    const firstColor = colors[0] ?? "Black";
    const orig = Math.max(0, Number(originalPrice) || Number(salePrice) || 0);
    const sale = Math.max(0, Number(salePrice) || orig);
    const newVar: ProductVariant = {
      id: `var-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      size: firstSize,
      color: firstColor,
      sku: generateUniqueVariantSku(name || "Product", firstColor, firstSize, sku, [
        ...reservedVariantSkus,
        ...variants.map((variant) => variant.sku),
      ]),
      barcode: generateVariantBarcode(),
      originalPrice: orig,
      salePrice: sale,
      stockQuantity: 0,
      lowStockThreshold: Math.max(0, Math.floor(Number(defaultLowStock) || 5)),
      weight: Number(defaultWeight) >= 0 ? Number(defaultWeight) : 250,
      isActive: true,
    };
    setVariants((prev) => [...prev, newVar]);
  }

  function updateVariant(id: string, patch: Partial<ProductVariant>) {
    setVariants((prev) => prev.map((v) => (v.id === id ? { ...v, ...patch } : v)));
  }

  function applyBulkPrice() {
    const orig = bulkOriginalPrice.trim() ? Number(bulkOriginalPrice) : undefined;
    const sale = bulkSalePrice.trim() ? Number(bulkSalePrice) : undefined;
    if ((orig !== undefined && orig < 0) || (sale !== undefined && sale < 0)) {
      setError("Bulk prices cannot be negative.");
      return;
    }
    for (const variant of variants) {
      if (selectedVariantIds.size > 0 && !selectedVariantIds.has(variant.id)) continue;
      const effectiveOriginal = orig ?? variant.originalPrice;
      const effectiveSale = sale ?? variant.salePrice;
      if (effectiveOriginal > 0 && effectiveSale > effectiveOriginal) {
        setError(`Sale price cannot exceed original price for ${variant.color} / ${variant.size}.`);
        return;
      }
    }
    setVariants((prev) =>
      prev.map((v) => {
        if (selectedVariantIds.size > 0 && !selectedVariantIds.has(v.id)) return v;
        return {
          ...v,
          ...(orig !== undefined && Number.isFinite(orig) ? { originalPrice: orig } : {}),
          ...(sale !== undefined && Number.isFinite(sale) ? { salePrice: sale } : {}),
        };
      }),
    );
  }

  function applyBulkStock() {
    if (!bulkStock.trim()) return;
    const stock = Math.floor(Number(bulkStock));
    if (!Number.isInteger(stock) || stock < 0) {
      setError("Bulk stock must be a non-negative whole number.");
      return;
    }
    setVariants((prev) =>
      prev.map((v) => {
        if (selectedVariantIds.size > 0 && !selectedVariantIds.has(v.id)) return v;
        return { ...v, stockQuantity: stock };
      }),
    );
  }

  async function handleColorImageUpload(colorName: string, event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const files = input.files;
    if (!files || files.length === 0) return;
    const result = await uploadImages(files);
    if (result.error) setImageError(result.error);
    else setImageError("");
    const first = result.images[0];
    if (first) {
      setColorImages((prev) => ({ ...prev, [colorName]: first.dataUrl }));
    }
    input.value = "";
  }

  async function handleColorSideImageUpload(
    colorName: string,
    index: number,
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const input = event.currentTarget;
    const files = input.files;
    if (!files || files.length === 0) return;
    const result = await uploadImages(files);
    if (result.error) setImageError(result.error);
    else setImageError("");
    const first = result.images[0];
    if (first) {
      setColorGalleryImages((prev) => {
        const next = [...(prev[colorName] ?? [])];
        next[index] = first.dataUrl;
        return { ...prev, [colorName]: next };
      });
    }
    input.value = "";
  }

  function removeColorSideImage(colorName: string, index: number) {
    setColorGalleryImages((prev) => {
      const next = (prev[colorName] ?? []).filter((_, imageIndex) => imageIndex !== index);
      if (next.length === 0) {
        const updated = { ...prev };
        delete updated[colorName];
        return updated;
      }
      return { ...prev, [colorName]: next };
    });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");

    const cleanName = name.trim();
    if (!cleanName) {
      setError("Product name is required.");
      return;
    }
    if (!categorySlug) {
      setError("Category is required.");
      return;
    }
    if (origPriceNumber > 0 && salePriceNumber > origPriceNumber) {
      setError("Sale price cannot exceed the product original price.");
      return;
    }
    if (hasSizes && variants.length === 0) {
      setError("Add or generate at least one size-wise variant.");
      return;
    }

    const finalVariants = hasSizes ? variants : [];
    const variantErr = validateProductVariants(finalVariants, allProducts, initialProduct?.id);
    if (variantErr) {
      setError(variantErr);
      return;
    }

    const saleNum = Math.max(0, Number(salePrice) || 0);
    const origNum = Math.max(0, Number(originalPrice) || 0);
    if (origNum > 0 && saleNum > origNum) {
      setError("Sale price cannot exceed original price.");
      return;
    }

    const badges: Badge[] = [];
    if (featured) badges.push("featured");
    if (trendingProduct) badges.push("bestseller");
    if (newProduct) badges.push("new");

    const productColors = hasSizes
      ? Array.from(
          new Set(
            finalVariants.filter((variant) => variant.isActive).map((variant) => variant.color),
          ),
        )
      : colors;
    const primaryColorImage = productColors
      .map(
        (colorName) =>
          colorImages[colorName]?.trim() ||
          colorGalleryImages[colorName]?.find((image) => image.trim())?.trim(),
      )
      .find((image): image is string => Boolean(image));
    const parsedImages = primaryColorImage
      ? [primaryColorImage]
      : (initialProduct?.images ?? [])
          .map((image) => image.trim())
          .filter(Boolean)
          .slice(0, MAX_PRODUCT_GALLERY_IMAGES);
    const parsedColorGalleryImages: Record<string, string[]> = {};
    for (const [colorName, images] of Object.entries(colorGalleryImages)) {
      const sideImages = images
        .map((image) => image.trim())
        .filter(Boolean)
        .slice(0, MAX_COLOR_SIDE_IMAGES);
      if (sideImages.length > 0) parsedColorGalleryImages[colorName] = sideImages;
    }

    const product: Product = {
      id: initialProduct?.id ?? `prod-admin-${Date.now()}`,
      slug: initialProduct?.slug ?? "",
      name: cleanName,
      categorySlug,
      ...(subcategoryId ? { subcategoryId } : {}),
      ...(sku.trim() ? { sku: sku.trim() } : {}),
      ...(barcode.trim() ? { barcode: barcode.trim() } : {}),
      price:
        saleNum > 0
          ? saleNum
          : variants.length > 0
            ? Math.min(...variants.map((v) => v.salePrice))
            : 0,
      ...(origNum > saleNum ? { comparePrice: origNum } : {}),
      images: parsedImages,
      description: description.trim(),
      fabric: fabric.trim(),
      ...(sizeLength.trim() ? { sizeLength: sizeLength.trim() } : {}),
      sizes: hasSizes
        ? Array.from(new Set(finalVariants.filter((v) => v.isActive).map((v) => v.size)))
        : selectedSizes,
      colors: hasSizes
        ? Array.from(new Set(finalVariants.filter((v) => v.isActive).map((v) => v.color)))
        : colors,
      badges,
      ...(offerTitle.trim() ? { offerTitle: offerTitle.trim() } : {}),
      tags: tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      hasSizes,
      variants: finalVariants,
      totalStock: hasSizes ? totalStock : 0,
      ...(Object.keys(colorImages).length > 0
        ? {
            colorImages: Object.fromEntries(
              Object.entries(colorImages).filter(([, url]) => url.trim().length > 0),
            ),
          }
        : {}),
      ...(Object.keys(parsedColorGalleryImages).length > 0
        ? { colorGalleryImages: parsedColorGalleryImages }
        : {}),
      featured,
      newProduct,
      premiumProduct,
      trendingProduct,
      liveSpecial,
      limitedOffer,
      prebookingEnabled,
      rating: Number(rating) || 0,
      reviews: Math.max(0, Math.floor(Number(reviews) || 0)),
    };

    setSaving(true);
    const ok = await onSave(product);
    setSaving(false);
    if (ok) onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={isNew ? "Add Product" : `Edit ${initialProduct?.name}`}
    >
      <form
        onSubmit={handleSubmit}
        className="my-4 w-full max-w-5xl rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-7"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div>
            <h3 className="font-display text-2xl font-extrabold">
              {isNew ? "Add Product" : `Edit ${initialProduct?.name}`}
            </h3>
            <p className="text-xs text-muted-foreground">
              Configure product details, size-wise variants, SKUs, barcodes &amp; inventory.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close product modal"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <div className="mt-5 space-y-6">
          {/* 1. Basic Product Details */}
          <section className="rounded-xl border border-slate-200 p-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-primary">
              1. Basic Product Details
            </h4>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <label className="label-text sm:col-span-2 lg:col-span-3">
                Product Name *
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Cricket Jersey"
                  className="field mt-1"
                />
              </label>
              <label className="label-text">
                Base SKU
                <input
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="Enter SKU"
                  className="field mt-1"
                />
              </label>
              <label className="label-text">
                Base Barcode
                <input
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  placeholder="Enter Barcode"
                  className="field mt-1"
                />
              </label>
              <label className="label-text">
                Category *
                <select
                  value={categorySlug}
                  onChange={(e) => {
                    setCategorySlug(e.target.value);
                    setSubcategoryId("");
                  }}
                  className="field mt-1"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="label-text sm:col-span-2 lg:col-span-3">
                Subcategory
                <select
                  value={subcategoryId}
                  onChange={(e) => setSubcategoryId(e.target.value)}
                  className="field mt-1"
                >
                  <option value="">No subcategory</option>
                  {subcategories
                    .filter(
                      (s) => categories.find((c) => c.slug === categorySlug)?.id === s.categoryId,
                    )
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                </select>
              </label>
            </div>
          </section>

          {/* 2. Pricing Information */}
          <section className="rounded-xl border border-slate-200 p-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-primary">
              2. Product Pricing
            </h4>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="label-text">
                Original Price (₹)
                <span className="mt-1 block text-xs font-normal text-muted-foreground">
                  Regular or pre-discount price.
                </span>
                <input
                  type="number"
                  min="0"
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value)}
                  placeholder="e.g. 4000"
                  className="field mt-2"
                />
              </label>
              <label className="label-text">
                Sale Price (₹) *
                <span className="mt-1 block text-xs font-normal text-muted-foreground">
                  The price customers will pay.
                </span>
                <input
                  type="number"
                  min="0"
                  required
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value)}
                  placeholder="e.g. 1999"
                  className={cn(
                    "field mt-2",
                    productSalePriceError && "border-destructive focus-visible:ring-destructive",
                  )}
                />
                {productSalePriceError ? (
                  <span className="mt-1 block text-xs font-medium text-destructive">
                    {productSalePriceError}
                  </span>
                ) : (
                  discountPercentage > 0 && (
                    <span className="mt-1 block text-xs font-semibold text-emerald-700">
                      {discountPercentage}% discount
                    </span>
                  )
                )}
              </label>
            </div>
          </section>

          {/* 3. Colors and Fabric */}
          <section className="rounded-xl border border-slate-200 p-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-primary">
              3. Product Options
            </h4>
            <div className="mt-3 space-y-3">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="label-text">Colors</span>
                  <button
                    type="button"
                    onClick={() => setColors(DEFAULT_COLORS)}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Select All Default Colors
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {colors.map((c) => (
                    <span
                      key={c}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-50 px-3 py-1 text-xs font-semibold"
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-black/20"
                        style={{ backgroundColor: colorHex(c) }}
                      />
                      {c}
                      <button
                        type="button"
                        aria-label={`Remove colour ${c}`}
                        onClick={() => setColors((prev) => prev.filter((item) => item !== c))}
                        className="text-slate-400 hover:text-destructive"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    value={newColorInput}
                    onChange={(e) => setNewColorInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addColor();
                      }
                    }}
                    placeholder="Add colour (e.g. Red, Blue, Black)"
                    className="field flex-1"
                  />
                  <Button type="button" variant="outline" onClick={addColor}>
                    <Plus className="h-4 w-4" /> Add Color
                  </Button>
                </div>
                {colors.length > 0 && (
                  <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                      Colour-Specific Product Images
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Set a main image and up to three side images for each colour.
                    </p>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      {colors.map((c) => {
                        const imgVal = colorImages[c] ?? "";
                        const sideImages = colorGalleryImages[c] ?? [];
                        return (
                          <div key={c} className="rounded-md border border-slate-200 bg-white p-2">
                            <div className="flex items-center gap-2">
                              {imgVal ? (
                                <img
                                  src={imgVal}
                                  alt={`${c} main product image`}
                                  className="h-9 w-9 shrink-0 rounded border object-cover"
                                />
                              ) : (
                                <span
                                  className="h-4 w-4 shrink-0 rounded-full border border-black/20"
                                  style={{ backgroundColor: colorHex(c) }}
                                  title={c}
                                />
                              )}
                              <span className="w-16 shrink-0 truncate text-xs font-semibold">
                                {c} main
                              </span>
                              <input
                                aria-label={`${c} main image URL`}
                                value={imgVal.startsWith("data:image/") ? "" : imgVal}
                                onChange={(e) =>
                                  setColorImages((prev) => ({
                                    ...prev,
                                    [c]: e.target.value,
                                  }))
                                }
                                placeholder={
                                  imgVal.startsWith("data:image/") ? "Uploaded image" : "Image URL"
                                }
                                className="field min-w-0 flex-1 px-2 py-1 text-xs"
                              />
                              <label className="cursor-pointer rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100">
                                Upload
                                <input
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp"
                                  className="hidden"
                                  onChange={(e) => void handleColorImageUpload(c, e)}
                                />
                              </label>
                              {imgVal && (
                                <button
                                  type="button"
                                  aria-label={`Clear ${c} main image`}
                                  onClick={() =>
                                    setColorImages((prev) => {
                                      const next = { ...prev };
                                      delete next[c];
                                      return next;
                                    })
                                  }
                                  className="rounded p-1 text-slate-400 hover:text-destructive"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                            <p className="mt-2 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                              {c} side images (up to {MAX_COLOR_SIDE_IMAGES})
                            </p>
                            <div className="mt-1.5 grid gap-1.5 sm:grid-cols-3">
                              {Array.from({ length: MAX_COLOR_SIDE_IMAGES }, (_, index) => {
                                const sideImage = sideImages[index] ?? "";
                                return (
                                  <div
                                    key={index}
                                    className="min-w-0 rounded border border-slate-100 bg-slate-50 p-1.5"
                                  >
                                    <div className="flex items-center gap-1.5">
                                      {sideImage ? (
                                        <img
                                          src={sideImage}
                                          alt={`${c} side image ${index + 1}`}
                                          className="h-7 w-7 shrink-0 rounded border object-cover"
                                        />
                                      ) : (
                                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-dashed border-slate-300 bg-white">
                                          <ImagePlus
                                            className="h-3.5 w-3.5 text-slate-400"
                                            aria-hidden="true"
                                          />
                                        </span>
                                      )}
                                      <label className="cursor-pointer rounded border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-600 hover:bg-slate-100">
                                        Upload
                                        <input
                                          type="file"
                                          accept="image/png,image/jpeg,image/webp"
                                          aria-label={`Upload ${c} side image ${index + 1}`}
                                          className="hidden"
                                          onChange={(e) =>
                                            void handleColorSideImageUpload(c, index, e)
                                          }
                                        />
                                      </label>
                                      {sideImage && (
                                        <button
                                          type="button"
                                          aria-label={`Remove ${c} side image ${index + 1}`}
                                          onClick={() => removeColorSideImage(c, index)}
                                          className="ml-auto rounded p-1 text-slate-400 hover:text-destructive"
                                        >
                                          <X className="h-3 w-3" />
                                        </button>
                                      )}
                                    </div>
                                    <input
                                      aria-label={`${c} side image ${index + 1} URL`}
                                      value={sideImage.startsWith("data:image/") ? "" : sideImage}
                                      onChange={(e) =>
                                        setColorGalleryImages((prev) => {
                                          const next = [...(prev[c] ?? [])];
                                          next[index] = e.target.value;
                                          return { ...prev, [c]: next };
                                        })
                                      }
                                      placeholder={
                                        sideImage.startsWith("data:image/")
                                          ? "Uploaded"
                                          : `Side image ${index + 1} URL`
                                      }
                                      className="field mt-1 w-full px-1.5 py-1 text-[10px]"
                                    />
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {imageError && <p className="mt-2 text-xs text-destructive">{imageError}</p>}
                  </div>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="label-text">
                  Fabric
                  <input
                    value={fabric}
                    onChange={(e) => setFabric(e.target.value)}
                    placeholder="Enter fabric type (e.g. Dry-Fit Poly)"
                    className="field mt-1"
                  />
                </label>
                <label className="label-text">
                  Size Length
                  <input
                    value={sizeLength}
                    onChange={(e) => setSizeLength(e.target.value)}
                    placeholder="e.g. Regular / 28 in"
                    className="field mt-1"
                  />
                </label>
              </div>

              <label className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <input
                  type="checkbox"
                  checked={hasSizes}
                  onChange={(e) => setHasSizes(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  <strong className="block text-sm">Enable size-wise inventory</strong>
                  <span className="block text-xs text-muted-foreground">
                    Create separate stock records for each size and color.
                  </span>
                </span>
              </label>
            </div>
          </section>

          {/* 4. Product Variants / Size-Wise Inventory */}
          {hasSizes && (
            <section className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
                    <Layers className="h-4 w-4" />
                    4. Product Variants / Size-Wise Inventory
                  </h4>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Select sizes and colours, then generate combinations or add variants manually.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleAddManualVariant}
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Variant
                  </Button>
                  <Button type="button" size="sm" onClick={handleGenerateCombinations}>
                    Generate Combinations
                  </Button>
                </div>
              </div>

              {hasSizes && (
                <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-slate-600">
                      Available Sizes
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedSizes([...SIZE_OPTIONS])}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                    >
                      <CheckSquare className="h-3.5 w-3.5" /> Select All Sizes
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {availableSizeChoices.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => toggleSize(s)}
                        className={cn(
                          "min-w-11 rounded-md border px-3 py-1.5 text-xs font-bold transition-colors",
                          selectedSizes.includes(s)
                            ? "border-primary bg-primary text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:border-primary",
                        )}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Bulk Defaults / Bulk Update Bar */}
              <div className="mt-3 grid gap-2 rounded-lg border border-slate-200 bg-white p-3 sm:grid-cols-6">
                <input
                  type="number"
                  min="0"
                  value={bulkOriginalPrice}
                  onChange={(e) => setBulkOriginalPrice(e.target.value)}
                  placeholder="Bulk Orig ₹"
                  className="field text-xs"
                />
                <input
                  type="number"
                  min="0"
                  value={bulkSalePrice}
                  onChange={(e) => setBulkSalePrice(e.target.value)}
                  placeholder="Bulk Sale ₹"
                  className="field text-xs"
                />
                <Button type="button" size="sm" variant="outline" onClick={applyBulkPrice}>
                  Bulk Update Price
                </Button>
                <input
                  type="number"
                  min="0"
                  value={bulkStock}
                  onChange={(e) => setBulkStock(e.target.value)}
                  placeholder="Bulk Stock"
                  className="field text-xs"
                />
                <Button type="button" size="sm" variant="outline" onClick={applyBulkStock}>
                  Bulk Update Stock
                </Button>
                <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <span>
                    {selectedVariantIds.size > 0
                      ? `${selectedVariantIds.size} selected`
                      : "Applies to all"}
                  </span>
                </div>
              </div>

              {/* Editable Variant Table */}
              {variants.length === 0 ? (
                <p className="mt-3 rounded-lg border border-dashed border-slate-300 bg-white py-6 text-center text-xs text-muted-foreground">
                  No variants yet. Click <strong>Generate Combinations</strong> or{" "}
                  <strong>Add Variant</strong>.
                </p>
              ) : (
                <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200 bg-white">
                  <table className="w-full min-w-[820px] text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                      <tr>
                        <th className="p-2">
                          <input
                            type="checkbox"
                            aria-label="Select all variants"
                            checked={
                              variants.length > 0 && selectedVariantIds.size === variants.length
                            }
                            onChange={(e) =>
                              setSelectedVariantIds(
                                e.target.checked ? new Set(variants.map((v) => v.id)) : new Set(),
                              )
                            }
                          />
                        </th>
                        <th className="p-2">Size</th>
                        <th className="p-2">Color</th>
                        <th className="p-2">SKU</th>
                        <th className="p-2">Barcode</th>
                        <th className="p-2">Orig ₹</th>
                        <th className="p-2">Sale ₹</th>
                        <th className="p-2">Stock</th>
                        <th className="p-2">Low Alert</th>
                        <th className="p-2">Weight(g)</th>
                        <th className="p-2">Status</th>
                        <th className="p-2">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {variants.map((v) => {
                        const status = getVariantStatus(v);
                        return (
                          <tr key={v.id}>
                            <td className="p-2">
                              <input
                                type="checkbox"
                                checked={selectedVariantIds.has(v.id)}
                                onChange={(e) =>
                                  setSelectedVariantIds((prev) => {
                                    const next = new Set(prev);
                                    if (e.target.checked) next.add(v.id);
                                    else next.delete(v.id);
                                    return next;
                                  })
                                }
                              />
                            </td>
                            <td className="p-1.5">
                              <input
                                value={v.size}
                                onChange={(e) => updateVariant(v.id, { size: e.target.value })}
                                className="field w-16 px-2 py-1 text-xs"
                              />
                            </td>
                            <td className="p-1.5">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/20"
                                  style={{ backgroundColor: colorHex(v.color) }}
                                />
                                <input
                                  value={v.color}
                                  onChange={(e) => updateVariant(v.id, { color: e.target.value })}
                                  className="field w-24 px-2 py-1 text-xs"
                                />
                              </div>
                            </td>
                            <td className="p-1.5">
                              <div className="flex items-center gap-1">
                                <input
                                  value={v.sku}
                                  onChange={(e) => updateVariant(v.id, { sku: e.target.value })}
                                  className="field w-28 px-2 py-1 text-xs font-mono"
                                />
                                <button
                                  type="button"
                                  title="Auto-generate SKU"
                                  onClick={() =>
                                    updateVariant(v.id, {
                                      sku: generateUniqueVariantSku(
                                        name || "Product",
                                        v.color,
                                        v.size,
                                        sku,
                                        [
                                          ...reservedVariantSkus,
                                          ...variants
                                            .filter((variant) => variant.id !== v.id)
                                            .map((variant) => variant.sku),
                                        ],
                                      ),
                                    })
                                  }
                                  className="text-slate-400 hover:text-primary"
                                >
                                  <RefreshCw className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                            <td className="p-1.5">
                              <input
                                value={v.barcode ?? ""}
                                onChange={(e) => updateVariant(v.id, { barcode: e.target.value })}
                                className="field w-28 px-2 py-1 text-xs font-mono"
                              />
                            </td>
                            <td className="p-1.5">
                              <input
                                type="number"
                                min="0"
                                value={v.originalPrice}
                                onChange={(e) =>
                                  updateVariant(v.id, {
                                    originalPrice: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                                className="field w-20 px-2 py-1 text-xs"
                              />
                            </td>
                            <td className="p-1.5">
                              <input
                                type="number"
                                min="0"
                                value={v.salePrice}
                                onChange={(e) =>
                                  updateVariant(v.id, {
                                    salePrice: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                                className={cn(
                                  "field w-20 px-2 py-1 text-xs",
                                  v.originalPrice > 0 &&
                                    v.salePrice > v.originalPrice &&
                                    "border-destructive",
                                )}
                              />
                              {v.originalPrice > 0 && v.salePrice > v.originalPrice && (
                                <span className="mt-1 block w-20 text-[10px] leading-tight text-destructive">
                                  Sale exceeds original
                                </span>
                              )}
                            </td>
                            <td className="p-1.5">
                              <input
                                type="number"
                                min="0"
                                step="1"
                                value={v.stockQuantity}
                                onChange={(e) =>
                                  updateVariant(v.id, {
                                    stockQuantity: Math.max(
                                      0,
                                      Math.floor(Number(e.target.value) || 0),
                                    ),
                                  })
                                }
                                className="field w-16 px-2 py-1 text-xs font-bold"
                              />
                            </td>
                            <td className="p-1.5">
                              <input
                                type="number"
                                min="0"
                                step="1"
                                value={v.lowStockThreshold}
                                onChange={(e) =>
                                  updateVariant(v.id, {
                                    lowStockThreshold: Math.max(
                                      0,
                                      Math.floor(Number(e.target.value) || 0),
                                    ),
                                  })
                                }
                                className="field w-14 px-2 py-1 text-xs"
                              />
                            </td>
                            <td className="p-1.5">
                              <input
                                type="number"
                                min="0"
                                value={v.weight ?? 250}
                                onChange={(e) =>
                                  updateVariant(v.id, {
                                    weight: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                                className="field w-16 px-2 py-1 text-xs"
                              />
                            </td>
                            <td className="p-1.5">
                              <button
                                type="button"
                                onClick={() => updateVariant(v.id, { isActive: !v.isActive })}
                                className={cn(
                                  "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                                  !v.isActive
                                    ? "bg-slate-200 text-slate-600"
                                    : status === "Out of Stock"
                                      ? "bg-destructive/15 text-destructive"
                                      : status === "Low Stock"
                                        ? "bg-amber-100 text-amber-800"
                                        : "bg-emerald-100 text-emerald-700",
                                )}
                              >
                                {v.isActive ? status : "Inactive"}
                              </button>
                            </td>
                            <td className="p-1.5">
                              <button
                                type="button"
                                aria-label={`Remove ${v.color} ${v.size}`}
                                onClick={() =>
                                  setVariants((prev) => prev.filter((item) => item.id !== v.id))
                                }
                                className="rounded p-1 text-slate-400 hover:bg-destructive/10 hover:text-destructive"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* 5. Inventory Summary */}
          {hasSizes && (
            <section className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Inventory Summary
              </h4>
              <div className="mt-2 grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-white p-3 shadow-sm">
                  <p className="text-xs text-muted-foreground">Total Available Stock</p>
                  <p className="font-sans text-2xl font-bold text-primary">{totalStock}</p>
                </div>
                <div className="rounded-lg bg-white p-3 shadow-sm">
                  <p className="text-xs text-muted-foreground">Active Variants</p>
                  <p className="font-sans text-2xl font-bold">
                    {activeVariantCount} / {variants.length}
                  </p>
                </div>
                <div className="rounded-lg bg-white p-3 shadow-sm">
                  <p className="text-xs text-muted-foreground">Low / Out of Stock Alerts</p>
                  <p className="font-sans text-2xl font-bold text-amber-600">{lowStockCount}</p>
                </div>
              </div>
            </section>
          )}

          {/* 6. Product Description */}
          <section className="rounded-xl border border-slate-200 p-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-primary">
              5. Product Description
            </h4>
            <div className="mt-3">
              <label className="label-text block">
                Description
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="field mt-1"
                />
              </label>
            </div>
          </section>

          {/* 7 & 8. Offers, Tags & Settings */}
          <section className="rounded-xl border border-slate-200 p-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-primary">
              Additional Product Settings
            </h4>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="label-text">
                Product Card Offer Text
                <input
                  value={offerTitle}
                  onChange={(e) => setOfferTitle(e.target.value)}
                  placeholder="e.g. BUY 1 GET 1"
                  className="field mt-1"
                />
              </label>
              <label className="label-text">
                Tags (comma separated)
                <input
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="cricket, jersey, matchwear"
                  className="field mt-1"
                />
              </label>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
              {[
                { label: "Featured Product", checked: featured, set: setFeatured },
                { label: "New Product", checked: newProduct, set: setNewProduct },
                { label: "Premium Product", checked: premiumProduct, set: setPremiumProduct },
                { label: "Trending Product", checked: trendingProduct, set: setTrendingProduct },
                { label: "Live Special", checked: liveSpecial, set: setLiveSpecial },
              ].map((flag) => (
                <label key={flag.label} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={flag.checked}
                    onChange={(e) => flag.set(e.target.checked)}
                  />
                  {flag.label}
                </label>
              ))}
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <label className="flex items-start gap-2 rounded-lg border border-slate-200 p-3 text-sm">
                <input
                  type="checkbox"
                  checked={limitedOffer}
                  onChange={(e) => setLimitedOffer(e.target.checked)}
                  className="mt-1"
                />
                <span>
                  <strong className="block">Limited Offer Product</strong>
                  <span className="text-xs text-muted-foreground">
                    Show urgency messaging on the storefront
                  </span>
                </span>
              </label>
              <label className="flex items-start gap-2 rounded-lg border border-slate-200 p-3 text-sm">
                <input
                  type="checkbox"
                  checked={prebookingEnabled}
                  onChange={(e) => setPrebookingEnabled(e.target.checked)}
                  className="mt-1"
                />
                <span>
                  <strong className="block">Enable Prebooking</strong>
                  <span className="text-xs text-muted-foreground">
                    Allow customers to prebook before stock arrives
                  </span>
                </span>
              </label>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="label-text">
                Rating
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="5"
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  className="field mt-1"
                />
              </label>
              <label className="label-text">
                Reviews
                <input
                  type="number"
                  min="0"
                  value={reviews}
                  onChange={(e) => setReviews(e.target.value)}
                  className="field mt-1"
                />
              </label>
            </div>
          </section>
        </div>

        <section className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-primary">
            6. Review and Save
          </h4>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-white p-3">
              <p className="text-xs text-muted-foreground">Product price</p>
              <p className="mt-1 text-sm font-bold">{formatINR(salePriceNumber)}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-3">
              <p className="text-xs text-muted-foreground">Total stock</p>
              <p className="mt-1 text-sm font-bold">{hasSizes ? totalStock : 0}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-3">
              <p className="text-xs text-muted-foreground">Active variants</p>
              <p className="mt-1 text-sm font-bold">{hasSizes ? activeVariantCount : 0}</p>
            </div>
          </div>
        </section>

        <div className="sticky bottom-0 z-10 -mx-5 mt-6 flex flex-wrap justify-end gap-3 border-t border-slate-200 bg-white/95 px-5 py-4 backdrop-blur sm:-mx-7 sm:px-7">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : isNew ? "Add Product" : "Save Changes"}
          </Button>
        </div>
      </form>
    </div>
  );
}
