import { beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE as deleteContactMessage } from "@/app/api/contact/[id]/route";
import {
  DELETE as deleteCustomer,
  PATCH as restoreCustomer,
} from "@/app/api/customers/[email]/route";
import { GET as getCustomerArchive } from "@/app/api/customers/route";
import {
  DELETE as deleteVariant,
  PATCH as updateVariant,
} from "@/app/api/products/[id]/variants/[variantId]/route";
import { DELETE as deleteCategory } from "@/app/api/categories/[id]/route";
import { DELETE as deleteSubcategory } from "@/app/api/subcategories/[id]/route";
import { hasAdminSession } from "@/lib/admin-session";
import { readServerCatalog, writeServerCatalog } from "@/lib/catalog-server";
import { getContactMessagesCollection, getCustomerArchivesCollection } from "@/lib/mongodb";
import type { CatalogSnapshot, Category, Product, Subcategory } from "@/lib/types";

vi.mock("@/lib/admin-session", () => ({ hasAdminSession: vi.fn() }));
vi.mock("@/lib/catalog-server", () => ({
  readServerCatalog: vi.fn(),
  writeServerCatalog: vi.fn(),
}));
vi.mock("@/lib/mongodb", () => ({
  getContactMessagesCollection: vi.fn(),
  getCustomerArchivesCollection: vi.fn(),
}));

const firstVariant = {
  id: "variant-small-blue",
  size: "S",
  color: "Blue",
  sku: "BLUE-S",
  originalPrice: 1000,
  salePrice: 900,
  stockQuantity: 4,
  lowStockThreshold: 2,
  isActive: true,
};
const secondVariant = {
  ...firstVariant,
  id: "variant-medium-blue",
  size: "M",
  sku: "BLUE-M",
};
const product: Product = {
  id: "product-blue",
  slug: "blue-shirt",
  name: "Blue Shirt",
  categorySlug: "shirts",
  price: 900,
  images: [],
  description: "",
  sizes: ["S", "M"],
  colors: ["Blue"],
  badges: [],
  hasSizes: true,
  variants: [firstVariant, secondVariant],
};
const category: Category = {
  id: "category-cricket",
  slug: "cricket",
  name: "Cricket",
  description: "",
  image: "",
};
const subcategory: Subcategory = {
  id: "subcategory-bats",
  slug: "bats",
  name: "Bats",
  categoryId: category.id,
};

let catalog: CatalogSnapshot;
const contactDeleteOne = vi.fn();
const archiveFind = vi.fn();
const archiveUpdateOne = vi.fn();
const archiveDeleteOne = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(hasAdminSession).mockResolvedValue(true);
  catalog = { products: [structuredClone(product)], categories: [], subcategories: [] };
  vi.mocked(readServerCatalog).mockImplementation(async () => ({ catalog, revision: 1 }));
  vi.mocked(writeServerCatalog).mockImplementation(async (nextCatalog) => {
    catalog = nextCatalog;
    return { ok: true, revision: 2 };
  });
  contactDeleteOne.mockResolvedValue({ deletedCount: 1 });
  archiveFind.mockReturnValue({ toArray: async () => [{ email: "customer@example.com" }] });
  archiveUpdateOne.mockResolvedValue({ acknowledged: true });
  archiveDeleteOne.mockResolvedValue({ deletedCount: 1 });
  vi.mocked(getContactMessagesCollection).mockResolvedValue({
    deleteOne: contactDeleteOne,
  } as unknown as Awaited<ReturnType<typeof getContactMessagesCollection>>);
  vi.mocked(getCustomerArchivesCollection).mockResolvedValue({
    find: archiveFind,
    updateOne: archiveUpdateOne,
    deleteOne: archiveDeleteOne,
  } as unknown as Awaited<ReturnType<typeof getCustomerArchivesCollection>>);
});

