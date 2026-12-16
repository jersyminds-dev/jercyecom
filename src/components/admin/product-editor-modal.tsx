"use client";

import { AlertTriangle, ImagePlus, Plus, X } from "lucide-react";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/store";
import type { Badge, Category, Product, Subcategory } from "@/lib/types";
import { cn } from "@/lib/utils";

const MAX_PRODUCT_GALLERY_IMAGES = 4;

interface UploadedImage {
  name: string;
  dataUrl: string;
}

export function ProductEditorModal({
  editing,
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
  const [model, setModel] = useState(initialProduct?.model ?? "");
  const [description, setDescription] = useState(initialProduct?.description ?? "");
  const [offerTitle, setOfferTitle] = useState(initialProduct?.offerTitle ?? "");
  const [tagsInput, setTagsInput] = useState((initialProduct?.tags ?? []).join(", "));

  // Uploaded product images
  const [images, setImages] = useState<string[]>(
    (initialProduct?.images ?? []).filter((img) => img.trim().length > 0).slice(0, MAX_PRODUCT_GALLERY_IMAGES),
  );
  const [imageError, setImageError] = useState("");

  // Manually typed sizes
  const [sizes, setSizes] = useState<string[]>(initialProduct?.sizes ?? []);
  const [newSizeInput, setNewSizeInput] = useState("");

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

  function addManualSizes() {
    const entries = newSizeInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (entries.length === 0) return;
    setSizes((prev) => {
      const next = [...prev];
      for (const entry of entries) {
        if (!next.some((existing) => existing.toLowerCase() === entry.toLowerCase())) {
          next.push(entry);
        }
      }
      return next;
    });
    setNewSizeInput("");
  }

  async function handleImageUpload(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const files = input.files;
    if (!files || files.length === 0) return;

    const result = await uploadImages(files);
    if (result.error) setImageError(result.error);
    else setImageError("");

    if (result.images.length > 0) {
      setImages((prev) => {
        const combined = [...prev, ...result.images.map((item) => item.dataUrl)];
        return combined.slice(0, MAX_PRODUCT_GALLERY_IMAGES);
      });
    }
    input.value = "";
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

    const saleNum = Math.max(0, Number(salePrice) || 0);
    const origNum = Math.max(0, Number(originalPrice) || 0);
    if (origNum > 0 && saleNum > origNum) {
      setError("Sale price cannot exceed the product original price.");
      return;
    }

    const pendingSizes = newSizeInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const finalSizes = [...sizes];
    for (const entry of pendingSizes) {
      if (!finalSizes.some((existing) => existing.toLowerCase() === entry.toLowerCase())) {
        finalSizes.push(entry);
      }
    }

    const badges: Badge[] = [];
    if (featured) badges.push("featured");
    if (trendingProduct) badges.push("bestseller");
    if (newProduct) badges.push("new");

    const product: Product = {
      id: initialProduct?.id ?? `prod-admin-${Date.now()}`,
      slug: initialProduct?.slug ?? "",
      name: cleanName,
      categorySlug,
      ...(subcategoryId ? { subcategoryId } : {}),
      price: saleNum,
      ...(origNum > saleNum ? { comparePrice: origNum } : {}),
      images: images.slice(0, MAX_PRODUCT_GALLERY_IMAGES),
      description: description.trim(),
      fabric: fabric.trim(),
      ...(sizeLength.trim() ? { sizeLength: sizeLength.trim() } : {}),
      ...(model.trim() ? { model: model.trim() } : {}),
      sizes: finalSizes,
      colors: [],
      badges,
      ...(offerTitle.trim() ? { offerTitle: offerTitle.trim() } : {}),
      tags: tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      hasSizes: false,
      variants: [],
      totalStock: 0,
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
        className="my-4 w-full max-w-4xl rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-7"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div>
            <h3 className="font-display text-2xl font-extrabold">
              {isNew ? "Add Product" : `Edit ${initialProduct?.name}`}
            </h3>
            <p className="text-xs text-muted-foreground">
              Configure product details, pricing, uploaded images, and sizes.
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
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="label-text sm:col-span-2">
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
              <label className="label-text">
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

          {/* 2. Product Pricing */}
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

          {/* 3. Upload Images */}
          <section className="rounded-xl border border-slate-200 p-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-primary">
              3. Product Images
            </h4>
            <p className="mt-1 text-xs text-muted-foreground">
              Upload up to {MAX_PRODUCT_GALLERY_IMAGES} images from your device (PNG, JPG, or WEBP).
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                <ImagePlus className="h-4 w-4" />
                Upload Image
                <input
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp"
                  aria-label="Upload product images"
                  className="hidden"
                  onChange={(e) => void handleImageUpload(e)}
                />
              </label>
              <span className="text-xs text-muted-foreground">
                {images.length} / {MAX_PRODUCT_GALLERY_IMAGES} uploaded
              </span>
            </div>
            {imageError && (
              <p role="alert" className="mt-2 text-xs font-medium text-destructive">
                {imageError}
              </p>
            )}
            {images.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {images.map((src, index) => (
                  <div
                    key={`${index}-${src.slice(0, 24)}`}
                    className="relative overflow-hidden rounded-lg border border-slate-200 bg-slate-50 p-1.5"
                  >
                    <img
                      src={src}
                      alt={`Product image ${index + 1}`}
                      className="h-28 w-full rounded object-cover"
                    />
                    <button
                      type="button"
                      aria-label={`Remove image ${index + 1}`}
                      onClick={() =>
                        setImages((prev) => prev.filter((_, itemIndex) => itemIndex !== index))
                      }
                      className="absolute right-2 top-2 rounded-full bg-white/90 p-1 text-slate-700 shadow hover:text-destructive"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                    {index === 0 && (
                      <span className="mt-1 block text-center text-[10px] font-semibold uppercase text-slate-600">
                        Main Image
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 4. Sizes and Details */}
          <section className="rounded-xl border border-slate-200 p-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-primary">
              4. Sizes &amp; Details
            </h4>
            <div className="mt-3 space-y-4">
              <div>
                <span className="label-text block">Sizes (type manually)</span>
                {sizes.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {sizes.map((s) => (
                      <span
                        key={s}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-50 px-3 py-1 text-xs font-semibold"
                      >
                        {s}
                        <button
                          type="button"
                          aria-label={`Remove size ${s}`}
                          onClick={() => setSizes((prev) => prev.filter((item) => item !== s))}
                          className="text-slate-400 hover:text-destructive"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="mt-2 flex gap-2">
                  <input
                    value={newSizeInput}
                    onChange={(e) => setNewSizeInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addManualSizes();
                      }
                    }}
                    placeholder="Type size (e.g. S, M, L, XL or 38, 40)"
                    className="field flex-1"
                  />
                  <Button type="button" variant="outline" onClick={addManualSizes}>
                    <Plus className="h-4 w-4" /> Add Size
                  </Button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="label-text">
                  Model
                  <input
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="Enter model number"
                    className="field mt-1"
                  />
                </label>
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
            </div>
          </section>

          {/* 5. Product Description */}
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

          {/* Additional Product Settings */}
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
              <p className="text-xs text-muted-foreground">Uploaded images</p>
              <p className="mt-1 text-sm font-bold">
                {images.length} / {MAX_PRODUCT_GALLERY_IMAGES}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-3">
              <p className="text-xs text-muted-foreground">Sizes</p>
              <p className="mt-1 text-sm font-bold">
                {sizes.length > 0 ? sizes.join(", ") : "None"}
              </p>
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
