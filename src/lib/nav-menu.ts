import {
  getActiveCategories,
  getActiveSubcategoriesForCategory,
  getSubcategorySlug,
} from "./category-helpers";
import type { Category, Subcategory } from "./types";

export interface NavMenuLink {
  label: string;
  href: string;
}

export interface NavMenuColumn {
  heading: string;
  items: NavMenuLink[];
}

export interface NavMenuSection {
  id: string;
  label: string;
  href: string;
  audience?: "men" | "women" | "kids";
  sale?: boolean;
  columns?: NavMenuColumn[];
}

export function buildCategoryNavColumns(
  categories: Category[],
  subcategories: Subcategory[],
): NavMenuColumn[] {
  const seenSlugs = new Set<string>();
  return getActiveCategories(categories)
    .filter((category) => {
      if (seenSlugs.has(category.slug)) return false;
      seenSlugs.add(category.slug);
      return true;
    })
    .map((category) => ({
      heading: category.name.toUpperCase(),
      items: [
        { label: `All ${category.name}`, href: `/${category.slug}` },
        ...getActiveSubcategoriesForCategory(subcategories, category.id).map((subcategory) => ({
          label: subcategory.name,
          href: `/${category.slug}/${getSubcategorySlug(subcategory)}`,
        })),
      ],
    }));
}

function shopHref(params: Record<string, string>): string {
  const qs = new URLSearchParams(params).toString();
  return qs ? `/shop?${qs}` : "/shop";
}

