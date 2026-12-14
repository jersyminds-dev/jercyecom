import { describe, expect, it } from "vitest";
import { buildCategoryNavColumns, NAV_SECTIONS } from "@/lib/nav-menu";

describe("Navbar mega-menu sections", () => {
  it("omits Sports, Kit Builder, and Sale from the navbar", () => {
    expect(NAV_SECTIONS.map((s) => s.label)).toEqual([
      "Kids",
      "Categories",
      "About Us",
      "Clients",
      "Certificates",
      "Catalogues PDF",
    ]);
    expect(
      NAV_SECTIONS.some(
        (section) =>
          section.label === "Sports" ||
          section.label === "Kit Builder" ||
          section.label === "Sale",
      ),
    ).toBe(false);
  });

  it("places Men and Women under Categories", () => {
    const categories = NAV_SECTIONS.find((section) => section.id === "categories");
    expect(categories?.columns?.map((column) => column.heading)).toEqual([
      "MEN - TRENDING",
      "MEN - CLOTHING",
      "MEN - ACCESSORIES AND EQUIPMENTS",
      "MEN - SHOP BY SPORTS",
      "WOMEN - TRENDING",
      "WOMEN - CLOTHING",
      "WOMEN - ACCESSORIES AND EQUIPMENTS",
      "WOMEN - SHOP BY SPORTS",
    ]);
  });

  it("links About Us to the company story page", () => {
    expect(NAV_SECTIONS.find((section) => section.id === "about-us")).toMatchObject({
      label: "About Us",
      href: "/about-us",
    });
  });

  it("links the Clients section to the client gallery", () => {
    expect(NAV_SECTIONS.find((section) => section.id === "clients")).toMatchObject({
      label: "Clients",
      href: "/clients",
    });
  });

  it("links the Certificates section to the certificates gallery", () => {
    expect(NAV_SECTIONS.find((section) => section.id === "certificates")).toMatchObject({
      label: "Certificates",
      href: "/certificates",
    });
  });

  it("links Catalogues PDF to the catalogue viewer", () => {
    expect(NAV_SECTIONS.find((section) => section.id === "catalogues")).toMatchObject({
      label: "Catalogues PDF",
      href: "/catalogues",
    });
  });

  it("includes every Men menu column and item", () => {
    const men = NAV_SECTIONS.find((s) => s.id === "categories")?.columns?.filter((column) =>
      column.heading.startsWith("MEN - "),
    );
    expect(
      men?.map((column) => ({
        heading: column.heading.replace("MEN - ", ""),
        items: column.items.map((item) => item.label),
      })),
    ).toEqual([
      { heading: "TRENDING", items: ["New Releases", "Best Sellers"] },
      {
        heading: "CLOTHING",
        items: [
          "All Clothing",
          "Tops & T-shirts",
          "Tracksuits",
          "Trousers & Shorts",
          "Jackets & Hoodies",
        ],
      },
      {
        heading: "ACCESSORIES AND EQUIPMENTS",
        items: [
          "All Accessories And Equipments",
          "Compressions",
          "Bags And Backpacks",
          "Socks",
          "Athletic Supporters",
          "Caps & Hats",
        ],
      },
      { heading: "SHOP BY SPORTS", items: ["Cricket", "Hockey"] },
    ]);
  });

  it("includes every Women menu column and item", () => {
    const women = NAV_SECTIONS.find((s) => s.id === "categories")?.columns?.filter((column) =>
      column.heading.startsWith("WOMEN - "),
    );
    expect(
      women?.map((column) => ({
        heading: column.heading.replace("WOMEN - ", ""),
        items: column.items.map((item) => item.label),
      })),
    ).toEqual([
      { heading: "TRENDING", items: ["New Releases", "Best Sellers"] },
      {
        heading: "CLOTHING",
        items: [
          "All Clothing",
          "Tops & T-shirts",
          "Tracksuits",
          "Leggings",
          "Sports Bra",
          "Shorts & Skorts",
        ],
      },
      {
        heading: "ACCESSORIES AND EQUIPMENTS",
        items: ["All Accessories And Equipments", "Bags And Backpacks", "Socks", "Caps & Hats"],
      },
      { heading: "SHOP BY SPORTS", items: ["Cricket", "Hockey"] },
    ]);
  });

  it("includes every Kids menu column and item", () => {
    const kids = NAV_SECTIONS.find((s) => s.id === "kids");
    expect(
      kids?.columns?.map((c) => ({ heading: c.heading, items: c.items.map((i) => i.label) })),
    ).toEqual([
      { heading: "TRENDING", items: ["New Releases"] },
      {
        heading: "ALL PRODUCTS",
        items: ["All Products", "T-shirt", "Accessories And Equipments", "Shorts And Bottoms"],
      },
      { heading: "SHOP BY SPORTS", items: ["Cricket", "Hockey"] },
    ]);
  });

  it("does not include Sports as a top-level navbar section", () => {
    expect(NAV_SECTIONS.find((section) => section.id === "sports")).toBeUndefined();
  });

  it("builds category and subcategory links from active admin catalog entries", () => {
    const columns = buildCategoryNavColumns(
      [
        {
          id: "category-cricket",
          name: "Cricket",
          slug: "cricket",
          description: "",
          image: "",
          displayOrder: 2,
        },
        {
          id: "category-new",
          name: "New Category",
          slug: "new-category",
          description: "",
          image: "",
          displayOrder: 1,
        },
        {
          id: "category-hidden",
          name: "Hidden Category",
          slug: "hidden-category",
          description: "",
          image: "",
          isActive: false,
        },
      ],
      [
        { id: "sub-new", categoryId: "category-new", name: "Custom Subcategory" },
        {
          id: "sub-hidden",
          categoryId: "category-new",
          name: "Inactive Subcategory",
          isActive: false,
        },
        { id: "sub-cricket", categoryId: "category-cricket", name: "Jerseys" },
      ],
    );

    expect(columns).toEqual([
      {
        heading: "NEW CATEGORY",
        items: [
          { label: "All New Category", href: "/new-category" },
          { label: "Custom Subcategory", href: "/new-category/custom-subcategory" },
        ],
      },
      {
        heading: "CRICKET",
        items: [
          { label: "All Cricket", href: "/cricket" },
          { label: "Jerseys", href: "/cricket/jerseys" },
        ],
      },
    ]);
  });
});
