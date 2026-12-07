"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { SiteLayout } from "@/components/site/site-layout";
import { Button } from "@/components/ui/button";
import {
  clearCart,
  formatINR,
  getCartTotal,
  placeOrderWithInventory,
  removeFromCart,
  setCartQty,
  SHIPPING_FLAT,
  useStore,
} from "@/lib/store";

export default function CartPage() {
  const { cart, products, settings } = useStore();
  const [confirmation, setConfirmation] = useState<string>();
  const [checkoutError, setCheckoutError] = useState("");
  const [placing, setPlacing] = useState(false);
  const total = getCartTotal(products, cart);
  const shipping =
    total === 0 || (settings.freeShippingAbove > 0 && total >= settings.freeShippingAbove)
      ? 0
      : SHIPPING_FLAT;

    async function checkout(event: FormEvent<HTMLFormElement>) {
      event.preventDefault();
      setCheckoutError("");
      setPlacing(true);
      const form = new FormData(event.currentTarget);
      try {
        const order = await placeOrderWithInventory(
          {
            name: String(form.get("name")),
            email: String(form.get("email")),
            phone: String(form.get("phone")),
            address: String(form.get("address")),
            city: String(form.get("city")),
            state: String(form.get("state")),
            pincode: String(form.get("pincode")),
          },
          products,
        );
        setConfirmation(order.id);
      } catch (err) {
        setCheckoutError(err instanceof Error ? err.message : "Could not place order.");
      } finally {
        setPlacing(false);
      }
    }

    return (
      <SiteLayout>
        <div className="container-page py-10">
          <h1 className="font-display text-4xl font-extrabold">Your Cart</h1>
          {confirmation ? (
            <div className="mt-8 rounded-xl border border-primary/30 bg-card p-8">
              <h2 className="font-display text-2xl font-bold">Order placed</h2>
              <p className="mt-2 text-muted-foreground">
                Your order number is {confirmation}. Online payment is unavailable, so no payment was collected.
              </p>
              <Button asChild className="mt-5">
                <Link href="/shop">Continue shopping</Link>
              </Button>
            </div>
          ) : cart.length === 0 ? (
            <div className="mt-8 rounded-xl border border-dashed border-border py-16 text-center">
              <p className="text-muted-foreground">Your cart is empty.</p>
              <Button asChild className="mt-5">
                <Link href="/shop">Browse sportswear</Link>
              </Button>
            </div>
          ) : (
            <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
              <div className="space-y-4">
                <div className="flex justify-end">
                  <button
                    type="button"
                    className="text-sm font-semibold text-primary hover:underline"
                    onClick={clearCart}
                  >
                    Clear cart
                  </button>
                </div>
                {cart.map((item) => {
                  const product = products.find((entry) => entry.id === item.productId);
                  if (!product) return null;
                  return (
                    <article
                      key={`${item.productId}-${item.size}-${item.color}`}
                      className="flex gap-4 rounded-xl border border-border bg-card p-4"
                    >
                      <img
                        src={product.images[0]}
                        alt=""
                        className="h-24 w-24 rounded-md object-cover"
                      />
                      <div className="flex flex-1 flex-wrap items-center justify-between gap-3">
                        <div>
                          <h2 className="font-bold">{product.name}</h2>
                          <p className="text-sm text-muted-foreground">
                            {item.color} / {item.size}
                          </p>
                          <p className="mt-1 font-semibold">{formatINR(product.price)}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            aria-label={`Decrease ${product.name} quantity`}
                            disabled={item.qty <= 1}
                            onClick={() =>
                              setCartQty(item.productId, item.size, item.color, item.qty - 1)
                            }
                            className="grid h-9 w-9 place-items-center rounded border border-border disabled:opacity-40"
                          >
                            −
                          </button>
                          <input
                            aria-label={`Quantity for ${product.name}`}
                            type="number"
                            min="1"
                            value={item.qty}
                            onChange={(event) =>
                              setCartQty(
                                item.productId,
                                item.size,
                                item.color,
                                Math.max(1, Number(event.target.value) || 1),
                              )
                            }
                            className="field w-20"
                          />
                          <button
                            type="button"
                            aria-label={`Increase ${product.name} quantity`}
                            onClick={() =>
                              setCartQty(item.productId, item.size, item.color, item.qty + 1)
                            }
                            className="grid h-9 w-9 place-items-center rounded border border-border"
                          >
                            +
                          </button>
                          <button
                            className="text-sm text-primary"
                            onClick={() => removeFromCart(item.productId, item.size, item.color)}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
              <form
                onSubmit={checkout}
                className="space-y-4 rounded-xl border border-border bg-card p-5"
              >
                <h2 className="font-display text-2xl font-bold">Checkout</h2>
                <p className="flex justify-between font-semibold">
                  <span>Subtotal</span>
                  <span>{formatINR(total)}</span>
                </p>
                <p className="flex justify-between text-sm text-muted-foreground">
                  <span>Shipping</span>
                  <span>{shipping === 0 ? "Free" : formatINR(shipping)}</span>
                </p>
                <p className="flex justify-between border-t border-border pt-3 font-bold">
                  <span>Total</span>
                  <span>{formatINR(total + shipping)}</span>
                </p>
                <label className="label-text">
                  Name
                  <input name="name" required autoComplete="name" className="field mt-1" />
                </label>
                <label className="label-text">
                  Email
                  <input
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    className="field mt-1"
                  />
                </label>
                <label className="label-text">
                  Phone
                  <input name="phone" type="tel" required autoComplete="tel" className="field mt-1" />
                </label>
                <label className="label-text">
                  Address
                  <input
                    name="address"
                    required
                    autoComplete="street-address"
                    className="field mt-1"
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="label-text">
                    City
                    <input
                      name="city"
                      required
                      autoComplete="address-level2"
                      className="field mt-1"
                    />
                  </label>
                  <label className="label-text">
                    State
                    <input
                      name="state"
                      required
                      autoComplete="address-level1"
                      className="field mt-1"
                    />
                  </label>
                </div>
                <label className="label-text">
                  Pincode
                  <input name="pincode" required autoComplete="postal-code" className="field mt-1" />
                </label>
                {checkoutError && (
                  <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">
                    {checkoutError}
                  </p>
                )}
                <Button className="w-full" disabled={placing}>
                  {placing ? "Placing order…" : "Place order"}
                </Button>
              </form>
            </div>
          )}
        </div>
      </SiteLayout>
    );
  }
