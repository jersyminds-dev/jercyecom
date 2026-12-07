import { describe, expect, it } from "vitest";
import {
  isCertificateShowcaseList,
  isClientShowcaseList,
} from "@/lib/client-validation";
import type { ClientShowcaseItem } from "@/lib/types";

const client: ClientShowcaseItem = {
  id: "client-1",
  name: "Northside Cricket Club",
  image: "/images/team-photo.webp",
  displayOrder: 0,
};

describe("client gallery validation", () => {
  it("accepts a valid client gallery with hosted and optimized images", () => {
    expect(isClientShowcaseList([client])).toBe(true);
    expect(
      isClientShowcaseList([
        { ...client, image: "data:image/webp;base64,UklGRg==" },
        { ...client, id: "client-2", image: "https://example.com/team.webp" },
      ]),
    ).toBe(true);
  });

  it("rejects invalid images and duplicate client IDs", () => {
    expect(isClientShowcaseList([{ ...client, image: "javascript:alert(1)" }])).toBe(false);
    expect(isClientShowcaseList([client, { ...client, name: "Duplicate" }])).toBe(false);
  });

  it("rejects entries with missing names or invalid order", () => {
    expect(isClientShowcaseList([{ ...client, name: " " }])).toBe(false);
    expect(isClientShowcaseList([{ ...client, displayOrder: -1 }])).toBe(false);
  });

  it("validates certificates with the same safe image and ordering rules", () => {
    expect(isCertificateShowcaseList([client])).toBe(true);
    expect(isCertificateShowcaseList([{ ...client, image: "javascript:alert(1)" }])).toBe(false);
  });
});
