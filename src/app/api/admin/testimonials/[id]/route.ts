import { hasAdminSession } from "@/lib/admin-session";
import { getTestimonialsCollection } from "@/lib/mongodb";
import { isTestimonialStatus } from "@/lib/testimonial-validation";

export const runtime = "nodejs";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }

  const { id } = await params;
  if (!id) return Response.json({ error: "A testimonial ID is required." }, { status: 400 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid testimonial update." }, { status: 400 });
  }

  if (
    typeof body !== "object" ||
    body === null ||
    !("status" in body) ||
    !isTestimonialStatus(body.status)
  ) {
    return Response.json({ error: "Choose a valid testimonial status." }, { status: 400 });
  }

  try {
    const collection = await getTestimonialsCollection();
    const updatedAt = new Date().toISOString();
    const result =
      body.status === "approved"
        ? await collection.updateOne(
            { id },
            { $set: { status: "approved", approvedAt: updatedAt } },
          )
        : await collection.updateOne(
            { id },
            { $set: { status: "pending" }, $unset: { approvedAt: "" } },
          );
    if (result.matchedCount === 0) {
      return Response.json({ error: "Testimonial not found." }, { status: 404 });
    }
    return Response.json({ success: true, status: body.status });
  } catch (error) {
    console.error(
      "PATCH /api/admin/testimonials error:",
      error instanceof Error ? error.name : error,
    );
    return Response.json({ error: "Could not update testimonial." }, { status: 503 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }

  const { id } = await params;
  if (!id) return Response.json({ error: "A testimonial ID is required." }, { status: 400 });

  try {
    const result = await (await getTestimonialsCollection()).deleteOne({ id });
    if (result.deletedCount === 0) {
      return Response.json({ error: "Testimonial not found." }, { status: 404 });
    }
    return Response.json({ success: true });
  } catch (error) {
    console.error(
      "DELETE /api/admin/testimonials error:",
      error instanceof Error ? error.name : error,
    );
    return Response.json({ error: "Could not delete testimonial." }, { status: 503 });
  }
}
