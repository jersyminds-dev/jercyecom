import { beforeEach, describe, expect, it } from "vitest";
import { isAdminLoggedIn, loginAdmin, logoutAdmin } from "@/lib/store";
import { JERZOVA_ADMIN_CREDENTIALS } from "@/lib/types";

describe("demo admin sign-in", () => {
  beforeEach(() => {
    logoutAdmin();
  });

  it("accepts the displayed demo username and password", () => {
    expect(JERZOVA_ADMIN_CREDENTIALS).toEqual({ username: "admin", password: "admin@123" });
    expect(loginAdmin("admin", "admin@123")).toBe(true);
    expect(isAdminLoggedIn()).toBe(true);
  });

  it("allows surrounding whitespace in the username but rejects an incorrect password", () => {
    expect(loginAdmin("  ADMIN  ", "wrong-password")).toBe(false);
    expect(isAdminLoggedIn()).toBe(false);
    expect(loginAdmin("  ADMIN  ", "admin@123")).toBe(true);
  });
});
