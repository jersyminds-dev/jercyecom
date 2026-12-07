import { describe, expect, it } from "vitest";
import { NAV_SECTIONS } from "@/lib/nav-menu";

describe("Navbar mega-menu sections", () => {
  it("contains the six top-level sections", () => {
    expect(NAV_SECTIONS.map((s) => s.label)).toEqual([
      "Men",
      "Women",
      "Kids",
      "Sports",
      "Kit Builder",
      "Sale",
    ]);
  });

  it("includes every Men menu column and item", () => {
    const men = NAV_SECTIONS.find((s) => s.id === "men");
    expect(
      men?.columns?.map((c) => ({ heading: c.heading, items: c.items.map((i) => i.label) })),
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
    const women = NAV_SECTIONS.find((s) => s.id === "women");
    expect(
      women?.columns?.map((c) => ({ heading: c.heading, items: c.items.map((i) => i.label) })),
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
        items: [
          "All Accessories And Equipments",
          "Bags And Backpacks",
          "Socks",
          "Caps & Hats",
        ],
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
