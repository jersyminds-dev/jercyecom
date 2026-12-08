import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addToCart, clearCart, getCartCount, placeOrderWithInventory } from "@/lib/store";
import type { CartItem, Order } from "@/lib/types";

const customer = {
  name: "Test Customer",
  email: "customer@example.com",
  phone: "9876543210",
  address: "12 Example Road",
  city: "Pune",
  state: "Maharashtra",
  pincode: "411001",
};

const savedOrder: Order = {
  id: "JZ-SERVER-ORDER",
  createdAt: "2026-12-08T06:00:00.000Z",
  status: "Pending Confirmation",
  customer,
  items: [
    {
      productId: "jersey-1",
      variantId: "variant-1",
      sku: "JER-RED-M",
      name: "Cricket Jersey",
      image: "/jersey.png",
      price: 2500,
      originalPrice: 3000,
      size: "M",
      color: "Red",
      qty: 2,
    },
  ],
  subtotal: 5000,
  originalSubtotal: 6000,
  discount: 1000,
  shipping: 99,
  total: 5099,
};

function getSavedCartCount(): number {
  const items = JSON.parse(window.localStorage.getItem("jerzova_cart") ?? "[]") as CartItem[];
  return getCartCount(items);
}

describe("enquiry order submission", () => {
  beforeEach(() => {
    clearCart();
    addToCart("jersey-1", "M", "Red", 2, "variant-1", "JER-RED-M");
  });

  afterEach(() => {
    clearCart();
    vi.unstubAllGlobals();
  });

  it("uses the saved backend order and only clears the cart after confirmation", async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      Response.json({ order: savedOrder }, { status: 201 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(placeOrderWithInventory(customer)).resolves.toEqual(savedOrder);

    const request = fetchMock.mock.calls[0]![1];
    expect(JSON.parse(String(request?.body))).toEqual({
      customer,
      items: [
        {
          productId: "jersey-1",
          size: "M",
          color: "Red",
          qty: 2,
          variantId: "variant-1",
          sku: "JER-RED-M",
        },
      ],
    });
    expect(getSavedCartCount()).toBe(0);
  });

  it("keeps the cart when the order service rejects the submission", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ error: "Insufficient stock." }, { status: 409 })),
    );

    await expect(placeOrderWithInventory(customer)).rejects.toThrow("Insufficient stock.");
    expect(getSavedCartCount()).toBe(2);
  });

  it("does not report success when the service omits its saved order", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({}, { status: 201 })),
    );

    await expect(placeOrderWithInventory(customer)).rejects.toThrow(
      "The order service did not confirm that your order was saved.",
    );
    expect(getSavedCartCount()).toBe(2);
  });
});
