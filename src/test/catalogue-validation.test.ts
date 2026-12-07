import { describe, expect, it } from "vitest";
import { isCatalogueList } from "@/lib/catalogue-validation";
import type { CatalogueItem } from "@/lib/types";

const catalogue: CatalogueItem = {
  id: "catalogue-1",
  name: "Cricket Set",
  pdfUrl: "https://example.com/cricket-set.pdf",
  displayOrder: 0,
};

describe("catalogue validation", () => {
  it("accepts HTTPS PDF links and uploaded PDF data", () => {
    expect(isCatalogueList([catalogue])).toBe(true);
    expect(
      isCatalogueList([
        {
          ...catalogue,
          pdfUrl: undefined,
          pdfData: "data:application/pdf;base64,JVBERi0xLjQ=",
        },
      ]),
    ).toBe(true);
    expect(
      isCatalogueList([
        {
          ...catalogue,
          pdfUrl: undefined,
          pdfFileId: "507f1f77bcf86cd799439011",
        },
      ]),
    ).toBe(true);
  });

  it("accepts uploaded PDF data larger than the previous 5 MB limit", () => {
    const pdfData = `data:application/pdf;base64,JVBERi0${"A".repeat(7_000_001)}`;
    expect(isCatalogueList([{ ...catalogue, pdfUrl: undefined, pdfData }])).toBe(true);
  });

  it("rejects unsafe URLs, invalid PDF data, and duplicate IDs", () => {
    expect(isCatalogueList([{ ...catalogue, pdfUrl: "javascript:alert(1)" }])).toBe(false);
    expect(
      isCatalogueList([{ ...catalogue, pdfUrl: undefined, pdfFileId: "not-an-object-id" }]),
    ).toBe(false);
    expect(
      isCatalogueList([
        { ...catalogue, pdfUrl: undefined, pdfData: "data:application/pdf;base64,SGVsbG8=" },
      ]),
    ).toBe(false);
    expect(isCatalogueList([catalogue, { ...catalogue, name: "Duplicate" }])).toBe(false);
  });

  it("rejects invalid titles and display order", () => {
    expect(isCatalogueList([{ ...catalogue, name: " " }])).toBe(false);
    expect(isCatalogueList([{ ...catalogue, displayOrder: -1 }])).toBe(false);
  });
});
