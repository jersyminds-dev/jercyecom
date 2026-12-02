import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearAdminSessionFlag, isAdminLoggedIn, loginAdmin } from "@/lib/store";

describe("admin sign-in", () => {
  beforeEach(() => {
    clearAdminSessionFlag();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
        const credentials = JSON.parse(String(init?.body)) as {
          username: string;
          password: string;
        };
        const valid =
          credentials.username.trim().toLowerCase() === "owner" &&
          credentials.password === "test-password";
        return Response.json(
          valid ? { authenticated: true } : { error: "The username or password is incorrect." },
          { status: valid ? 200 : 401 },
        );
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("accepts the configured development username and password", async () => {
    await expect(loginAdmin("owner", "test-password")).resolves.toBe(true);
    expect(isAdminLoggedIn()).toBe(true);
  });

  it("allows surrounding whitespace in the username but rejects an incorrect password", async () => {
    await expect(loginAdmin("  OWNER  ", "wrong-password")).resolves.toBe(false);
    expect(isAdminLoggedIn()).toBe(false);
    await expect(loginAdmin("  OWNER  ", "test-password")).resolves.toBe(true);
  });
});
