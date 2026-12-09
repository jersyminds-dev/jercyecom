export interface TestimonialSubmission {
  name: string;
  role?: string;
  email?: string;
  phone?: string;
  content: string;
  rating: number;
  photo?: string;
}

const MAX_TESTIMONIAL_PHOTO_BYTES = 300 * 1024;
const MAX_TESTIMONIAL_PHOTO_BASE64_LENGTH = Math.ceil(MAX_TESTIMONIAL_PHOTO_BYTES / 3) * 4;

export function parseTestimonialSubmission(value: unknown): TestimonialSubmission | null {
  if (typeof value !== "object" || value === null) return null;
  const data = value as Record<string, unknown>;
  if (
    typeof data["name"] !== "string" ||
    typeof data["content"] !== "string" ||
    typeof data["rating"] !== "number" ||
    (data["email"] !== undefined && typeof data["email"] !== "string") ||
    (data["phone"] !== undefined && typeof data["phone"] !== "string") ||
    (data["role"] !== undefined && typeof data["role"] !== "string") ||
    (data["photo"] !== undefined && typeof data["photo"] !== "string")
  ) {
    return null;
  }

  const name = data["name"].trim();
  const role = typeof data["role"] === "string" ? data["role"].trim() : "";
  const email = typeof data["email"] === "string" ? data["email"].trim() : "";
  const phone = typeof data["phone"] === "string" ? data["phone"].trim() : "";
  const content = data["content"].trim();
  const rating = data["rating"];
  const photo = typeof data["photo"] === "string" ? data["photo"] : "";
  if (
    !name ||
    name.length > 100 ||
    role.length > 100 ||
    (email !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) ||
    email.length > 254 ||
    phone.length > 30 ||
    (phone !== "" && (phone.replace(/\D/g, "").length < 7 || !/^[+()\d\s-]+$/.test(phone))) ||
    content.length < 10 ||
    content.length > 1500 ||
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5 ||
    (photo !== "" &&
      (!photo.startsWith("data:image/webp;base64,") ||
        photo.length > MAX_TESTIMONIAL_PHOTO_BASE64_LENGTH + "data:image/webp;base64,".length ||
        !/^[A-Za-z0-9+/]+={0,2}$/.test(photo.slice("data:image/webp;base64,".length))))
  ) {
    return null;
  }

  return {
    name,
    content,
    rating,
    ...(email ? { email } : {}),
    ...(phone ? { phone } : {}),
    ...(role ? { role } : {}),
    ...(photo ? { photo } : {}),
  };
}

export function isTestimonialStatus(value: unknown): value is "pending" | "approved" {
  return value === "pending" || value === "approved";
}
