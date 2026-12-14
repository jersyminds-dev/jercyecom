import { hasAdminSession } from "@/lib/admin-session";
import { getCustomerArchivesCollection } from "@/lib/mongodb";

export const runtime = "nodejs";

export async function GET() {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }

  try {
    const archives = await getCustomerArchivesCollection();
    const archived = await archives.find({}, { projection: { email: 1 } }).toArray();
    return Response.json({ archivedEmails: archived.map((item) => item.email) });
  } catch (error) {
    console.error("GET /api/customers error:", error instanceof Error ? error.name : error);
    return Response.json({ error: "Could not load customer archive." }, { status: 503 });
  }
}
