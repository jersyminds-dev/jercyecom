"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Award,
  ChevronLeft,
  ChevronRight,
  Heart,
  ImageIcon,
  Minus,
  Palette,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  Zap,
} from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { Bebas_Neue, Inter } from "next/font/google";
import { ProductCard } from "@/components/site/product-card";
import { SiteLayout } from "@/components/site/site-layout";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { findProductVariant, getVariantStatus } from "@/lib/inventory";
import { colorHex } from "@/lib/defaults";
import { resolveProductGallery } from "@/lib/product-gallery";
import { getSimilarProducts } from "@/lib/product-recommendations";
import { addToCart, formatINR, toggleWishlist, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import typography from "./product-typography.module.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-product-inter" });
const bebasNeue = Bebas_Neue({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-product-bebas",
});
const productTypography = cn(typography["scope"], inter.variable, bebasNeue.variable);

export default function ProductPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = typeof params?.slug === "string" ? params.slug : "";
  const { products, categories, wishlist } = useStore();
  const product = products.find((item) => item.slug === slug);
  const firstSize = product?.sizes[0] ?? "M";
  const firstColor = product?.colors[0] ?? "";
  const [size, setSize] = useState(firstSize);
  const [color, setColor] = useState(firstColor);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("details");
  const [isPending, startTransition] = useTransition();
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    setActiveImage(0);
    setAdded(false);
    setQty(1);
    setSize(firstSize);
    setColor(firstColor);
  }, [slug, firstSize, firstColor]);

  if (!product) {
    return (
      <SiteLayout className={productTypography}>
        <div className="container-page py-24 text-center">
          <h1 className="font-display text-3xl font-bold">Product not found</h1>
          <Button asChild className="mt-5">
            <Link href="/shop">Back to shop</Link>
          </Button>
        </div>
      </SiteLayout>
    );
  }

  const category = categories.find((item) => item.slug === product.categorySlug);
  const { images, usesLegacyCricketGallery: showCricketJerseyDetails } = resolveProductGallery(
    product,
    color,
  );
  const imageLabels = showCricketJerseyDetails
    ? ["Front", "Back", "Fabric close-up", "Collar close-up"]
    : images.map((_, index) => `Image ${index + 1}`);
  const activeImageLabel = imageLabels[activeImage] ?? `Image ${activeImage + 1}`;
  const displayedImage = images[activeImage] || images[0] || "";
  const activeColorHex = color ? colorHex(color) : "";
  const hasVariants = (product.variants ?? []).length > 0;
  const selectedVariant = hasVariants ? findProductVariant(product, size, color) : undefined;
  const displayPrice = selectedVariant ? selectedVariant.salePrice : product.price;
  const displayComparePrice = selectedVariant
    ? selectedVariant.originalPrice
    : product.comparePrice;
  const variantStatus = selectedVariant ? getVariantStatus(selectedVariant) : "Available";
  const maxAvailable = selectedVariant ? selectedVariant.stockQuantity : 99;
  const maxQuantity = Math.max(1, maxAvailable);
  const isOutOfStock =
    hasVariants &&
    (!selectedVariant || !selectedVariant.isActive || selectedVariant.stockQuantity <= 0);
  const hasValidSize = product.sizes.length === 0 || product.sizes.includes(size);
  const isUnavailable = isOutOfStock || !hasValidSize;
  const isWishlisted = wishlist.includes(product.id);
  const recommendations = getSimilarProducts(product, products);

  const showImage = (index: number) => {
    if (!images.length) return;
    setActiveImage((index + images.length) % images.length);
  };
  const addSelectedProduct = () => {
    if (isUnavailable) return;
    addToCart(product.id, size, color, qty, selectedVariant?.id, selectedVariant?.sku);
    setAdded(true);
  };
  const openSizeGuide = () => {
    setActiveTab("details");
    requestAnimationFrame(() => {
      document.getElementById("product-information")?.scrollIntoView({ behavior: "smooth" });
    });
  };

  return (
    <SiteLayout className={productTypography}>
      <section className="bg-[#f7f8fa] py-5 sm:py-8 lg:py-10">
        <div className="container-page">
          <nav aria-label="Breadcrumb" className="mb-5 text-sm text-muted-foreground sm:mb-7">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link href="/" className="transition-colors hover:text-primary">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link href="/shop" className="transition-colors hover:text-primary">
                  Shop
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="font-medium text-foreground" aria-current="page">
                {product.name}
              </li>
            </ol>
          </nav>

          <div className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(380px,0.92fr)] lg:gap-10">
            <div className="min-w-0 lg:flex lg:flex-col">
              <div
                className={cn(
                  "grid gap-3 lg:min-h-0 lg:flex-1 lg:gap-4",
                  images.length > 1 && "lg:grid-cols-[76px_minmax(0,1fr)]",
                )}
              >
                {images.length > 1 && (
                  <div className="hidden max-h-[min(70vw,690px)] flex-col justify-center gap-3 overflow-y-auto lg:flex">
                    {images.map((image, index) => (
                      <button
                        key={`${image}-${index}`}
                        type="button"
                        onClick={() => showImage(index)}
                        aria-label={`View ${imageLabels[index] ?? `product image ${index + 1}`}`}
                        aria-pressed={activeImage === index}
                        className={cn(
                          "shrink-0 overflow-hidden rounded-xl border-2 bg-white p-1 transition hover:border-primary/60",
                          activeImage === index ? "border-primary" : "border-transparent",
                        )}
                      >
                        <img
                          src={image}
                          alt=""
                          className="aspect-square w-full rounded-lg object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}

                <div
                  className="group relative overflow-hidden rounded-2xl border border-border/70 bg-white shadow-sm sm:rounded-3xl lg:h-full"
                  onTouchStart={(event) => {
                    touchStartX.current = event.touches[0]?.clientX ?? null;
                  }}
                  onTouchEnd={(event) => {
                    const start = touchStartX.current;
                    const end = event.changedTouches[0]?.clientX;
                    touchStartX.current = null;
                    if (start === null || end === undefined || Math.abs(end - start) < 40) return;
                    showImage(activeImage + (end < start ? 1 : -1));
                  }}
                >
                  {displayedImage ? (
                    <button
                      type="button"
                      onClick={() => setPreviewOpen(true)}
                      aria-label="Open product image preview"
                      className="block w-full cursor-zoom-in lg:h-full"
                    >
                      <img
                        src={displayedImage}
                        alt={`${product.name}, ${activeImageLabel.toLowerCase()}${color ? ` in ${color}` : ""}`}
                        width={1024}
                        height={1024}
                        fetchPriority="high"
                        decoding="async"
                        className="aspect-square w-full object-contain p-3 transition-transform duration-500 group-hover:scale-[1.025] sm:p-6 lg:aspect-auto lg:h-full"
                      />
                    </button>
                  ) : (
                    <div className="grid aspect-square place-items-center text-muted-foreground lg:h-full lg:aspect-auto">
                      <ImageIcon className="h-10 w-10" aria-hidden="true" />
                      <span className="sr-only">No product image available</span>
                    </div>
                  )}
                  {color && (
                    <span className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full border border-black/5 bg-white/95 px-3 py-1.5 text-xs font-semibold text-charcoal shadow-sm sm:left-5 sm:top-5">
                      <span
                        className="h-3 w-3 rounded-full border border-black/20"
                        style={{ backgroundColor: activeColorHex }}
                      />
                      {color}
                    </span>
                  )}
                  {images.length > 1 && (
                    <>
                      <button
                        type="button"
                        aria-label="Previous product image"
                        onClick={() => showImage(activeImage - 1)}
                        className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-black/5 bg-white/95 text-charcoal shadow-sm transition hover:bg-white sm:left-5"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Next product image"
                        onClick={() => showImage(activeImage + 1)}
                        className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-black/5 bg-white/95 text-charcoal shadow-sm transition hover:bg-white sm:right-5"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </button>
                      <span className="absolute bottom-4 right-4 rounded-full bg-charcoal/80 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm sm:bottom-5 sm:right-5">
                        {activeImageLabel} · {activeImage + 1} / {images.length}
                      </span>
                    </>
                  )}
                  <button
                    type="button"
                    aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                    aria-pressed={isWishlisted}
                    onClick={() => toggleWishlist(product.id)}
                    className={cn(
                      "absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full border border-border/70 bg-white/95 text-charcoal shadow-sm transition hover:scale-105 hover:text-primary sm:right-5 sm:top-5",
                      isWishlisted && "text-primary",
                    )}
                  >
                    <Heart className={cn("h-5 w-5", isWishlisted && "fill-current")} />
                  </button>
                </div>
              </div>

              {images.length > 1 && (
                <div className="mt-3 flex gap-3 overflow-x-auto pb-1 lg:hidden">
                  {images.map((image, index) => (
                    <button
                      key={`${image}-${index}`}
                      type="button"
                      onClick={() => showImage(index)}
                      aria-label={`View ${imageLabels[index] ?? `product image ${index + 1}`}`}
                      aria-pressed={activeImage === index}
                      className={cn(
                        "w-[72px] shrink-0 overflow-hidden rounded-xl border-2 bg-white p-1 transition sm:w-20",
                        activeImage === index
                          ? "border-primary"
                          : "border-transparent hover:border-primary/50",
                      )}
                    >
                      <img
                        src={image}
                        alt=""
                        className="aspect-square w-full rounded-lg object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-border/80 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-5 lg:sticky lg:top-6 lg:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
                  {category?.name ?? "Sportswear"}
                </p>
                {product.badges.includes("bestseller") && (
                  <span className="rounded-full bg-primary/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-primary">
                    Best seller
                  </span>
                )}
              </div>

              <h1 className="mt-2 font-display text-4xl font-extrabold uppercase leading-[0.98] tracking-tight">
                {product.name}
              </h1>
              {product.rating != null && product.reviews != null && (
                <div className="mt-3 inline-flex items-center gap-1.5 text-sm">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  <span className="font-semibold">{product.rating.toFixed(1)}</span>
                  <span className="text-muted-foreground">({product.reviews} reviews)</span>
                </div>
              )}
              <p className="mt-3 max-w-xl text-sm leading-5 text-muted-foreground">
                {product.description}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-y border-border/70 py-3">
                <span className="text-3xl font-extrabold tracking-tight text-foreground">
                  {formatINR(displayPrice)}
                </span>
                {displayComparePrice != null && displayComparePrice > displayPrice && (
                  <>
                    <span className="text-base text-muted-foreground line-through">
                      {formatINR(displayComparePrice)}
                    </span>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                      Save{" "}
                      {Math.round(
                        ((displayComparePrice - displayPrice) / displayComparePrice) * 100,
                      )}
                      %
                    </span>
                  </>
                )}
              </div>

              {hasVariants && (
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  {selectedVariant ? (
                    <>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-1 font-bold",
                          variantStatus === "Available"
                            ? "bg-emerald-100 text-emerald-700"
                            : variantStatus === "Low Stock"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-destructive/10 text-destructive",
                        )}
                      >
                        {variantStatus === "Available"
                          ? `In stock · ${selectedVariant.stockQuantity} available`
                          : variantStatus === "Low Stock"
                            ? `Low stock · only ${selectedVariant.stockQuantity} left`
                            : variantStatus}
                      </span>
                      <span className="font-mono text-muted-foreground">
                        SKU: {selectedVariant.sku}
                      </span>
                    </>
                  ) : (
                    <span className="rounded-full bg-slate-200 px-2.5 py-1 font-bold text-slate-600">
                      Combination unavailable
                    </span>
                  )}
                </div>
              )}

              <div className="mt-4 space-y-4">
                {product.sizes.length > 0 && (
                  <fieldset>
                    <div className="flex items-center justify-between gap-3">
                      <legend className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Select size{" "}
                        <span className="ml-1 font-medium text-muted-foreground">· {size}</span>
                      </legend>
                      {product.sizeLength && (
                        <button
                          type="button"
                          onClick={openSizeGuide}
                          className="text-xs font-semibold text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
                        >
                          Size guide
                        </button>
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {product.sizes.map((option) => (
                        <button
                          key={option}
                          type="button"
                          aria-pressed={size === option}
                          onClick={() => {
                            setSize(option);
                            setAdded(false);
                          }}
                          className={cn(
                            "min-w-12 rounded-lg border px-3.5 py-2.5 text-sm font-semibold transition-colors duration-200",
                            size === option
                              ? "border-primary bg-primary text-white"
                              : "border-border bg-white text-foreground hover:border-primary hover:text-primary",
                          )}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                )}

                {product.colors.length > 0 && (
                  <fieldset>
                    <legend className="text-xs font-bold uppercase tracking-wider text-foreground">
                      Colour{" "}
                      <span className="ml-1 font-medium text-muted-foreground">· {color}</span>
                    </legend>
                    <div className="mt-2 flex flex-wrap gap-3">
                      {product.colors.map((option) => {
                        const selected = color === option;
                        return (
                          <button
                            key={option}
                            type="button"
                            aria-label={option}
                            aria-pressed={selected}
                            title={option}
                            onClick={() => {
                              setColor(option);
                              setActiveImage(0);
                              setAdded(false);
                            }}
                            className={cn(
                              "grid h-9 w-9 place-items-center rounded-full border-2 bg-white transition",
                              selected
                                ? "border-primary ring-2 ring-primary/20 ring-offset-2"
                                : "border-transparent hover:ring-2 hover:ring-border hover:ring-offset-2",
                            )}
                          >
                            <span
                              className="h-6 w-6 rounded-full border border-black/10"
                              style={{ backgroundColor: colorHex(option) }}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                )}
              </div>

              <div className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-2 sm:gap-3">
                <div className="flex h-11 w-[124px] shrink-0 items-center justify-between rounded-lg border border-border bg-[#fafbfc] px-1.5">
                  <span className="text-[9px] font-bold uppercase tracking-wider">Qty</span>
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={qty <= 1}
                    onClick={() => setQty((current) => Math.max(1, current - 1))}
                    className="grid h-7 w-7 place-items-center rounded-md text-foreground transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={maxQuantity}
                    value={qty}
                    aria-label="Quantity"
                    onChange={(event) => {
                      const next = Number(event.target.value);
                      setQty(Math.max(1, Math.min(maxQuantity, Math.floor(next) || 1)));
                    }}
                    className="w-7 bg-transparent text-center text-sm font-bold outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={qty >= maxQuantity}
                    onClick={() => setQty((current) => Math.min(maxQuantity, current + 1))}
                    className="grid h-7 w-7 place-items-center rounded-md text-foreground transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <Button
                  className="h-11 w-full gap-2 rounded-lg bg-[#0866e9] text-sm font-bold uppercase tracking-wide text-white shadow-none transition hover:bg-[#0758c8] hover:shadow-sm"
                  disabled={isUnavailable || isPending}
                  onClick={() => startTransition(addSelectedProduct)}
                >
                  <ShoppingBag className="h-4 w-4" />
                  {isUnavailable
                    ? selectedVariant
                      ? "Out of stock"
                      : "Unavailable"
                    : isPending
                      ? "Adding…"
                      : added
                        ? "Added to cart"
                        : "Add to cart"}
                </Button>
                <Button
                  variant="outline"
                  className="col-span-2 h-11 w-full gap-2 rounded-lg border-[#0866e9] bg-white text-sm font-bold uppercase tracking-wide text-[#0866e9] transition hover:bg-blue-50"
                  disabled={isUnavailable || isPending}
                  onClick={() => {
                    if (isUnavailable) return;
                    addSelectedProduct();
                    router.push("/cart");
                  }}
                >
                  <Zap className="h-4 w-4" />
                  Buy now
                </Button>
              </div>

              {added && (
                <Link
                  href="/cart"
                  className="mt-3 block text-center text-sm font-semibold text-primary transition-colors hover:text-primary-dark"
                >
                  View cart
                </Link>
              )}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 divide-x divide-y divide-border overflow-hidden rounded-2xl border border-border/70 bg-white sm:mt-8 lg:grid-cols-4 lg:divide-y-0">
            <div className="flex items-center gap-3 p-4 sm:p-5">
              <Truck className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="text-xs font-bold text-foreground">Fast delivery</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">Pan-India dispatch</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 sm:p-5">
              <Award className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="text-xs font-bold text-foreground">Premium quality</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Match-grade fabric and reinforced stitching
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 sm:p-5">
              <Palette className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="text-xs font-bold text-foreground">Full customization</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Team colours, logos and names
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 sm:p-5">
              <ShieldCheck className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="text-xs font-bold text-foreground">Fit guarantee</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Size corrections before production
                </p>
              </div>
            </div>
          </div>

          <section id="product-information" className="mt-10 scroll-mt-24 sm:mt-14">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                <TabsList className="h-auto min-w-max justify-start gap-1 rounded-none border-b border-border bg-transparent p-0 text-muted-foreground">
                  <TabsTrigger
                    value="details"
                    className="rounded-none border-b-2 border-transparent px-4 py-3 data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none"
                  >
                    Product details
                  </TabsTrigger>
                  <TabsTrigger
                    value="gallery"
                    className="rounded-none border-b-2 border-transparent px-4 py-3 data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none"
                  >
                    Product gallery
                  </TabsTrigger>
                  <TabsTrigger
                    value="reviews"
                    className="rounded-none border-b-2 border-transparent px-4 py-3 data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none"
                  >
                    Customer reviews
                  </TabsTrigger>
                  <TabsTrigger
                    value="related"
                    className="rounded-none border-b-2 border-transparent px-4 py-3 data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none"
                  >
                    You may also like
                  </TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="details" className="mt-6 rounded-2xl bg-white p-5 sm:p-8">
                <h2 className="font-display text-2xl font-bold">Product details</h2>
                <p className="mt-3 max-w-3xl text-sm leading-7 text-muted-foreground">
                  {product.description}
                </p>
                <dl className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {product.fabric && (
                    <div className="rounded-xl border border-border/70 p-4">
                      <dt className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Fabric
                      </dt>
                      <dd className="mt-2 text-sm font-semibold text-foreground">
                        {product.fabric}
                      </dd>
                    </div>
                  )}
                  {product.sizeLength && (
                    <div id="size-guide" className="rounded-xl border border-border/70 p-4">
                      <dt className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Size information
                      </dt>
                      <dd className="mt-2 text-sm font-semibold text-foreground">
                        {product.sizeLength}
                      </dd>
                    </div>
                  )}
                  {product.sizes.length > 0 && (
                    <div className="rounded-xl border border-border/70 p-4">
                      <dt className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Available sizes
                      </dt>
                      <dd className="mt-2 text-sm font-semibold text-foreground">
                        {product.sizes.join(", ")}
                      </dd>
                    </div>
                  )}
                </dl>
              </TabsContent>

              <TabsContent value="gallery" className="mt-6 rounded-2xl bg-white p-5 sm:p-8">
                <h2 className="font-display text-2xl font-bold">Product gallery</h2>
                {images.length > 0 ? (
                  <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {images.map((image, index) => (
                      <button
                        key={`${image}-${index}`}
                        type="button"
                        onClick={() => {
                          showImage(index);
                          setPreviewOpen(true);
                        }}
                        aria-label={`Open product image ${index + 1}`}
                        className="overflow-hidden rounded-xl border border-border/70 bg-white transition hover:border-primary"
                      >
                        <img
                          src={image}
                          alt={`${product.name}, ${imageLabels[index]?.toLowerCase() ?? `image ${index + 1}`}`}
                          loading="lazy"
                          className="aspect-square w-full object-contain p-2 transition-transform duration-300 hover:scale-105"
                        />
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-muted-foreground">
                    No additional product images are available.
                  </p>
                )}
              </TabsContent>

              <TabsContent value="reviews" className="mt-6 rounded-2xl bg-white p-5 sm:p-8">
                <h2 className="font-display text-2xl font-bold">Customer reviews</h2>
                {product.rating != null && product.reviews != null ? (
                  <div className="mt-5 flex flex-wrap items-center gap-4">
                    <div className="text-4xl font-extrabold">{product.rating.toFixed(1)}</div>
                    <div>
                      <div
                        className="flex items-center gap-1 text-amber-400"
                        aria-label={`${product.rating} out of 5 stars`}
                      >
                        {Array.from({ length: 5 }, (_, index) => (
                          <Star
                            key={index}
                            className={cn(
                              "h-5 w-5",
                              product.rating != null && index < Math.round(product.rating)
                                ? "fill-current"
                                : "text-border",
                            )}
                          />
                        ))}
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Based on {product.reviews} reviews
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-muted-foreground">
                    There are no customer ratings for this product yet.
                  </p>
                )}
                <p className="mt-5 border-t border-border pt-4 text-sm text-muted-foreground">
                  Individual written reviews are not available yet.
                </p>
              </TabsContent>

              <TabsContent value="related" className="mt-6">
                <h2 className="font-display text-2xl font-bold">You may also like</h2>
                {recommendations.length > 0 ? (
                  <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-5">
                    {recommendations.map((item) => (
                      <ProductCard key={item.id} product={item} />
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-muted-foreground">
                    Similar products will appear here as our collection grows.
                  </p>
                )}
              </TabsContent>
            </Tabs>
          </section>
        </div>
      </section>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent
          className={cn(
            productTypography,
            "max-h-[95vh] w-[calc(100%-2rem)] max-w-6xl border-0 bg-black/95 p-3 text-white sm:rounded-2xl sm:p-5",
          )}
        >
          <DialogTitle className="sr-only">{product.name} image preview</DialogTitle>
          <DialogDescription className="sr-only">
            {activeImageLabel}, image {activeImage + 1} of {images.length}
          </DialogDescription>
          {displayedImage && (
            <div className="relative grid min-h-[50vh] place-items-center">
              <img
                src={displayedImage}
                alt={`${product.name}, ${activeImageLabel.toLowerCase()}`}
                className="max-h-[82vh] max-w-full object-contain"
              />
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous product image"
                    onClick={() => showImage(activeImage - 1)}
                    className="absolute left-2 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/25 sm:left-4"
                  >
                    <ChevronLeft className="h-6 w-6" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next product image"
                    onClick={() => showImage(activeImage + 1)}
                    className="absolute right-2 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/25 sm:right-4"
                  >
                    <ChevronRight className="h-6 w-6" />
                  </button>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </SiteLayout>
  );
}
