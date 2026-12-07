"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ChevronDown, Heart, Menu, Search, ShoppingBag, X } from "lucide-react";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  getActiveCategories,
  getActiveSubcategoriesForCategory,
  getSubcategorySlug,
} from "@/lib/category-helpers";
import { NAV_SECTIONS, type NavMenuSection } from "@/lib/nav-menu";
import { getCartCount, getUniqueCategories, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

function DesktopNavLinks({
  sections,
  openSection,
  onHoverSection,
  onClose,
}: {
  sections: NavMenuSection[];
  openSection: string | null;
  onHoverSection: (id: string | null) => void;
  onClose: () => void;
}) {
  const [clickedSection, setClickedSection] = useState<string | null>(null);

  return (
    <>
      {
        sections.map((item) => {
          const isOpen = openSection === item.id;
          return (
            <Link
              key={item.id}
              href={item.href}
              aria-expanded={item.columns ? isOpen : undefined}
              onMouseEnter={() => {
                setClickedSection(null);
                onHoverSection(item.columns ? item.id : null);
              }}
              onFocus={() => {
                setClickedSection(null);
                onHoverSection(item.columns ? item.id : null);
              }}
              onClick={() => {
                setClickedSection(item.id);
                onClose();
              }}
              className={cn(
                "relative flex h-16 items-center gap-1 whitespace-nowrap border-b-2 text-xs font-semibold tracking-wide transition-colors hover:border-primary hover:text-primary focus-visible:border-primary focus-visible:text-primary active:border-primary active:text-primary 2xl:text-sm",
                isOpen || clickedSection === item.id
                  ? "border-primary text-primary"
                  : "border-transparent text-white/80",
              )}
            >
              <span>{item.label}</span>
              {item.columns && (
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 opacity-60 transition-transform duration-150",
                    isOpen && "rotate-180 opacity-100",
                  )}
                />
              )}
            </Link>
          );
        })
      }
    </>
  );
}

function StaticDesktopNavLinks() {
  const [clickedSection, setClickedSection] = useState<string | null>(null);

  return (
    <>
      {NAV_SECTIONS.map((item) => (
        <Link
          key={item.id}
          href={item.href}
          onMouseEnter={() => setClickedSection(null)}
          onFocus={() => setClickedSection(null)}
          onClick={() => setClickedSection(item.id)}
          className={cn(
            "relative flex h-16 items-center gap-1 whitespace-nowrap border-b-2 text-xs font-semibold tracking-wide transition-colors hover:border-primary hover:text-primary focus-visible:border-primary focus-visible:text-primary active:border-primary active:text-primary 2xl:text-sm",
            clickedSection === item.id
              ? "border-primary text-primary"
              : "border-transparent text-white/80",
          )}
        >
          <span>{item.label}</span>
          {item.columns && <ChevronDown className="h-3.5 w-3.5 opacity-60" />}
        </Link>
      ))}
    </>
  );
}

