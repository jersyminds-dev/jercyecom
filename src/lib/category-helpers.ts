import type { Category, Product, Subcategory } from "./types";

export function slugifyName(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function isCategoryActive(category: Category): boolean {
  return category.isActive !== false;
}

export function isSubcategoryActive(subcategory: Subcategory): boolean {
  return subcategory.isActive !== false;
}

export function sortByDisplayOrder<T extends { displayOrder?: number; name: string }>(
  items: T[],
): T[] {
  return [...items].sort((a, b) => {
    const orderA = a.displayOrder ?? 999;
    const orderB = b.displayOrder ?? 999;
    if (orderA !== orderB) return orderA - orderB;
    return a.name.localeCompare(b.name);
  });
}

export function getActiveCategories(categories: Category[]): Category[] {
  return sortByDisplayOrder(categories.filter(isCategoryActive));
}

export function getHomepageCategories(
  categories: Category[],
  selectedIds?: string[],
): Category[] {
  const seenSlugs = new Set<string>();
  return getActiveCategories(categories).filter((category) => {
    if (seenSlugs.has(category.slug)) return false;
    seenSlugs.add(category.slug);
    return selectedIds === undefined || selectedIds.includes(category.id);
  });
}

export function getActiveSubcategoriesForCategory(
  subcategories: Subcategory[],
  categoryId: string,
): Subcategory[] {
  return sortByDisplayOrder(
    subcategories.filter((s) => s.categoryId === categoryId && isSubcategoryActive(s)),
  );
}

export function getSubcategorySlug(subcategory: Subcategory): string {
  return subcategory.slug || slugifyName(subcategory.name) || subcategory.id;
}

export const INITIAL_MAIN_CATEGORIES: Array<{
  slug: string;
  name: string;
  description: string;
  image: string;
  displayOrder: number;
  subcategories: string[];
}> = [
  {
    slug: "men",
    name: "Men",
    description: "Performance jerseys, training tees, shorts, track pants and jackets for men.",
    image: "/images/categories/cricket.jpg",
    displayOrder: 1,
    subcategories: ["Jerseys", "T-Shirts", "Shorts", "Track Pants", "Jackets"],
  },
  {
    slug: "women",
    name: "Women",
    description: "Breathable jerseys, active tees, shorts, leggings and sports bras for women.",
    image: "/images/categories/volleyball.jpg",
    displayOrder: 2,
    subcategories: ["Jerseys", "T-Shirts", "Shorts", "Leggings", "Sports Bras"],
  },
  {
    slug: "kids-sports",
    name: "Kids Sports",
    description: "Lightweight match kits, shorts and tracksuits engineered for young athletes.",
    image: "/images/categories/football.jpg",
    displayOrder: 3,
    subcategories: ["Kids Jerseys", "Kids Shorts", "Tracksuits", "Sports Kits"],
  },
  {
    slug: "kit-builder",
    name: "Kit Builder",
    description: "Custom teamwear kits for cricket, football, basketball and club squads.",
    image: "/images/custom-teamwear-banner.jpg",
    displayOrder: 4,
    subcategories: ["Cricket Kit", "Football Kit", "Basketball Kit", "Custom Team Kit"],
  },
];

export function buildMigratedCatalog(
  existingCategories: Category[],
  existingSubcategories: Subcategory[],
  existingProducts: Product[],
): {
  categories: Category[];
  subcategories: Subcategory[];
  products: Product[];
} {
  const now = new Date().toISOString();
  const categories = existingCategories.map((c, idx) => ({
    ...c,
    displayOrder: c.displayOrder ?? idx + 10,
    isActive: c.isActive ?? true,
  }));
  const subcategories = existingSubcategories.map((s, idx) => ({
    ...s,
    slug: s.slug || slugifyName(s.name) || s.id,
    displayOrder: s.displayOrder ?? idx + 1,
    isActive: s.isActive ?? true,
  }));

  for (const seed of INITIAL_MAIN_CATEGORIES) {
    let cat = categories.find(
      (c) =>
        c.slug.toLowerCase() === seed.slug ||
        c.name.trim().toLowerCase() === seed.name.toLowerCase(),
    );
    if (!cat) {
      cat = {
        id: `cat-${seed.slug}`,
        slug: seed.slug,
        name: seed.name,
        description: seed.description,
        image: seed.image,
        displayOrder: seed.displayOrder,
        isActive: true,
        seoTitle: `${seed.name} Sportswear & Jerseys | JERSEYMINDS`,
        seoDescription: seed.description,
        createdAt: now,
        updatedAt: now,
      };
      categories.push(cat);
    } else {
      cat.displayOrder = seed.displayOrder;
    }

    seed.subcategories.forEach((subName, idx) => {
      const subSlug = slugifyName(subName);
      const exists = subcategories.some(
        (s) =>
          s.categoryId === cat!.id &&
          (s.name.trim().toLowerCase() === subName.toLowerCase() || s.slug === subSlug),
      );
      if (!exists) {
        subcategories.push({
          id: `sub-${cat!.slug}-${subSlug}`,
          name: subName,
          slug: subSlug,
          categoryId: cat!.id,
          displayOrder: idx + 1,
          isActive: true,
          seoTitle: `${cat!.name} ${subName} | JERSEYMINDS`,
          seoDescription: `Shop ${cat!.name} ${subName} at JERSEYMINDS.`,
          createdAt: now,
          updatedAt: now,
        });
      }
    });
  }

  const catBySlug = new Map(categories.map((c) => [c.slug, c]));
  const products = existingProducts.map((p) => {
    const matchedCategory = catBySlug.get(p.categorySlug);
    if (!matchedCategory) return p;
    return {
      ...p,
      categoryId: p.categoryId ?? matchedCategory.id,
    };
  });

  return { categories, subcategories, products };
}
