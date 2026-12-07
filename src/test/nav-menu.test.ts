import { describe, expect, it } from "vitest";
import { NAV_SECTIONS } from "@/lib/nav-menu";

describe("Navbar mega-menu sections", () => {
  it("omits Kit Builder and Sale from the navbar", () => {
    expect(NAV_SECTIONS.map((s) => s.label)).toEqual([
      "Kids",
      "Sports",
      "Categories",
      "About Us",
      "Clients",
      "Certificates",
      "Catalogues PDF",
    ]);
    expect(
      NAV_SECTIONS.some((section) => section.label === "Kit Builder" || section.label === "Sale"),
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

  it("includes every Sports menu column and item", () => {
    const sports = NAV_SECTIONS.find((s) => s.id === "sports");
    expect(
      sports?.columns?.map((c) => ({ heading: c.heading, items: c.items.map((i) => i.label) })),
    ).toEqual([
      {
        heading: "CRICKET",
        items: [
          "All Cricket",
          "Helmets",
          "Helmet Accessories",
          "On Field Clothing",
          "Cricket Bags",
          "Athletic Supporters",
          "Cricket Socks",
          "Caps & Hats",
          "Body Armour",
          "Cricket Gloves (professional Range)",
          "Cricket Kit",
          "Cricket Bats (professional Range)",
          "Wicketkeeping (professional Range)",
          "Other Cricket Accessories",
          "Cricket Balls",
          "Cricket Legguard (professional Range)",
        ],
      },
      {
        heading: "HOCKEY",
        items: [
          "All Hockey",
          "Composite Sticks",
          "Wooden Sticks",
          "Goalie Stick",
          "Goalkeeper Kit",
          "Hockey Bags",
          "Face Mask",
          "Gloves",
          "Grips",
          "Balls",
          "Clothing",
        ],
      },
      {
        heading: "PICKLE & PADEL",
        items: [
          "Pickle Bags",
          "Pickle Set",
          "Pickle Balls",
          "Padel Racket",
          "Pickle Racket",
          "Padel Bags",
        ],
      },
    ]);
  });
});