export function Header() {
  const { settings, cart, wishlist, categories, subcategories } = useStore();
  const pathname = usePathname() ?? "/";
  const [menuOpen, setMenuOpen] = useState(false);
  const [openSection, setOpenSection] = useState<string | null>(null);
  const [expandedMobile, setExpandedMobile] = useState<string | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const count = getCartCount(cart);

  const navSections: NavMenuSection[] = useMemo(() => {
    const hiddenNavSlugs = new Set(["kit-builder", "sale"]);
    const mainNavSlugs = new Set(["men", "women", "kids-sports"]);
    const activeCats = getUniqueCategories(getActiveCategories(categories)).filter(
      (category) => !hiddenNavSlugs.has(category.slug),
    );
    const mainCats = activeCats.filter((category) => mainNavSlugs.has(category.slug));
    if (mainCats.length === 0) return NAV_SECTIONS;

    const audienceCats = mainCats.filter(
      (category) => category.slug === "men" || category.slug === "women",
    );
    const topLevelCats = mainCats.filter(
      (category) => category.slug !== "men" && category.slug !== "women",
    );
    const otherCats = activeCats.filter((category) => !mainNavSlugs.has(category.slug));

    const mainSections: NavMenuSection[] = topLevelCats.map((category) => {
      const subcategoriesForCategory = getActiveSubcategoriesForCategory(
        subcategories,
        category.id,
      );
      return {
        id: category.slug as NavMenuSection["id"],
        label: category.name,
        href: `/${category.slug}`,
        ...(subcategoriesForCategory.length > 0
          ? {
              columns: [
                {
                  heading: category.name.toUpperCase(),
                  items: subcategoriesForCategory.map((subcategory) => ({
                    label: subcategory.name,
                    href: `/${category.slug}/${getSubcategorySlug(subcategory)}`,
                  })),
                },
              ],
            }
          : {}),
      };
    });

    const categoryColumns = audienceCats.map((category) => ({
      heading: category.name.toUpperCase(),
      items: [
        { label: `All ${category.name}`, href: `/${category.slug}` },
        ...getActiveSubcategoriesForCategory(subcategories, category.id).map((subcategory) => ({
          label: subcategory.name,
          href: `/${category.slug}/${getSubcategorySlug(subcategory)}`,
        })),
      ],
    }));

    if (otherCats.length > 0) {
      categoryColumns.push({
        heading: "SHOP BY CATEGORY",
        items: otherCats.map((category) => ({
          label: category.name,
          href: `/shop?category=${encodeURIComponent(category.slug)}`,
        })),
      });
    }

    if (categoryColumns.length > 0) {
      mainSections.splice(Math.min(3, mainSections.length), 0, {
        id: "categories",
        label: "Categories",
        href: "/shop",
        columns: categoryColumns,
      });
    }

    for (const id of ["about-us", "clients", "certificates", "catalogues"] as const) {
      const section = NAV_SECTIONS.find((item) => item.id === id);
      if (section) mainSections.push(section);
    }

    return mainSections;
  }, [categories, subcategories]);

const cancelClose = () => {
  if (closeTimerRef.current !== null) {
    window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = null;
  }
};

const scheduleClose = () => {
  cancelClose();
  closeTimerRef.current = window.setTimeout(() => {
    setOpenSection(null);
    closeTimerRef.current = null;
  }, 150);
};

const handleHoverSection = (id: string | null) => {
  cancelClose();
  setOpenSection(id);
};

const activeMegaMenu = openSection
  ? (navSections.find((section) => section.id === openSection && section.columns) ?? null)
  : null;

useEffect(() => {
  setMenuOpen(false);
  setOpenSection(null);
}, [pathname]);

useEffect(() => () => cancelClose(), []);

return (
  <header
    className="sticky top-0 z-50"
    onMouseLeave={scheduleClose}
    onMouseEnter={cancelClose}
    onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpenSection(null);
    }}
  >
    <div className="bg-charcoal-soft text-center text-xs font-medium tracking-wide text-white/90">
      <div className="container-page py-2">{settings.announcement}</div>
    </div>
    <div className="relative border-b border-white/10 bg-charcoal">
      <div className="container-page flex h-16 items-center justify-between gap-2 sm:gap-4">
        <Link
          href="/"
          className="flex items-baseline whitespace-nowrap font-display text-2xl font-extrabold tracking-wider text-white sm:text-3xl"
        >
          JERZ<span className="text-primary">CRAFT</span>
        </Link>

        <nav
          className="hidden min-w-0 flex-1 items-center justify-center gap-4 xl:flex 2xl:gap-5"
          aria-label="Main navigation"
        >
          <Suspense fallback={<StaticDesktopNavLinks />}>
            <DesktopNavLinks
              sections={navSections}
              openSection={openSection}
              onHoverSection={handleHoverSection}
              onClose={() => setOpenSection(null)}
            />
          </Suspense>
        </nav>

        <div className="flex shrink-0 items-center gap-0.5 text-white sm:gap-1">
          <Link
            href="/shop"
            aria-label="Search products"
            className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-white/10 sm:h-10 sm:w-10"
          >
            <Search className="h-5 w-5" />
          </Link>
          <Link
            href="/wishlist"
            aria-label="Wishlist"
            className="relative flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-white/10 sm:h-10 sm:w-10"
          >
            <Heart className="h-5 w-5" />
            {wishlist.length > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-foreground">
                {wishlist.length}
              </span>
            )}
          </Link>
          <Link
            href="/cart"
            aria-label="Cart"
            className="relative flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-white/10 sm:h-10 sm:w-10"
          >
            <ShoppingBag className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-foreground">
                {count}
              </span>
            )}
          </Link>
          <button
            type="button"
            aria-label={menuOpen ? "Close menu" : "Menu"}
            onClick={() => setMenuOpen((open) => !open)}
            className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-white/10 xl:hidden sm:h-10 sm:w-10"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Desktop mega-menu overlay */}
      {activeMegaMenu?.columns && (
        <div className="hidden md:block">
          <div
            aria-hidden="true"
            onMouseEnter={scheduleClose}
            onClick={() => setOpenSection(null)}
            className="fixed inset-x-0 bottom-0 top-[calc(2rem+4rem)] z-30 bg-slate-950/30 backdrop-blur-[1px]"
          />
          <div
            role="region"
            aria-label={`${activeMegaMenu.label} menu`}
            onMouseEnter={cancelClose}
            className="mega-menu-enter absolute left-0 right-0 top-full z-40 max-h-[calc(100vh-7rem)] overflow-y-auto border-b border-slate-200 bg-white text-charcoal shadow-[0_24px_48px_-12px_rgba(15,23,42,0.28)]"
          >
            <div className="container-page py-8">
              <div
                className={cn(
                  "grid gap-x-8 gap-y-6",
                  activeMegaMenu.id === "sports" || activeMegaMenu.columns.length >= 4
                    ? "grid-cols-4"
                    : "grid-cols-3",
                )}
              >
                {activeMegaMenu.columns.map((column) => {
                  const isWideCricket =
                    activeMegaMenu.id === "sports" && column.heading === "CRICKET";
                  return (
                    <div
                      key={column.heading}
                      className={cn(
                        "rounded-xl border border-slate-100 bg-slate-50/50 p-4",
                        isWideCricket && "col-span-2",
                      )}
                    >
                      <div className="mb-3 border-b border-slate-200 pb-2.5">
                        <h3 className="font-display text-base font-extrabold uppercase tracking-[0.08em] text-charcoal">
                          {column.heading}
                        </h3>
                        <div className="mt-1.5 h-0.5 w-7 rounded-full bg-primary" />
                      </div>
                      <ul
                        className={cn(
                          isWideCricket ? "grid grid-cols-2 gap-x-4 gap-y-0.5" : "space-y-0.5",
                        )}
                      >
                        {column.items.map((link) => (
                          <li key={`${column.heading}-${link.label}`}>
                            <Link
                              href={link.href}
                              onClick={() => setOpenSection(null)}
                              className="group/item -mx-2 flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-[13.5px] font-medium text-slate-600 transition-all hover:bg-white hover:text-primary hover:shadow-xs"
                            >
                              <span className="truncate" title={link.label}>
                                {link.label}
                              </span>
                              <ArrowRight className="h-3.5 w-3.5 shrink-0 -translate-x-1 text-primary opacity-0 transition-all group-hover/item:translate-x-0 group-hover/item:opacity-100" />
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="border-t border-slate-200/80 bg-slate-50">
              <div className="container-page flex items-center justify-between py-3 text-xs">
                <Link
                  href={activeMegaMenu.href}
                  onClick={() => setOpenSection(null)}
                  className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider text-charcoal transition-colors hover:text-primary"
                >
                  Explore all {activeMegaMenu.label}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile drawer */}
      {menuOpen && (
        <nav
          className="max-h-[calc(100vh-7rem)] overflow-y-auto border-t border-white/10 bg-charcoal px-4 py-3 xl:hidden"
          aria-label="Mobile navigation"
        >
          {NAV_SECTIONS.map((item) => {
            const isExpanded = expandedMobile === item.id;
            return (
              <div key={item.id} className="border-b border-white/10 last:border-b-0">
                <div className="flex items-center justify-between">
                  <Link
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 rounded-md px-3 py-3 text-sm font-semibold tracking-wide text-white/90 hover:bg-white/10 hover:text-white"
                  >
                    {item.label}
                  </Link>
                  {item.columns && (
                    <button
                      type="button"
                      aria-label={`Toggle ${item.label} submenu`}
                      aria-expanded={isExpanded}
                      onClick={() => setExpandedMobile(isExpanded ? null : item.id)}
                      className="flex h-10 w-10 items-center justify-center rounded-md text-white/75 hover:bg-white/10 hover:text-white"
                    >
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 transition-transform duration-150",
                          isExpanded && "rotate-180",
                        )}
                      />
                    </button>
                  )}
                </div>
                {item.columns && isExpanded && (
                  <div className="mb-3 space-y-3 rounded-xl border border-white/10 bg-charcoal-soft/70 p-3">
                    {item.columns.map((column) => (
                      <div key={column.heading}>
                        <p className="border-b border-white/10 pb-1 font-display text-xs font-bold uppercase tracking-wider text-primary">
                          {column.heading}
                        </p>
                        <ul className="mt-1.5 space-y-1">
                          {column.items.map((link) => (
                            <li key={`${column.heading}-${link.label}`}>
                              <Link
                                href={link.href}
                                onClick={() => setMenuOpen(false)}
                                className="block rounded-md px-2 py-1.5 text-sm text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                              >
                                {link.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      )}
    </div>
  </header>
);
  }
