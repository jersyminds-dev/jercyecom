import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CustomOrder, Order } from "@/lib/types";

const order: Order = {
  id: "JZ-DELETE-ORDER",
  createdAt: "2026-12-01T10:00:00.000Z",
  status: "Pending Confirmation",
  customer: {
    name: "Test Customer",
    email: "customer@example.com",
    phone: "9876543210",
    address: "12 Example Road",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411001",
  },
  items: [],
  subtotal: 0,
  shipping: 0,
  total: 0,
};

const customOrder: CustomOrder = {
  ...order,
  id: "JZC-DELETE-ORDER",
  teamName: "Test Team",
  categorySlug: "football",
  jerseyType: "Football Jersey",
  primaryColor: "Blue",
  secondaryColor: "White",
  logoPlacement: "Front Left Chest",
  members: [],
  totalQty: 0,
  perPiecePrice: 0,
  estimatedTotal: 0,
};

let store: typeof import("@/lib/store");

beforeEach(async () => {
  window.localStorage.clear();
  window.localStorage.setItem("jerzova_orders", JSON.stringify([order]));
  window.localStorage.setItem("jerzova_custom_orders", JSON.stringify([customOrder]));
  vi.resetModules();
  store = await import("@/lib/store");
});

afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("admin order deletion", () => {
  it("keeps orders when the server rejects deletion and reports its error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ error: "Delete failed." }, { status: 503 })),
    );

    await expect(store.deleteOrder(order.id)).rejects.toThrow("Delete failed.");
    await expect(store.deleteCustomOrder(customOrder.id)).rejects.toThrow("Delete failed.");

    expect(JSON.parse(window.localStorage.getItem("jerzova_orders") ?? "[]")).toEqual([order]);
    expect(JSON.parse(window.localStorage.getItem("jerzova_custom_orders") ?? "[]")).toEqual([
      customOrder,
    ]);
  });

  it("removes orders locally only after the server confirms deletion", async () => {
    const fetchMock = vi.fn(async () => Response.json({ deleted: true }));
    vi.stubGlobal("fetch", fetchMock);

    await store.deleteOrder(order.id);
    await store.deleteCustomOrder(customOrder.id);

    expect(fetchMock).toHaveBeenNthCalledWith(1, `/api/orders/${order.id}`, {
      method: "DELETE",
    });
    expect(fetchMock).toHaveBeenNthCalledWith(2, `/api/custom-orders/${customOrder.id}`, {
      method: "DELETE",
    });
    expect(JSON.parse(window.localStorage.getItem("jerzova_orders") ?? "[]")).toEqual([]);
    expect(JSON.parse(window.localStorage.getItem("jerzova_custom_orders") ?? "[]")).toEqual([]);
  });
});
