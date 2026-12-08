import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/orders/route";
import { hasAdminSession } from "@/lib/admin-session";
import { readServerCatalog, recordStockMovements, writeServerCatalog } from "@/lib/catalog-server";
import { getOrdersCollection, getSettingsCollection } from "@/lib/mongodb";
import { sendOwnerNotification } from "@/lib/owner-notification";
import type { CatalogSnapshot, Order, Product } from "@/lib/types";

vi.mock("@/lib/catalog-server", () => ({
  readServerCatalog: vi.fn(),
  recordStockMovements: vi.fn(),
  writeServerCatalog: vi.fn(),
}));
vi.mock("@/lib/admin-session", () => ({
  hasAdminSession: vi.fn(),
}));
vi.mock("@/lib/mongodb", () => ({
  getOrdersCollection: vi.fn(),
  getSettingsCollection: vi.fn(),
}));
vi.mock("@/lib/owner-notification", () => ({
  sendOwnerNotification: vi.fn(),
}));

const customer = {
  name: "Test Customer",
  email: "customer@example.com",
  phone: "9876543210",
  address: "12 Example Road",
  city: "Pune",
  state: "Maharashtra",
  pincode: "411001",
};

const product: Product = {
  id: "jersey-1",
  slug: "cricket-jersey",
  name: "Cricket Jersey",
  categorySlug: "cricket",
  price: 1955,
  images: ["/jersey.png"],
  description: "Sports jersey",
  sizes: ["M"],
  colors: ["Red"],
  badges: [],
  variants: [
    {
      id: "variant-1",
      size: "M",
      color: "Red",
      sku: "JER-RED-M",
      originalPrice: 3999,
      salePrice: 2999,
      stockQuantity: 3,
      lowStockThreshold: 1,
      isActive: true,
    },
  ],
};

describe("POST /api/orders", () => {
  let catalog: CatalogSnapshot;
  let revision: number;
  let orders: Map<string, Order>;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(hasAdminSession).mockResolvedValue(true);
    catalog = { products: [structuredClone(product)], categories: [], subcategories: [] };
    revision = 1;
    orders = new Map();

    vi.mocked(readServerCatalog).mockImplementation(async () => ({ catalog, revision }));
    vi.mocked(writeServerCatalog).mockImplementation(async (nextCatalog, expectedRevision) => {
      if (expectedRevision !== revision) return { ok: false, doc: null };
      catalog = nextCatalog;
      revision += 1;
      return { ok: true, revision };
    });
    vi.mocked(recordStockMovements).mockResolvedValue();
    vi.mocked(sendOwnerNotification).mockResolvedValue(true);
    vi.mocked(getOrdersCollection).mockResolvedValue({
      findOne: async ({ id }: { id: string }) => orders.get(id) ?? null,
      insertOne: async (order: Order) => {
        orders.set(order.id, order);
        return { acknowledged: true };
      },
    } as unknown as Awaited<ReturnType<typeof getOrdersCollection>>);
    vi.mocked(getSettingsCollection).mockResolvedValue({
      findOne: async () => ({ freeShippingAbove: 0 }),
    } as unknown as Awaited<ReturnType<typeof getSettingsCollection>>);
  });

  it("keeps customer order details behind the owner session", async () => {
    vi.mocked(hasAdminSession).mockResolvedValue(false);

    const response = await GET();

    expect(response.status).toBe(401);
    expect(getOrdersCollection).not.toHaveBeenCalled();
  });

  it("saves server-priced stock-checked orders as pending and notifies the owner", async () => {
    const response = await POST(
      new Request("http://localhost/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer,
          items: [
            {
              productId: product.id,
              variantId: "variant-1",
              size: "M",
              color: "Red",
              qty: 1,
              price: 1,
              name: "Untrusted product name",
            },
          ],
        }),
      }),
    );

    const body = (await response.json()) as { order: Order; ownerNotified: boolean };
    expect(response.status).toBe(201);
    expect(body.order).toMatchObject({
      status: "Pending Confirmation",
      subtotal: 2999,
      originalSubtotal: 3999,
      discount: 1000,
      shipping: 99,
      total: 3098,
      items: [
        {
          productId: "jersey-1",
          name: "Cricket Jersey",
          sku: "JER-RED-M",
          price: 2999,
          size: "M",
          color: "Red",
          qty: 1,
        },
      ],
    });
    expect(body.order.id).toMatch(/^JZ-/);
    expect(body.ownerNotified).toBe(true);
    expect(orders.get(body.order.id)).toEqual(body.order);
    expect(catalog.products[0]?.variants?.[0]?.stockQuantity).toBe(2);
    expect(sendOwnerNotification).toHaveBeenCalledOnce();
    expect(recordStockMovements).toHaveBeenCalledOnce();
  });

  it("rejects orders with invalid contact details without changing stock", async () => {
    const response = await POST(
      new Request("http://localhost/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: { ...customer, email: "not-an-email" },
          items: [{ productId: product.id, size: "M", color: "Red", qty: 1 }],
        }),
      }),
    );

    expect(response.status).toBe(400);
    expect(orders.size).toBe(0);
    expect(writeServerCatalog).not.toHaveBeenCalled();
  });

  it("rejects insufficient stock without creating an order", async () => {
    catalog.products[0]!.variants![0]!.stockQuantity = 0;
    const response = await POST(
      new Request("http://localhost/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer,
          items: [{ productId: product.id, size: "M", color: "Red", qty: 1 }],
        }),
      }),
    );

    expect(response.status).toBe(409);
    expect(orders.size).toBe(0);
    expect(writeServerCatalog).not.toHaveBeenCalled();
  });
});
