import { hasAdminSession } from "@/lib/admin-session";
import { getTestimonialsCollection } from "@/lib/mongodb";

export const runtime = "nodejs";

export async function GET() {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }

  try {
    const testimonials = await (
      await getTestimonialsCollection()
    )
      .find()
      .sort({ createdAt: -1 })
      .limit(200)
      .toArray();
    return Response.json({ testimonials });
  } catch (error) {
    console.error(
      "GET /api/admin/testimonials error:",
      error instanceof Error ? error.name : error,
    );
    return Response.json({ error: "Could not load testimonials." }, { status: 503 });
  }
}
