import { describe, expect, it } from "vitest";
import { parseTestimonialSubmission } from "@/lib/testimonial-validation";

describe("parseTestimonialSubmission", () => {
  it("accepts a submission without contact details, role, or photo", () => {
    expect(
      parseTestimonialSubmission({
        name: "Alex Kim",
        content: "Great quality and fit for our team.",
        rating: 5,
      }),
    ).toEqual({
      name: "Alex Kim",
      content: "Great quality and fit for our team.",
      rating: 5,
    });
  });

  it("trims valid fields and allows optional contact details", () => {
    expect(
      parseTestimonialSubmission({
        name: "  Alex Kim ",
        role: "  Team Captain ",
        email: "alex@example.com",
        phone: "+1 555 123 4567",
        content: "  Great quality and fit for our team. ",
        rating: 5,
        photo: "data:image/webp;base64,Zm9v",
      }),
    ).toEqual({
      name: "Alex Kim",
      role: "Team Captain",
      email: "alex@example.com",
      phone: "+1 555 123 4567",
      content: "Great quality and fit for our team.",
      rating: 5,
      photo: "data:image/webp;base64,Zm9v",
    });
  });

  it("rejects invalid email addresses and out-of-range content", () => {
    expect(
      parseTestimonialSubmission({
        name: "Alex Kim",
        email: "not-an-email",
        phone: "123",
        content: "Excellent quality.",
        rating: 6,
      }),
    ).toBeNull();
    expect(
      parseTestimonialSubmission({
        name: "Alex Kim",
        content: "Too short",
      }),
    ).toBeNull();
  });
});
