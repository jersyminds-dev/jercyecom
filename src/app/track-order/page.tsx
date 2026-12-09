"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, PackageSearch, Truck } from "lucide-react";
import { Suspense, useMemo, useState, type FormEvent } from "react";
import { BackButton } from "@/components/site/back-button";
import { SiteLayout } from "@/components/site/site-layout";
import { Button } from "@/components/ui/button";
import { formatINR, useStore } from "@/lib/store";
import type { OrderStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const PROGRESS_STEPS: OrderStatus[] = [
  "Pending Confirmation",
  "Confirmed",
  "Processing",
  "Dispatched",
  "Delivered",
];

function getProgressIndex(status: OrderStatus): number {
  const normalized: Record<OrderStatus, OrderStatus> = {
    "Pending Confirmation": "Pending Confirmation",
    Confirmed: "Confirmed",
    Processing: "Processing",
    Dispatched: "Dispatched",
    Delivered: "Delivered",
    Cancelled: "Cancelled",
    New: "Pending Confirmation",
    "In Production": "Processing",
    Shipped: "Dispatched",
    Completed: "Delivered",
  };
  return PROGRESS_STEPS.indexOf(normalized[status]);
}

function TrackOrderContent() {
    const searchParams = useSearchParams();
    const initialId = searchParams.get("id") ?? "";
    const { orders, customOrders } = useStore();
    const [query, setQuery] = useState(initialId);
    const [searched, setSearched] = useState(initialId);

    const match = useMemo(() => {
        const q = searched.trim().toLowerCase();
        if (!q) return null;
        const std = orders.find(
            (o) =>
                o.id.toLowerCase() === q ||
                o.customer.email.toLowerCase() === q ||
                o.customer.phone.toLowerCase() === q,
        );
        if (std) return { kind: "standard" as const, order: std };
        const custom = customOrders.find(
            (o) =>
                o.id.toLowerCase() === q ||
                o.customer.email.toLowerCase() === q ||
                o.customer.phone.toLowerCase() === q,
        );
        if (custom) return { kind: "custom" as const, order: custom };
        return { kind: "none" as const };
    }, [orders, customOrders, searched]);

    function onSubmit(e: FormEvent) {
        e.preventDefault();
        setSearched(query);
    }

    return (
        <div className="container-page py-12">
            <BackButton fallbackHref="/" className="mb-6" />
            <div className="mx-auto max-w-2xl text-center">
                <p className="text-xs font-bold uppercase tracking-[0.25em] text-primary">Order Lookup</p>
                <h1 className="mt-2 font-display text-4xl font-extrabold uppercase sm:text-5xl">
                    Track Your Order
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Enter your Order ID (e.g. from checkout or custom teamwear), email, or phone number.
                </p>

                <form onSubmit={onSubmit} className="mt-6 flex gap-2">
                    <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Order ID, email, or phone…"
                        aria-label="Order ID, email, or phone"
                        className="field flex-1"
                    />
                    <Button type="submit">Track Order</Button>
                </form>
            </div>

            <div className="mx-auto mt-10 max-w-2xl">
                {match?.kind === "none" && (
                    <div className="rounded-xl border border-dashed border-border p-10 text-center">
                        <PackageSearch className="mx-auto h-10 w-10 text-muted-foreground" />
                        <p className="mt-3 font-display text-xl font-bold uppercase">Order not found</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Double-check your Order ID or email address and try again.
                        </p>
                    </div>
                )}

                {match && match.kind !== "none" && (
                    <div className="rounded-xl border border-border bg-card p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
                            <div>
                                <p className="text-xs font-bold uppercase tracking-wider text-primary">
                                    {match.kind === "custom" ? "Custom Teamwear Order" : "Standard Order"}
                                </p>
                                <h2 className="font-sans text-2xl font-bold">{match.order.id}</h2>
                                <p className="text-xs text-muted-foreground">
                                    Placed on {new Date(match.order.createdAt).toLocaleDateString("en-IN")} ·{" "}
                                    {match.order.customer.name}
                                </p>
                            </div>
                            <span
                                className={cn(
                                    "rounded-full px-3 py-1 text-xs font-bold uppercase",
                                    match.order.status === "Cancelled"
                                        ? "bg-destructive/10 text-destructive"
                                        : "bg-primary/10 text-primary",
                                )}
                            >
                                {match.order.status}
                            </span>
                        </div>

                        {match.order.status !== "Cancelled" && (
                            <div className="my-6 grid grid-cols-5 gap-2">
                                {PROGRESS_STEPS.map((step, idx) => {
                                    const activeIdx = getProgressIndex(match.order.status);
                                    const reached = idx <= activeIdx;
                                    return (
                                        <div key={step} className="text-center">
                                            <div
                                                className={cn(
                                                    "mx-auto flex h-8 w-8 items-center justify-center rounded-full border text-xs font-bold",
                                                    reached
                                                        ? "border-primary bg-primary text-primary-foreground"
                                                        : "border-border bg-background text-muted-foreground",
                                                )}
                                            >
                                                {reached ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                                            </div>
                                            <p
                                                className={cn(
                                                    "mt-1.5 text-[11px] font-semibold",
                                                    reached ? "text-foreground" : "text-muted-foreground",
                                                )}
                                            >
                                                {step}
                                            </p>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {match.kind === "standard" ? (
                            <div className="space-y-2 border-t border-border pt-4 text-sm">
                                {match.order.items.map((item) => (
                                    <div
                                        key={`${item.productId}-${item.size}-${item.color}`}
                                        className="flex items-center justify-between"
                                    >
                                        <span>
                                            {item.name} ({item.color} / {item.size}) × {item.qty}
                                        </span>
                                        <span className="price">{formatINR(item.price * item.qty)}</span>
                                    </div>
                                ))}
                                <div className="flex justify-between border-t border-border pt-2 font-bold">
                                    <span>Total</span>
                                    <span>{formatINR(match.order.total)}</span>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-1.5 border-t border-border pt-4 text-sm">
                                <p>
                                    <strong>Team:</strong> {match.order.teamName} ({match.order.jerseyType})
                                </p>
                                <p>
                                    <strong>Quantity:</strong> {match.order.totalQty} pieces
                                </p>
                                <p className="font-bold">
                                    Estimated Total: {formatINR(match.order.estimatedTotal)}
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {(orders.length > 0 || customOrders.length > 0) && !match && (
                    <div className="mt-8 rounded-xl border border-border bg-muted/30 p-5">
                        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                            <Truck className="h-4 w-4 text-primary" />
                            Recent orders (Click to Track)
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                            {orders.slice(0, 3).map((o) => (
                                <button
                                    key={o.id}
                                    type="button"
                                    onClick={() => {
                                        setQuery(o.id);
                                        setSearched(o.id);
                                    }}
                                    className="rounded-md border border-border bg-card px-3 py-1.5 text-xs font-semibold hover:border-primary hover:text-primary"
                                >
                                    {o.id}
                                </button>
                            ))}
                            {customOrders.slice(0, 2).map((o) => (
                                <button
                                    key={o.id}
                                    type="button"
                                    onClick={() => {
                                        setQuery(o.id);
                                        setSearched(o.id);
                                    }}
                                    className="rounded-md border border-border bg-card px-3 py-1.5 text-xs font-semibold hover:border-primary hover:text-primary"
                                >
                                    {o.id}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                <div className="mt-8 text-center">
                    <Button asChild variant="outline">
                        <Link href="/shop">Continue Shopping</Link>
                    </Button>
                </div>
            </div>
        </div>
    );
}

export default function TrackOrderPage() {
    return (
        <SiteLayout>
            <Suspense fallback={<div className="container-page py-16 text-center">Loading…</div>}>
                <TrackOrderContent />
            </Suspense>
        </SiteLayout>
    );
}

