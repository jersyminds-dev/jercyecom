import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  GET as getPublicTestimonials,
  POST as submitTestimonial,
} from "@/app/api/testimonials/route";
import { GET as getAdminTestimonials } from "@/app/api/admin/testimonials/route";
import {
  DELETE as deleteTestimonial,
  PATCH as updateTestimonial,
} from "@/app/api/admin/testimonials/[id]/route";
import { hasAdminSession } from "@/lib/admin-session";
import { getTestimonialsCollection } from "@/lib/mongodb";
import type { Testimonial } from "@/lib/types";

vi.mock("@/lib/admin-session", () => ({
  hasAdminSession: vi.fn(),
}));

vi.mock("@/lib/mongodb", () => ({
  getTestimonialsCollection: vi.fn(),
}));

describe("testimonial submission and approval", () => {
  let records: Testimonial[];

  beforeEach(() => {
    vi.clearAllMocks();
    records = [];
    vi.mocked(hasAdminSession).mockResolvedValue(true);
    vi.mocked(getTestimonialsCollection).mockResolvedValue({
      find: (filter?: Partial<Testimonial>) => {
        let limit = Number.POSITIVE_INFINITY;
        const cursor = {
          sort: () => cursor,
          limit: (value: number) => {
            limit = value;
            return cursor;
          },
          toArray: async () =>
            records
              .filter(
                (record) =>
                  !filter ||
                  Object.entries(filter).every(
                    ([key, value]) => record[key as keyof Testimonial] === value,
                  ),
              )
              .slice(0, limit)
              .map((record) => structuredClone(record)),
        };
        return cursor;
      },
      insertOne: async (record: Testimonial) => {
        records.push(record);
        return { acknowledged: true };
      },
      updateOne: async (
        filter: { id: string },
        update: {
          $set?: Partial<Testimonial>;
          $unset?: { approvedAt?: string };
        },
      ) => {
        const record = records.find((item) => item.id === filter.id);
        if (!record) return { matchedCount: 0 };
        if (update.$set) Object.assign(record, update.$set);
        if (update.$unset?.approvedAt) delete record.approvedAt;
        return { matchedCount: 1 };
      },
      deleteOne: async (filter: { id: string }) => {
        const index = records.findIndex((item) => item.id === filter.id);
        if (index < 0) return { deletedCount: 0 };
        records.splice(index, 1);
        return { deletedCount: 1 };
      },
    } as unknown as Awaited<ReturnType<typeof getTestimonialsCollection>>);
  });

  it("stores submissions as pending and exposes them only after admin approval", async () => {
    const submission = {
      name: "Jordan Lee",
      email: "jordan@example.com",
      phone: "+1 (555) 123-4567",
      role: "Team Captain",
      content: "The jerseys fit our whole team perfectly.",
      rating: 5,
      photo: "data:image/webp;base64,Zm9v",
    };
    const submitResponse = await submitTestimonial(
      new Request("http://localhost/api/testimonials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(submission),
      }),
    );

    expect(submitResponse.status).toBe(201);
    expect(records[0]).toMatchObject({ ...submission, status: "pending" });
    expect((await (await getPublicTestimonials()).json()).testimonials).toEqual([]);

    const testimonialId = records[0]!.id;
    const approveResponse = await updateTestimonial(
      new Request(`http://localhost/api/admin/testimonials/${testimonialId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "approved" }),
      }),
      { params: Promise.resolve({ id: testimonialId }) },
    );
    expect(approveResponse.status).toBe(200);

    const publicResponse = await getPublicTestimonials();
    const publicBody = (await publicResponse.json()) as {
      testimonials: Array<Record<string, unknown>>;
    };
    expect(publicBody.testimonials).toEqual([
      expect.objectContaining({
        id: testimonialId,
        name: submission.name,
        role: submission.role,
        content: submission.content,
        rating: submission.rating,
        photo: submission.photo,
      }),
    ]);
    expect(publicBody.testimonials[0]).not.toHaveProperty("email");
    expect(publicBody.testimonials[0]).not.toHaveProperty("phone");
  });

  it("accepts testimonials without contact details, role, or photo", async () => {
    const response = await submitTestimonial(
      new Request("http://localhost/api/testimonials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Alex Kim",
          content: "Great quality and fit for our team.",
          rating: 5,
        }),
      }),
    );

    expect(response.status).toBe(201);
    expect(records[0]).toMatchObject({
      name: "Alex Kim",
      content: "Great quality and fit for our team.",
      rating: 5,
      status: "pending",
    });
    expect(records[0]).not.toHaveProperty("email");
    expect(records[0]).not.toHaveProperty("phone");
    expect(records[0]).not.toHaveProperty("role");
    expect(records[0]).not.toHaveProperty("photo");
  });

  it("rejects malformed submissions", async () => {
    const response = await submitTestimonial(
      new Request("http://localhost/api/testimonials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: " ",
          email: "invalid",
          phone: "123",
          content: "short",
          rating: 5,
        }),
      }),
    );

    expect(response.status).toBe(400);
    expect(records).toHaveLength(0);
  });

  it("deletes a testimonial from admin and removes approved feedback from public results", async () => {
    records.push({
      id: "testimonial-approved",
      name: "Jordan Lee",
      content: "The jerseys fit our whole team perfectly.",
      rating: 5,
      status: "approved",
      createdAt: new Date().toISOString(),
    });

    const response = await deleteTestimonial(
      new Request("http://localhost/api/admin/testimonials/testimonial-approved", {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: "testimonial-approved" }) },
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ success: true });
    expect(records).toHaveLength(0);
    expect((await (await getPublicTestimonials()).json()).testimonials).toEqual([]);
  });

  it("returns not found when deleting a missing testimonial", async () => {
    const response = await deleteTestimonial(
      new Request("http://localhost/api/admin/testimonials/missing", { method: "DELETE" }),
      { params: Promise.resolve({ id: "missing" }) },
    );

    expect(response.status).toBe(404);
  });

  it("keeps admin review endpoints behind the admin session", async () => {
    vi.mocked(hasAdminSession).mockResolvedValue(false);

    const listResponse = await getAdminTestimonials();
    const updateResponse = await updateTestimonial(
      new Request("http://localhost/api/admin/testimonials/testimonial-1", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "approved" }),
      }),
      { params: Promise.resolve({ id: "testimonial-1" }) },
    );
    const deleteResponse = await deleteTestimonial(
      new Request("http://localhost/api/admin/testimonials/testimonial-1", {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: "testimonial-1" }) },
    );

    expect(listResponse.status).toBe(401);
    expect(updateResponse.status).toBe(401);
    expect(deleteResponse.status).toBe(401);
    expect(getTestimonialsCollection).not.toHaveBeenCalled();
  });
});