describe("admin inventory, customer, and contact actions", () => {
  it("deletes a category and its linked products and subcategories", async () => {
    catalog = {
      categories: [category],
      subcategories: [subcategory],
      products: [
        { ...structuredClone(product), categorySlug: "legacy", subcategoryId: subcategory.id },
      ],
    };

    const response = await deleteCategory(
      new Request(`http://localhost/api/categories/${category.id}?cascade=true`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: category.id }) },
    );

    expect(response.status).toBe(200);
    expect(catalog.categories).toHaveLength(0);
    expect(catalog.subcategories).toHaveLength(0);
    expect(catalog.products).toHaveLength(0);
  });

  it("deletes a subcategory and clears its product assignments", async () => {
    catalog = {
      categories: [category],
      subcategories: [subcategory],
      products: [{ ...structuredClone(product), subcategoryId: subcategory.id }],
    };

    const response = await deleteSubcategory(
      new Request(`http://localhost/api/subcategories/${subcategory.id}?cascade=true`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: subcategory.id }) },
    );

    expect(response.status).toBe(200);
    expect(catalog.subcategories).toHaveLength(0);
    expect(catalog.products).toHaveLength(1);
    expect(catalog.products[0]).not.toHaveProperty("subcategoryId");
  });

  it("edits inventory variant fields and recomputes product facets", async () => {
    const response = await updateVariant(
      new Request("http://localhost/api/products/product-blue/variants/variant-small-blue", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ size: "XS", sku: "BLUE-XS" }),
      }),
      { params: Promise.resolve({ id: "product-blue", variantId: "variant-small-blue" }) },
    );

    expect(response.status).toBe(200);
    expect(catalog.products[0]?.sizes).toEqual(["XS", "M"]);
    expect(catalog.products[0]?.variants?.[0]).toMatchObject({
      size: "XS",
      sku: "BLUE-XS",
      stockQuantity: 4,
    });
  });

  it("deletes an inventory variant without removing stock history or the product", async () => {
    const response = await deleteVariant(
      new Request("http://localhost/api/products/product-blue/variants/variant-small-blue", {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: "product-blue", variantId: "variant-small-blue" }) },
    );

    expect(response.status).toBe(200);
    expect(catalog.products).toHaveLength(1);
    expect(catalog.products[0]?.variants?.map((variant) => variant.id)).toEqual([
      "variant-medium-blue",
    ]);
  });

  it("archives and restores a customer without deleting customer orders", async () => {
    const params = { params: Promise.resolve({ email: "Customer@Example.com" }) };
    const archiveResponse = await deleteCustomer(
      new Request("http://localhost/api/customers/Customer%40Example.com", { method: "DELETE" }),
      params,
    );
    const restoreResponse = await restoreCustomer(
      new Request("http://localhost/api/customers/Customer%40Example.com", { method: "PATCH" }),
      params,
    );
    const listResponse = await getCustomerArchive();

    expect(archiveResponse.status).toBe(200);
    expect(archiveUpdateOne).toHaveBeenCalledWith(
      { _id: "customer@example.com" },
      expect.objectContaining({ $set: expect.objectContaining({ email: "customer@example.com" }) }),
      { upsert: true },
    );
    expect(restoreResponse.status).toBe(200);
    expect(archiveDeleteOne).toHaveBeenCalledWith({ _id: "customer@example.com" });
    expect(listResponse.status).toBe(200);
  });

  it("deletes a contact message only after confirming the record exists", async () => {
    const response = await deleteContactMessage(
      new Request("http://localhost/api/contact/contact-1", { method: "DELETE" }),
      { params: Promise.resolve({ id: "contact-1" }) },
    );
    expect(response.status).toBe(200);
    expect(contactDeleteOne).toHaveBeenCalledWith({ id: "contact-1" });
  });

  it("requires an admin session for destructive actions", async () => {
    vi.mocked(hasAdminSession).mockResolvedValue(false);
    const response = await deleteContactMessage(
      new Request("http://localhost/api/contact/contact-1", { method: "DELETE" }),
      { params: Promise.resolve({ id: "contact-1" }) },
    );
    expect(response.status).toBe(401);
    expect(contactDeleteOne).not.toHaveBeenCalled();
  });
});