const ALL_NAV_SECTIONS: NavMenuSection[] = [
  {
    id: "men",
    label: "Men",
    href: "/shop?audience=men",
    audience: "men",
    columns: [
      {
        heading: "TRENDING",
        items: [
          {
            label: "New Releases",
            href: shopHref({ audience: "men", badge: "new", item: "New Releases" }),
          },
          {
            label: "Best Sellers",
            href: shopHref({ audience: "men", badge: "bestseller", item: "Best Sellers" }),
          },
        ],
      },
      {
        heading: "CLOTHING",
        items: [
          {
            label: "All Clothing",
            href: shopHref({ audience: "men", group: "clothing", item: "All Clothing" }),
          },
          {
            label: "Tops & T-shirts",
            href: shopHref({ audience: "men", category: "tshirts", item: "Tops & T-shirts" }),
          },
          {
            label: "Tracksuits",
            href: shopHref({ audience: "men", category: "tracksuits", item: "Tracksuits" }),
          },
          {
            label: "Trousers & Shorts",
            href: shopHref({ audience: "men", group: "bottoms", item: "Trousers & Shorts" }),
          },
          {
            label: "Jackets & Hoodies",
            href: shopHref({ audience: "men", item: "Jackets & Hoodies" }),
          },
        ],
      },
      {
        heading: "ACCESSORIES AND EQUIPMENTS",
        items: [
          {
            label: "All Accessories And Equipments",
            href: shopHref({
              audience: "men",
              group: "accessories",
              item: "All Accessories And Equipments",
            }),
          },
          {
            label: "Compressions",
            href: shopHref({ audience: "men", group: "accessories", item: "Compressions" }),
          },
          {
            label: "Bags And Backpacks",
            href: shopHref({ audience: "men", group: "accessories", item: "Bags And Backpacks" }),
          },
          {
            label: "Socks",
            href: shopHref({ audience: "men", group: "accessories", item: "Socks" }),
          },
          {
            label: "Athletic Supporters",
            href: shopHref({ audience: "men", group: "accessories", item: "Athletic Supporters" }),
          },
          {
            label: "Caps & Hats",
            href: shopHref({ audience: "men", group: "accessories", item: "Caps & Hats" }),
          },
        ],
      },
      {
        heading: "SHOP BY SPORTS",
        items: [
          {
            label: "Cricket",
            href: shopHref({ audience: "men", category: "cricket", item: "Cricket" }),
          },
          {
            label: "Hockey",
            href: shopHref({ audience: "men", sport: "hockey", item: "Hockey" }),
          },
        ],
      },
    ],
  },
  {
    id: "women",
    label: "Women",
    href: "/shop?audience=women",
    audience: "women",
    columns: [
      {
        heading: "TRENDING",
        items: [
          {
            label: "New Releases",
            href: shopHref({ audience: "women", badge: "new", item: "New Releases" }),
          },
          {
            label: "Best Sellers",
            href: shopHref({ audience: "women", badge: "bestseller", item: "Best Sellers" }),
          },
        ],
      },
      {
        heading: "CLOTHING",
        items: [
          {
            label: "All Clothing",
            href: shopHref({ audience: "women", group: "clothing", item: "All Clothing" }),
          },
          {
            label: "Tops & T-shirts",
            href: shopHref({ audience: "women", category: "tshirts", item: "Tops & T-shirts" }),
          },
          {
            label: "Tracksuits",
            href: shopHref({ audience: "women", category: "tracksuits", item: "Tracksuits" }),
          },
          { label: "Leggings", href: shopHref({ audience: "women", item: "Leggings" }) },
          { label: "Sports Bra", href: shopHref({ audience: "women", item: "Sports Bra" }) },
          {
            label: "Shorts & Skorts",
            href: shopHref({ audience: "women", category: "shorts", item: "Shorts & Skorts" }),
          },
        ],
      },
      {
        heading: "ACCESSORIES AND EQUIPMENTS",
        items: [
          {
            label: "All Accessories And Equipments",
            href: shopHref({
              audience: "women",
              group: "accessories",
              item: "All Accessories And Equipments",
            }),
          },
          {
            label: "Bags And Backpacks",
            href: shopHref({ audience: "women", group: "accessories", item: "Bags And Backpacks" }),
          },
          {
            label: "Socks",
            href: shopHref({ audience: "women", group: "accessories", item: "Socks" }),
          },
          {
            label: "Caps & Hats",
            href: shopHref({ audience: "women", group: "accessories", item: "Caps & Hats" }),
          },
        ],
      },
      {
        heading: "SHOP BY SPORTS",
        items: [
          {
            label: "Cricket",
            href: shopHref({ audience: "women", category: "cricket", item: "Cricket" }),
          },
          {
            label: "Hockey",
            href: shopHref({ audience: "women", sport: "hockey", item: "Hockey" }),
          },
        ],
      },
    ],
  },
  {
    id: "kids",
    label: "Kids",
    href: "/shop?audience=kids",
    audience: "kids",
    columns: [
      {
        heading: "TRENDING",
        items: [
          {
            label: "New Releases",
            href: shopHref({ audience: "kids", badge: "new", item: "New Releases" }),
          },
        ],
      },
      {
        heading: "ALL PRODUCTS",
        items: [
          {
            label: "All Products",
            href: shopHref({ audience: "kids", group: "clothing", item: "All Products" }),
          },
          {
            label: "T-shirt",
            href: shopHref({ audience: "kids", category: "tshirts", item: "T-shirt" }),
          },
          {
            label: "Accessories And Equipments",
            href: shopHref({
              audience: "kids",
              group: "accessories",
              item: "Accessories And Equipments",
            }),
          },
          {
            label: "Shorts And Bottoms",
            href: shopHref({ audience: "kids", group: "bottoms", item: "Shorts And Bottoms" }),
          },
        ],
      },
      {
        heading: "SHOP BY SPORTS",
        items: [
          {
            label: "Cricket",
            href: shopHref({ audience: "kids", category: "cricket", item: "Cricket" }),
          },
          {
            label: "Hockey",
            href: shopHref({ audience: "kids", sport: "hockey", item: "Hockey" }),
          },
        ],
      },
    ],
  },
  {
    id: "sports",
    label: "Sports",
    href: "/shop",
    columns: [
      {
        heading: "CRICKET",
        items: [
          { label: "All Cricket", href: shopHref({ category: "cricket", item: "All Cricket" }) },
          { label: "Helmets", href: shopHref({ sport: "cricket", item: "Helmets" }) },
          {
            label: "Helmet Accessories",
            href: shopHref({ sport: "cricket", item: "Helmet Accessories" }),
          },
          {
            label: "On Field Clothing",
            href: shopHref({ category: "cricket", item: "On Field Clothing" }),
          },
          { label: "Cricket Bags", href: shopHref({ sport: "cricket", item: "Cricket Bags" }) },
          {
            label: "Athletic Supporters",
            href: shopHref({ sport: "cricket", item: "Athletic Supporters" }),
          },
          { label: "Cricket Socks", href: shopHref({ sport: "cricket", item: "Cricket Socks" }) },
          { label: "Caps & Hats", href: shopHref({ sport: "cricket", item: "Caps & Hats" }) },
          { label: "Body Armour", href: shopHref({ sport: "cricket", item: "Body Armour" }) },
          {
            label: "Cricket Gloves (professional Range)",
            href: shopHref({ sport: "cricket", item: "Cricket Gloves (professional Range)" }),
          },
          { label: "Cricket Kit", href: shopHref({ category: "cricket", item: "Cricket Kit" }) },
          {
            label: "Cricket Bats (professional Range)",
            href: shopHref({ sport: "cricket", item: "Cricket Bats (professional Range)" }),
          },
          {
            label: "Wicketkeeping (professional Range)",
            href: shopHref({ sport: "cricket", item: "Wicketkeeping (professional Range)" }),
          },
          {
            label: "Other Cricket Accessories",
            href: shopHref({ sport: "cricket", item: "Other Cricket Accessories" }),
          },
          { label: "Cricket Balls", href: shopHref({ sport: "cricket", item: "Cricket Balls" }) },
          {
            label: "Cricket Legguard (professional Range)",
            href: shopHref({ sport: "cricket", item: "Cricket Legguard (professional Range)" }),
          },
        ],
      },
      {
        heading: "HOCKEY",
        items: [
          { label: "All Hockey", href: shopHref({ sport: "hockey", item: "All Hockey" }) },
          {
            label: "Composite Sticks",
            href: shopHref({ sport: "hockey", item: "Composite Sticks" }),
          },
          { label: "Wooden Sticks", href: shopHref({ sport: "hockey", item: "Wooden Sticks" }) },
          { label: "Goalie Stick", href: shopHref({ sport: "hockey", item: "Goalie Stick" }) },
          { label: "Goalkeeper Kit", href: shopHref({ sport: "hockey", item: "Goalkeeper Kit" }) },
          { label: "Hockey Bags", href: shopHref({ sport: "hockey", item: "Hockey Bags" }) },
          { label: "Face Mask", href: shopHref({ sport: "hockey", item: "Face Mask" }) },
          { label: "Gloves", href: shopHref({ sport: "hockey", item: "Gloves" }) },
          { label: "Grips", href: shopHref({ sport: "hockey", item: "Grips" }) },
          { label: "Balls", href: shopHref({ sport: "hockey", item: "Balls" }) },
          { label: "Clothing", href: shopHref({ sport: "hockey", item: "Clothing" }) },
        ],
      },
      {
        heading: "PICKLE & PADEL",
        items: [
          { label: "Pickle Bags", href: shopHref({ sport: "pickle-padel", item: "Pickle Bags" }) },
          { label: "Pickle Set", href: shopHref({ sport: "pickle-padel", item: "Pickle Set" }) },
          {
            label: "Pickle Balls",
            href: shopHref({ sport: "pickle-padel", item: "Pickle Balls" }),
          },
          {
            label: "Padel Racket",
            href: shopHref({ sport: "pickle-padel", item: "Padel Racket" }),
          },
          {
            label: "Pickle Racket",
            href: shopHref({ sport: "pickle-padel", item: "Pickle Racket" }),
          },
          { label: "Padel Bags", href: shopHref({ sport: "pickle-padel", item: "Padel Bags" }) },
        ],
      },
    ],
  },
  {
    id: "about-us",
    label: "About Us",
    href: "/about-us",
  },
  {
    id: "clients",
    label: "Clients",
    href: "/clients",
  },
  {
    id: "certificates",
    label: "Certificates",
    href: "/certificates",
  },
  {
    id: "catalogues",
    label: "Catalogues PDF",
    href: "/catalogues",
  },
];

const audienceColumns = ALL_NAV_SECTIONS.filter(
  (section) => section.id === "men" || section.id === "women",
).flatMap((section) =>
  (section.columns ?? []).map((column) => ({
    heading: `${section.label.toUpperCase()} - ${column.heading}`,
    items: column.items,
  })),
);

const categoriesSection: NavMenuSection = {
  id: "categories",
  label: "Categories",
  href: "/shop",
  columns: audienceColumns,
};

const nonAudienceSections = ALL_NAV_SECTIONS.filter(
  (section) =>
    section.id !== "men" && section.id !== "women" && section.id !== "sports",
);

export const NAV_SECTIONS: NavMenuSection[] = [
  ...nonAudienceSections.slice(0, 1),
  categoriesSection,
  ...nonAudienceSections.slice(1),
];
