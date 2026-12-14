import { hasAdminSession } from "@/lib/admin-session";
import { getContactMessagesCollection } from "@/lib/mongodb";

export const runtime = "nodejs";

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }
  const { id } = await context.params;

  try {
    const messages = await getContactMessagesCollection();
    const result = await messages.deleteOne({ id });
    if (result.deletedCount === 0) {
      return Response.json({ error: "Contact message not found." }, { status: 404 });
    }
    return Response.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/contact/[id] error:", error instanceof Error ? error.name : error);
    return Response.json({ error: "Could not delete contact message." }, { status: 503 });
  }
}
