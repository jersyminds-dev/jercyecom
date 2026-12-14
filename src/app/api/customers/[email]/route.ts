import { hasAdminSession } from "@/lib/admin-session";
import { getCustomerArchivesCollection } from "@/lib/mongodb";

export const runtime = "nodejs";

export async function DELETE(_request: Request, context: { params: Promise<{ email: string }> }) {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }

  const { email: rawEmail } = await context.params;
  const email = rawEmail.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ error: "A valid customer email is required." }, { status: 400 });
  }

  try {
    const archives = await getCustomerArchivesCollection();
    await archives.updateOne(
      { _id: email },
      { $set: { email, archivedAt: new Date().toISOString() } },
      { upsert: true },
    );
    return Response.json({ archived: true, email });
  } catch (error) {
    console.error(
      "DELETE /api/customers/[email] error:",
      error instanceof Error ? error.name : error,
    );
    return Response.json({ error: "Could not archive customer." }, { status: 503 });
  }
}

export async function PATCH(_request: Request, context: { params: Promise<{ email: string }> }) {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }

  const { email: rawEmail } = await context.params;
  const email = rawEmail.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ error: "A valid customer email is required." }, { status: 400 });
  }

  try {
    const archives = await getCustomerArchivesCollection();
    await archives.deleteOne({ _id: email });
    return Response.json({ archived: false, email });
  } catch (error) {
    console.error(
      "PATCH /api/customers/[email] error:",
      error instanceof Error ? error.name : error,
    );
    return Response.json({ error: "Could not restore customer." }, { status: 503 });
  }
}
