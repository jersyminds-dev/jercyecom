import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const APP_DIR = path.resolve(__dirname, "../app");

describe("App routing", () => {
  it.each([
    ["/", "page.tsx"],
    ["/shop", "shop/page.tsx"],
    ["/custom-teamwear", "custom-teamwear/page.tsx"],
    ["/contact", "contact/page.tsx"],
    ["/about-us", "about-us/page.tsx"],
    ["/clients", "clients/page.tsx"],
    ["/certificates", "certificates/page.tsx"],
    ["/catalogues", "catalogues/page.tsx"],
    ["/cart", "cart/page.tsx"],
    ["/wishlist", "wishlist/page.tsx"],
    ["/admin", "admin/page.tsx"],
    ["/admin/login", "admin/login/page.tsx"],
    ["/product/[slug]", "product/[slug]/page.tsx"],
  ])("defines a Next.js App Router page for %s", (_route, relativeFile) => {
    expect(fs.existsSync(path.join(APP_DIR, relativeFile))).toBe(true);
  });
});
