"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Heart,
  Info,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { SiteLayout } from "@/components/site/site-layout";
import { findProductVariant } from "@/lib/inventory";
import { colorHex } from "@/lib/defaults";
import type { Order } from "@/lib/types";
import {
  clearCart,
  formatINR,
  getCartCount,
  getCartTotal,
  placeOrderWithInventory,
  removeFromCart,
  setCartQty,
  SHIPPING_FLAT,
  toggleWishlist,
  useStore,
} from "@/lib/store";
import { cn } from "@/lib/utils";
import styles from "./cart-typography.module.css";

const cartTypography = cn(styles["scope"]);

function formatProductName(name: string) {
  return name
    .trim()
    .toLowerCase()
    .replace(/(^|[\s/-])([a-z])/g, (_, separator: string, letter: string) => {
      return `${separator}${letter.toUpperCase()}`;
    });
}

export default function CartPage() {
  const { cart, products, settings, wishlist } = useStore();
  const [confirmation, setConfirmation] = useState<Order | null>(null);
  const [checkoutError, setCheckoutError] = useState("");
  const [placing, setPlacing] = useState(false);

  const lines = cart.map((item) => {
    const product = products.find((entry) => entry.id === item.productId);
    const variant = product
      ? findProductVariant(product, item.size, item.color, item.variantId)
      : undefined;
    const hasVariants = Boolean(product?.variants?.length);
    const unitPrice = variant?.salePrice ?? product?.price ?? 0;
    const originalPrice = Math.max(
      unitPrice,
      variant?.originalPrice ?? product?.comparePrice ?? unitPrice,
    );
    const colorImage = product
      ? Object.entries(product.colorImages ?? {}).find(
          ([name]) => name.trim().toLowerCase() === item.color.trim().toLowerCase(),
        )?.[1]
      : undefined;
    const maxQuantity = variant ? Math.max(0, variant.stockQuantity) : product?.totalStock;
    const unavailable =
      !product ||
      (hasVariants
        ? !variant || !variant.isActive || variant.stockQuantity < item.qty
        : maxQuantity !== undefined && maxQuantity < item.qty);

    return {
      item,
      product,
      variant,
      hasVariants,
      unitPrice,
      originalPrice,
      image: colorImage || product?.images.find(Boolean) || "",
      maxQuantity,
      unavailable,
    };
  });

  const subtotal = getCartTotal(products, cart);
  const originalSubtotal = lines.reduce((sum, line) => sum + line.originalPrice * line.item.qty, 0);
  const discount = Math.max(0, originalSubtotal - subtotal);
  const shipping =
    subtotal === 0 || (settings.freeShippingAbove > 0 && subtotal >= settings.freeShippingAbove)
      ? 0
      : SHIPPING_FLAT;
  const total = subtotal + shipping;
  const hasUnavailableItems = lines.some((line) => line.unavailable);
  const itemCount = getCartCount(cart);

  async function checkout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCheckoutError("");

    if (cart.length === 0 || hasUnavailableItems) {
      setCheckoutError(
        "Please remove unavailable items or adjust quantities to match current stock before placing your order.",
      );
      return;
    }

    setPlacing(true);
    const form = new FormData(event.currentTarget);
    try {
      const order = await placeOrderWithInventory({
        name: String(form.get("name")),
        email: String(form.get("email")),
        phone: String(form.get("phone")),
        address: String(form.get("address")),
        city: String(form.get("city")),
        state: String(form.get("state")),
        pincode: String(form.get("pincode")),
      });
      setConfirmation(order);
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : "Could not place order.");
    } finally {
      setPlacing(false);
    }
  }

  const continueToCheckout = () => {
    document.getElementById("delivery-information")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <SiteLayout className={cartTypography}>
      <div className="min-h-[65vh] bg-[#f7f8fa] py-8 sm:py-10 lg:py-12">
        <div className="container-page">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-5 sm:mb-9">
            <div>
              <nav
                aria-label="Breadcrumb"
                className="mb-3 flex items-center gap-2 text-sm text-muted-foreground"
              >
                <Link href="/" className="transition-colors hover:text-primary">
                  Home
                </Link>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
                <span className="font-medium text-foreground">Shopping Cart</span>
              </nav>
              <p className="mb-1 text-xs font-bold uppercase tracking-[0.18em] text-primary">
                JERSEYMINDS STORE
              </p>
              <h1 className="font-display text-4xl font-extrabold leading-none sm:text-5xl">
                {confirmation ? "Order submitted successfully!" : "Your cart"}
              </h1>
              {!confirmation && cart.length > 0 && (
                <p className="mt-2 text-sm text-muted-foreground">
                  {itemCount} {itemCount === 1 ? "item" : "items"} ready for your next match.
                </p>
              )}
            </div>
            {!confirmation && cart.length > 0 && (
              <div className="flex items-center gap-4">
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-foreground transition-colors hover:text-primary"
                >
                  Continue shopping
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={clearCart}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Clear cart
                </button>
              </div>
            )}
          </div>

          {confirmation ? (
            <section
              aria-live="polite"
              className="mx-auto max-w-2xl rounded-2xl border border-emerald-200 bg-white p-7 text-center shadow-sm sm:p-10"
            >
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
              </span>
              <p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-primary">
                ORDER ID: {confirmation.id}
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">
                Order submitted successfully!
              </h2>
              <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-muted-foreground">
                We have received your order details. Our team will contact you directly to confirm
                your order, product availability and delivery arrangements.
              </p>
              <span className="mt-5 inline-flex rounded-full bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800">
                Status: {confirmation.status}
              </span>
              <div className="mt-7 rounded-xl border border-border p-4 text-left sm:p-5">
                <h3 className="cart-section-heading">Order details</h3>
                <ul className="mt-3 space-y-3">
                  {confirmation.items.map((item, index) => (
                    <li
                      key={`${item.productId}-${item.variantId ?? index}`}
                      className="flex items-start justify-between gap-4 text-sm"
                    >
                      <span>
                        {item.qty} × {formatProductName(item.name)} · {item.color} / {item.size}
                        {item.sku && (
                          <span className="block text-xs text-muted-foreground">
                            SKU: {item.sku}
                          </span>
                        )}
                      </span>
                      <span className="price shrink-0">
                        {formatINR(item.price * item.qty)}
                      </span>
                    </li>
                  ))}
                </ul>
                <dl className="mt-4 space-y-2 border-t border-border pt-3 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Subtotal</dt>
                    <dd className="price">
                      {formatINR(confirmation.originalSubtotal ?? confirmation.subtotal)}
                    </dd>
                  </div>
                  {(confirmation.discount ?? 0) > 0 && (
                    <div className="flex justify-between gap-4 text-emerald-700">
                      <dt>Product discount</dt>
                      <dd className="price">−{formatINR(confirmation.discount ?? 0)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">Shipping</dt>
                    <dd className="price">
                      {confirmation.shipping === 0 ? "Free" : formatINR(confirmation.shipping)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 border-t border-border pt-2 font-bold">
                    <dt>Estimated order total</dt>
                    <dd className="price-featured">{formatINR(confirmation.total)}</dd>
                  </div>
                </dl>
              </div>
              <div className="mt-4 rounded-xl bg-[#f7f8fa] p-4 text-left text-sm">
                <h3 className="cart-section-heading">Delivery details</h3>
                <p className="mt-2 font-semibold">{confirmation.customer.name}</p>
                <p className="mt-1 text-muted-foreground">
                  {confirmation.customer.email} · {confirmation.customer.phone}
                </p>
                <p className="mt-1 text-muted-foreground">
                  {confirmation.customer.address}, {confirmation.customer.city},{" "}
                  {confirmation.customer.state} {confirmation.customer.pincode}
                </p>
              </div>
              <Button asChild size="lg" className="mt-7">
                <Link href="/shop">Continue shopping</Link>
              </Button>
            </section>
          ) : cart.length === 0 ? (
            <section className="mx-auto max-w-2xl rounded-2xl border border-border/80 bg-white px-6 py-14 text-center shadow-sm sm:py-20">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-blue-50 text-primary">
                <ShoppingBag className="h-8 w-8" aria-hidden="true" />
              </span>
              <h2 className="mt-5 font-display text-3xl font-bold sm:text-4xl">
                Your cart is empty
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                Find your next game-day essential and add it to your kit.
              </p>
              <Button asChild size="lg" className="mt-7">
                <Link href="/shop">
                  Continue shopping
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </section>
          ) : (
            <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
              <div className="contents min-w-0 lg:order-1 lg:flex lg:flex-col lg:gap-6">
                <section aria-label="Cart items" className="order-1 min-w-0 space-y-4">
                  {lines.map(
                    ({
                      item,
                      product,
                      variant,
                      hasVariants,
                      unitPrice,
                      originalPrice,
                      image,
                      maxQuantity,
                      unavailable,
                    }) => {
                      const isWishlisted = product ? wishlist.includes(product.id) : false;
                      const canIncrease = maxQuantity === undefined || item.qty < maxQuantity;

                      return (
                        <article
                          key={`${item.productId}-${item.size}-${item.color}`}
                          className="grid min-w-0 grid-cols-[92px_minmax(0,1fr)] gap-4 rounded-2xl border border-border/80 bg-white p-3.5 shadow-sm transition-shadow hover:shadow-md sm:grid-cols-[132px_minmax(0,1fr)] sm:gap-5 sm:p-5"
                        >
                          <div className="grid aspect-square place-items-center overflow-hidden rounded-xl bg-[#f3f5f8]">
                            {image ? (
                              <img
                                src={image}
                                alt={`${formatProductName(product?.name ?? "Product")}${item.color ? ` in ${item.color}` : ""}`}
                                loading="lazy"
                                className="h-full w-full object-contain p-1.5"
                              />
                            ) : (
                              <ShoppingBag
                                className="h-8 w-8 text-muted-foreground"
                                aria-hidden="true"
                              />
                            )}
                          </div>

                          <div className="flex min-w-0 flex-col justify-between gap-4">
                            <div>
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <h2 className="cart-product-name">
                                    {formatProductName(product?.name ?? "Unavailable product")}
                                  </h2>
                                  {product && (
                                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                                      {item.color && (
                                        <span className="inline-flex items-center gap-1.5">
                                          <span
                                            className="h-3 w-3 rounded-full border border-black/15"
                                            style={{ backgroundColor: colorHex(item.color) }}
                                          />
                                          {item.color}
                                        </span>
                                      )}
                                      {item.size && <span>Size {item.size}</span>}
                                    </div>
                                  )}
                                  {(variant?.sku || item.sku || product?.sku) && (
                                    <p className="mt-1.5 text-xs text-muted-foreground">
                                      SKU: {variant?.sku ?? item.sku ?? product?.sku}
                                    </p>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  aria-label={`Remove ${formatProductName(product?.name ?? "item")} from cart`}
                                  onClick={() =>
                                    removeFromCart(item.productId, item.size, item.color)
                                  }
                                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-red-50 hover:text-destructive"
                                >
                                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                                </button>
                              </div>

                              {unavailable && (
                                <p
                                  role="status"
                                  className="mt-2 text-xs font-semibold text-destructive"
                                >
                                  {!product
                                    ? "This product is no longer available. Remove it to continue."
                                    : hasVariants && !variant
                                      ? "This size and colour combination is no longer available."
                                      : variant && variant.stockQuantity < item.qty
                                        ? `Only ${variant.stockQuantity} available. Reduce the quantity to continue.`
                                        : "This item is currently unavailable."}
                                </p>
                              )}
                            </div>

                            <div className="flex flex-wrap items-end justify-between gap-3">
                              <div>
                                <p className="text-xs text-muted-foreground">Unit price</p>
                                <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
                                  <span className="price-featured text-foreground">
                                    {formatINR(unitPrice)}
                                  </span>
                                  {originalPrice > unitPrice && (
                                    <span className="text-sm text-muted-foreground line-through">
                                      {formatINR(originalPrice)}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-1 text-xs text-muted-foreground">
                                  Item total{" "}
                                  <span className="price text-foreground">
                                    {formatINR(unitPrice * item.qty)}
                                  </span>
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <div
                                  className="inline-flex h-10 items-center rounded-lg border border-border bg-[#fafbfc]"
                                  aria-label={`Quantity controls for ${formatProductName(product?.name ?? "item")}`}
                                >
                                  <button
                                    type="button"
                                    aria-label={`Decrease ${formatProductName(product?.name ?? "item")} quantity`}
                                    disabled={item.qty <= 1}
                                    onClick={() =>
                                      setCartQty(
                                        item.productId,
                                        item.size,
                                        item.color,
                                        item.qty - 1,
                                      )
                                    }
                                    className="grid h-9 w-9 place-items-center rounded-l-lg transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                                  >
                                    <Minus className="h-4 w-4" aria-hidden="true" />
                                  </button>
                                  <input
                                    aria-label={`Quantity for ${formatProductName(product?.name ?? "item")}`}
                                    type="number"
                                    min={1}
                                    max={maxQuantity}
                                    value={item.qty}
                                    disabled={maxQuantity === 0}
                                    onChange={(event) => {
                                      const next = Math.floor(Number(event.target.value));
                                      if (!Number.isFinite(next) || next < 1) return;
                                      setCartQty(
                                        item.productId,
                                        item.size,
                                        item.color,
                                        Math.min(next, maxQuantity ?? next),
                                      );
                                    }}
                                    className="h-9 w-10 border-x border-border bg-transparent text-center text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                                  />
                                  <button
                                    type="button"
                                    aria-label={`Increase ${formatProductName(product?.name ?? "item")} quantity`}
                                    disabled={!canIncrease || unavailable}
                                    onClick={() =>
                                      setCartQty(
                                        item.productId,
                                        item.size,
                                        item.color,
                                        Math.min(item.qty + 1, maxQuantity ?? item.qty + 1),
                                      )
                                    }
                                    className="grid h-9 w-9 place-items-center rounded-r-lg transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                                  >
                                    <Plus className="h-4 w-4" aria-hidden="true" />
                                  </button>
                                </div>

                                {product && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (!isWishlisted) toggleWishlist(product.id);
                                      removeFromCart(item.productId, item.size, item.color);
                                    }}
                                    className="inline-flex h-10 items-center gap-1.5 px-1 text-xs font-semibold text-muted-foreground transition-colors hover:text-primary"
                                  >
                                    <Heart
                                      className={cn("h-4 w-4", isWishlisted && "fill-current")}
                                      aria-hidden="true"
                                    />
                                    Save for later
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    },
                  )}
                </section>
                <section
                  id="delivery-information"
                  className="order-3 min-w-0 scroll-mt-24 rounded-2xl border border-border/80 bg-white p-5 shadow-sm sm:p-7 lg:order-2"
                >
                  <div className="mb-6 flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-primary">
                      <MapPin className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-medium text-primary">
                        Almost there
                      </p>
                      <h2 className="mt-0.5 font-display text-2xl font-bold sm:text-3xl">
                        Your contact &amp; delivery details
                      </h2>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Add your details so we can record your order.
                      </p>
                    </div>
                  </div>

                  <form id="checkout-form" onSubmit={checkout} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block text-sm font-semibold text-foreground">
                        Full name <span className="text-primary">*</span>
                        <input
                          name="name"
                          required
                          minLength={2}
                          autoComplete="name"
                          placeholder="Your full name"
                          className="mt-1.5 h-11 w-full rounded-lg border border-border bg-white px-3.5 text-sm font-normal outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-4 focus:ring-primary/10"
                        />
                      </label>
                      <label className="block text-sm font-semibold text-foreground">
                        Email address <span className="text-primary">*</span>
                        <input
                          name="email"
                          type="email"
                          required
                          autoComplete="email"
                          placeholder="you@example.com"
                          className="mt-1.5 h-11 w-full rounded-lg border border-border bg-white px-3.5 text-sm font-normal outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-4 focus:ring-primary/10"
                        />
                      </label>
                      <label className="block text-sm font-semibold text-foreground">
                        Phone number <span className="text-primary">*</span>
                        <input
                          name="phone"
                          type="tel"
                          required
                          inputMode="tel"
                          autoComplete="tel"
                          pattern="(?:\+91)?[6-9][0-9]{9}"
                          title="Enter a valid 10-digit Indian mobile number, with optional +91 prefix."
                          placeholder="9876543210 or +919876543210"
                          className="mt-1.5 h-11 w-full rounded-lg border border-border bg-white px-3.5 text-sm font-normal outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-4 focus:ring-primary/10"
                        />
                      </label>
                      <label className="block text-sm font-semibold text-foreground">
                        PIN code <span className="text-primary">*</span>
                        <input
                          name="pincode"
                          required
                          inputMode="numeric"
                          autoComplete="postal-code"
                          pattern="[1-9][0-9]{5}"
                          maxLength={6}
                          title="Enter a valid 6-digit PIN code."
                          placeholder="6-digit PIN code"
                          className="mt-1.5 h-11 w-full rounded-lg border border-border bg-white px-3.5 text-sm font-normal outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-4 focus:ring-primary/10"
                        />
                      </label>
                    </div>

                    <label className="block text-sm font-semibold text-foreground">
                      Complete address <span className="text-primary">*</span>
                      <textarea
                        name="address"
                        required
                        minLength={5}
                        autoComplete="street-address"
                        rows={3}
                        placeholder="House / flat, street, area and landmark"
                        className="mt-1.5 w-full resize-y rounded-lg border border-border bg-white px-3.5 py-3 text-sm font-normal outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-4 focus:ring-primary/10"
                      />
                    </label>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block text-sm font-semibold text-foreground">
                        City <span className="text-primary">*</span>
                        <input
                          name="city"
                          required
                          autoComplete="address-level2"
                          placeholder="City"
                          className="mt-1.5 h-11 w-full rounded-lg border border-border bg-white px-3.5 text-sm font-normal outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-4 focus:ring-primary/10"
                        />
                      </label>
                      <label className="block text-sm font-semibold text-foreground">
                        State <span className="text-primary">*</span>
                        <input
                          name="state"
                          required
                          autoComplete="address-level1"
                          placeholder="State"
                          className="mt-1.5 h-11 w-full rounded-lg border border-border bg-white px-3.5 text-sm font-normal outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-4 focus:ring-primary/10"
                        />
                      </label>
                    </div>

                    {checkoutError && (
                      <p
                        role="alert"
                        className="rounded-lg bg-destructive/10 px-3.5 py-3 text-sm font-semibold text-destructive"
                      >
                        {checkoutError}
                      </p>
                    )}

                    <div className="flex items-start gap-2 rounded-lg bg-[#f7f8fa] px-3.5 py-3 text-sm leading-6 text-muted-foreground">
                      <Truck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      Our team will contact you to confirm product availability and delivery
                      arrangements.
                    </div>

                    <Button
                      type="submit"
                      size="lg"
                      className="w-full"
                      disabled={placing || hasUnavailableItems}
                    >
                      {placing ? "Submitting order…" : "SUBMIT ORDER"}
                      {!placing && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                    </Button>
                  </form>
                </section>
              </div>

              <aside className="order-2 min-w-0 self-start lg:order-2 lg:sticky lg:top-6">
                <section className="rounded-2xl border border-border/80 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-center justify-between">
                    <h2 className="cart-section-heading">Order details</h2>
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-primary">
                      {itemCount} {itemCount === 1 ? "item" : "items"}
                    </span>
                  </div>

                  <div className="mt-5 space-y-3 text-sm">
                    <p className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span className="price">{formatINR(originalSubtotal)}</span>
                    </p>
                    {discount > 0 && (
                      <p className="flex justify-between gap-4 text-emerald-700">
                        <span>Product discounts</span>
                        <span className="price">−{formatINR(discount)}</span>
                      </p>
                    )}
                    <p className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Shipping</span>
                      <span className={cn("price", shipping === 0 && "text-emerald-700")}>
                        {shipping === 0 ? "Free" : formatINR(shipping)}
                      </span>
                    </p>
                    <div className="border-t border-border pt-4">
                      <p className="flex items-end justify-between gap-4">
                        <span className="font-semibold">Total</span>
                        <span className="price-featured tracking-tight">
                          {formatINR(total)}
                        </span>
                      </p>
                      <p className="mt-1 text-right text-sm text-muted-foreground">
                        Shipping included where applicable
                      </p>
                    </div>
                  </div>

                  {settings.freeShippingAbove > 0 && subtotal < settings.freeShippingAbove && (
                    <p className="mt-4 rounded-lg bg-blue-50 px-3 py-2 text-sm leading-6 text-blue-800">
                      Add{" "}
                      <span className="price">
                        {formatINR(settings.freeShippingAbove - subtotal)}
                      </span>{" "}
                      more to qualify for free shipping.
                    </p>
                  )}

                  <Button
                    type="button"
                    size="lg"
                    className="mt-5 w-full"
                    disabled={hasUnavailableItems}
                    onClick={continueToCheckout}
                  >
                    Continue to delivery details
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>

                  <p className="mt-4 flex items-start gap-2 border-t border-border pt-4 text-xs leading-5 text-muted-foreground">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    Submit your order details and our team will contact you to confirm the order.
                  </p>
                  <Link
                    href="/contact"
                    className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    Need help with your order?
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </section>
              </aside>
            </div>
          )}
        </div>
      </div>
    </SiteLayout>
  );
}
