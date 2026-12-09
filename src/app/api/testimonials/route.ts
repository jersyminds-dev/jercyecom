import { randomUUID } from "node:crypto";
import { getTestimonialsCollection } from "@/lib/mongodb";
import { parseTestimonialSubmission } from "@/lib/testimonial-validation";
import type { PublicTestimonial, Testimonial } from "@/lib/types";

export const runtime = "nodejs";

export async function GET() {
  try {
    const records = await (
      await getTestimonialsCollection()
    )
      .find({ status: "approved" })
      .sort({ createdAt: -1 })
      .limit(30)
      .toArray();
    const testimonials: PublicTestimonial[] = records.map(
      ({ id, name, team, role, content, rating, photo, createdAt }) => ({
        id,
        name,
        ...(role || team ? { role: role || team } : {}),
        content,
        ...(rating !== undefined ? { rating } : {}),
        ...(photo ? { photo } : {}),
        createdAt,
      }),
    );
    return Response.json({ testimonials });
  } catch (error) {
    console.error("GET /api/testimonials error:", error instanceof Error ? error.name : error);
    return Response.json({ error: "Could not load testimonials." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Please submit a valid testimonial." }, { status: 400 });
  }

  const submission = parseTestimonialSubmission(body);
  if (!submission) {
    return Response.json({ error: "Check the testimonial fields and try again." }, { status: 400 });
  }

  const testimonial: Testimonial = {
    id: `testimonial-${randomUUID()}`,
    ...submission,
    status: "pending",
    createdAt: new Date().toISOString(),
  };

  try {
    await (await getTestimonialsCollection()).insertOne(testimonial);
    return Response.json({ success: true, status: testimonial.status }, { status: 201 });
  } catch (error) {
    console.error(
      "POST /api/testimonials storage error:",
      error instanceof Error ? error.name : error,
    );
    return Response.json(
      { error: "We could not save your testimonial. Please try again later." },
      { status: 503 },
    );
  }
}
